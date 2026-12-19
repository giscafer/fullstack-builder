本地把一个 `agent.invoke()` 跑通，只完成了产品的一半。真实用户会关掉浏览器、网络会断、任务会跑十分钟、审批要等人、服务会重启。要让 Agent 成为“服务”，必须把同步循环变成可观察、可恢复、可取消的运行系统。

## 从调用到运行

最直接的部署方式是一个 HTTP 请求进来，服务端同步执行 Agent，请求结束返回结果。这在 Demo 里没问题，在生产里很快会出问题：

- 反向代理与网关通常有 30 到 120 秒超时。
- 用户刷新页面会丢失连接，但任务可能还在执行。
- 长任务无法中途展示审批与进展。
- 服务重启会丢失内存中的会话。
- 无法对任务排队、限流、重试与审计。

更合适的模型是 **Run（一次运行）**：

```text
POST /runs            创建运行，返回 run_id
GET  /runs/{id}       查询状态与最终结果
GET  /runs/{id}/events  订阅事件流（SSE/WebSocket）
POST /runs/{id}/approvals/{approval_id}  提交审批决定
POST /runs/{id}/cancel  取消运行
```

`run_id` 是执行单元；`thread_id` 是会话单元；两者可以多对一。用户每发一条新消息，可以创建新的 run，但沿用同一个 thread，从而继承历史与检查点。

## 参考链路

```text
浏览器
  -> API Gateway（鉴权、租户、限流、审计）
  -> Run Service（创建 run、幂等、状态机）
  -> Queue（任务排队、重试、死信）
  -> Agent Worker（调用模型、工具、沙箱）
  -> Checkpoint Store（线程状态、待审批）
  -> Event Bus / Redis Streams（流式事件）
  -> SSE / WebSocket -> 浏览器
                  -> Trace / Metrics / Cost
```

拆分的原则是：API 进程不执行长任务，Worker 可以独立扩缩容，队列负责削峰，检查点负责恢复，事件流负责用户体验。小团队也可以先在一个进程里用后台任务与 SQLite/Postgres 实现这些语义，但接口模型最好一开始就正确。

## 流式：展示过程，而不只是展示 token

普通聊天 token 流对 Agent 不够。用户需要知道“它现在在查数据库”“它想移动这个文件”“它在等我批准”。事件协议至少包含：

```json
{"type":"run.started","run_id":"run_1","thread_id":"thread_1"}
{"type":"model.delta","run_id":"run_1","text":"我先查看下载目录…"}
{"type":"tool.started","run_id":"run_1","tool":"list_dir","call_id":"c_1","args":{"path":"Downloads"}}
{"type":"tool.finished","run_id":"run_1","call_id":"c_1","status":"ok"}
{"type":"approval.required","run_id":"run_1","approval_id":"apr_1","tool":"move_file","summary":"移动 keys.txt 到 Confidential/"}
{"type":"run.completed","run_id":"run_1","output":"已整理 11 个文件。"}
```

工程细节：

- 事件需要序号或游标，断线重连后可以从上次位置继续。
- SSE 适合单向服务器推送，实现简单；WebSocket 适合双向交互，但运维更复杂。
- 敏感事件不要直接广播：工具参数与结果要按权限脱敏，审批事件只在有权限的会话中可见。
- UI 不要把 token 当作唯一进度信号，工具与状态事件对用户体验更重要。
- 事件存储与清理周期需要设计，不能无限增长。

## 任务执行：队列、重试与幂等

创建 run 时使用幂等键：

```python
from fastapi import APIRouter, Header
from fastapi.responses import StreamingResponse

router = APIRouter()

@router.post("/runs")
async def create_run(req: RunRequest, idempotency_key: str = Header(...)):
    # 相同幂等键返回同一个 run，而不是重复执行
    run = await run_service.get_or_create(
        idempotency_key=idempotency_key,
        thread_id=req.thread_id,
        user_id=current_user.id,
        input=req.input,
    )
    if run.status == "queued":
        await queue.enqueue("agent-worker", {"run_id": run.id})
    return {"run_id": run.id, "status": run.status}

@router.get("/runs/{run_id}/events")
async def run_events(run_id: str):
    await authorize_run(current_user, run_id)
    return StreamingResponse(
        event_stream(run_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
```

队列语义要分清：

- 任务可以重复投递（至少一次），所以 Worker 必须幂等。
- 有副作用的工具调用用业务幂等键保护，不能假设“队列只投一次”。
- 区分可重试错误（网络超时、429、5xx）与不可重试错误（参数非法、权限拒绝、内容策略）。
- 重试要有上限与退避，超过后进入死信并告警，而不是无限重试。
- 任务取消要传播到模型请求、工具执行与沙箱；取消不是“从 UI 上删掉”。

## 取消与恢复

用户点击“停止”时，系统应该：

1. 在运行状态中写入 `cancel_requested`。
2. 向执行中的模型请求与工具发送取消信号。
3. 停止创建新的工具调用。
4. 等待可能已经在进行的副作用完成，并记录结果。
5. 将 run 标记为 `cancelled` 或 `cancelled_with_inflight`。

对于已经开始但结果未知的工具调用，不能简单丢弃。恢复或重试前要查询其业务状态，必要时进入对账流程。

进程崩溃后的恢复则依赖持久化：

- Worker 启动时扫描卡在 `running` 的 run。
- 根据检查点与业务幂等记录判断从哪一步继续。
- 对状态不明的外部动作先对账再决定。
- 不要自动重放需要用户审批的动作。

## 可观测性：回答“它当时在干什么”

生产级 Agent 服务的可观测性至少包含三类信号：

- **Trace**：一次 run 内每次模型调用、工具调用、审批、重试的跨度、输入摘要、输出摘要、token、耗时、错误。
- **Metrics**：成功率、P95 延迟、每 run token、工具错误率、审批等待时间、人工拒绝率、每成功任务成本。
- **Logs**：结构化事件日志，带 `run_id`、`thread_id`、`tenant_id`、`trace_id`。

工具链上，LangSmith 可追踪 LangChain/LangGraph 运行；OpenTelemetry 适合做统一标准，将 span 导出到现有 APM。无论用什么工具，都必须遵守三条：

1. 追踪里不存密钥与完整敏感文件内容。
2. 每个 LLM 与工具调用都有可关联的 ID。
3. 采样策略按风险与租户配置，不是简单随机丢 99%。

## 成本与限流

Agent 服务的成本不是“每次请求多少 token”，而是“每个成功任务多少成本”：

```text
单位成功任务成本 =
  (模型输入 token × 单价 + 输出 token × 单价 + 工具调用成本 + 沙箱成本)
  / 成功任务数
```

控制手段：

- 按 run、用户、租户设置 token 与步数预算。
- 按模型设置并发与 TPM/RPM 限流。
- 对重复任务做缓存或复用结果，但前提是输入与版本命中。
- 对简单任务路由到小模型，对困难任务才升级到强模型。
- Prompt Caching 只优化稳定前缀，不能把动态内容误放在前面。
- 给 UI 暴露费用与进度，让用户理解为什么任务需要更久。

## 部署形态

**Serverless / 边缘**：适合短任务、低并发、无状态。不适合需要长时间运行、维护 WebSocket、操作本地文件的 Agent。

**容器服务 + 队列**：最常见的生产起点。API 与 Worker 分离，使用托管 Postgres 与 Redis，容易水平扩容。

**托管 Agent 平台**：LangSmith Managed Agents、各类云 Agent 服务等，减少基础设施工作，但需要评估数据驻留、可观测性、锁定风险与成本。

**本地 / 混合**：Agent 运行在用户桌面或企业内网，通过本地服务访问文件与命令；云端负责模型或控制面。此时权限、更新、离线与远程支持是主要难点。

:::interview “为什么 Agent 服务通常要异步化？”
因为 Agent 的耗时不可预测、可能等待人工审批、需要跨重启恢复，还可能被用户取消。同步 HTTP 请求会受网关超时限制，也无法可靠承载流式进展与中断恢复。异步 run + 事件流把“提交任务”和“观察任务”解耦，同时便于队列削峰、限流与审计。
:::

## 上线前清单

- 创建 run 是幂等的，并且所有查询都校验用户与租户。
- 流式事件有序号，断线可恢复；事件内容做过脱敏。
- 队列至少一次投递下的幂等已覆盖所有副作用工具。
- 取消能传播，未知结果有对账机制。
- 每次运行可追踪，token、延迟与成本可按租户汇总。
- 审批超时、撤销、并发执行同一线程等边界状态都有处理。
- 对失败率、P95 延迟与成本设置告警；有明确的降级模式与人工兜底。

## 延伸阅读

- [LangChain：Streaming](https://docs.langchain.com/oss/python/langchain/streaming)
- [LangGraph：Streaming](https://docs.langchain.com/oss/python/langgraph/streaming)
- [LangSmith：Observability](https://docs.langchain.com/langsmith/observability)
- [OpenTelemetry：GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/)
