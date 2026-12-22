Agent 线上出问题时，最没用的回答是“模型这次没发挥好”。你需要知道是哪次 Run、哪个模型、哪次工具调用、哪个审批环节、花了多少 token、失败是否可重试，以及影响范围有多大。可观测性就是把这些问题变成可查询的数据。

前面的生产可靠性章节讲了指标与评测的设计原则。这一章落到工具链：用 Langfuse 看模型与 Agent 轨迹，用 Prometheus 看服务指标与告警，用 OpenTelemetry 把两者与现有 APM 连起来，并建立可核对的成本账本。

## 三类信号与职责

| 信号 | 回答的问题 | 常用工具 | Agent 特有内容 |
| --- | --- | --- | --- |
| Trace | 这次运行具体怎么做、慢在哪 | Langfuse、OpenTelemetry、APM | 模型调用、工具调用、审批、子 Agent、上下文压缩 |
| Metrics | 整体是否健康、趋势如何 | Prometheus + Grafana | 任务成功率、工具成功率、P95、token、成本、队列积压 |
| Logs / Events | 当时发生了什么细节 | 结构化日志、运行事件表 | run_id、seq、错误码、策略决定 |

三者通过 `trace_id`、`run_id`、`tenant_id`、`agent_version` 关联。排障路径通常是：指标告警发现异常 → 定位受影响租户与版本 → 查 trace 找到慢/失败的 span → 用 run_id 查事件日志与业务对账。

## Trace：把一次 Run 拆成可读的树

一条理想 trace：

```text
run (trace)
  ├─ queue.wait
  ├─ agent.step
  │   ├─ llm.call (model=..., input_tokens, output_tokens, cached_tokens, stop_reason)
  │   ├─ tool.call (tool=get_order, policy=allow, duration, status)
  │   ├─ approval.requested -> approval.granted (waiting time)
  │   ├─ llm.call
  │   └─ context.compaction (tokens_before, tokens_after)
  ├─ subagent.run
  └─ output
```

### 使用 Langfuse

Langfuse 擅长 LLM 与 Agent 的 trace、session、prompt 管理、评分与数据集。典型映射：

- `trace` 对应一次 Run（或一次用户请求），`session_id` 对应 thread，`user_id` 使用假名化标识。
- 模型调用记录为 generation（输入、输出、模型、token 用量、延迟、价格）。
- 工具调用与审批记录为 span 或 event，元数据带 `tool_name`、`policy_decision`、`run_id`。
- 用户反馈、自动评测与人工抽检写入 score，按版本对比质量。
- Prompt 与 Agent 配置进入版本管理，trace 里记录版本号，方便回放。

Python 里可以用 SDK 包装关键路径（具体 API 以当前版本文档为准）：

```python
from langfuse import get_client, observe

langfuse = get_client()

@observe(name="agent.run")
async def run_agent(run_id: str, thread_id: str, user_id: str, input_text: str):
    # trace 级上下文：关联 run、会话与用户
    langfuse.update_current_trace(
        name="agent.run",
        user_id=hash_user(user_id),
        session_id=thread_id,
        metadata={"run_id": run_id, "agent_version": AGENT_VERSION},
    )
    return await runtime.execute(run_id, input_text)
```

工具调用单独包一层，方便统计耗时与失败：

```python
@observe(name="tool.call")
async def execute_tool(tool_name: str, args: dict, ctx: RunContext):
    # 使用同一个 client；工具 span 挂在当前 trace 下
    langfuse.update_current_span(
        metadata={"tool_name": tool_name, "run_id": ctx.run_id},
    )
    result = await registry.execute(tool_name, args, ctx)
    langfuse.update_current_span(level="ERROR" if result.is_error else "DEFAULT")
    return result
```

生产上还要注意：

- **采样与脱敏**：高风险/失败/大成本 Run 全采，普通成功 Run 可按比例采样；输入输出默认不记录原文或先做 PII 脱敏。Langfuse 支持自部署，数据驻留敏感时优先评估自托管。
- **不要把 SDK 故障变成主链路故障**：trace 导出应有独立队列、超时与丢弃策略；观测系统挂了，Agent 服务仍要能工作。
- **不要记录密钥和完整工具结果**：用摘要、哈希或受控对象存储引用；日志里禁止出现访问令牌。
- **trace 要能复现**：记录模型与参数、Prompt 版本、工具 schema 版本、Agent 版本、代码版本；否则看到问题也修不了。

## Prometheus：服务指标与告警

Prometheus 负责时序指标。它采用拉取模型，应用暴露 `/metrics` 端点，Prometheus 周期抓取；短期批处理任务可用 Pushgateway 或 OpenTelemetry Collector 转换。Agent 服务的建议指标：

| 指标 | 类型 | 标签 | 说明 |
| --- | --- | --- | --- |
| `agent_runs_total` | Counter | status、agent、version | 按终态计数的任务数 |
| `agent_run_duration_seconds` | Histogram | agent、version | 从创建到终态的耗时 |
| `agent_tool_calls_total` | Counter | tool、status、error_type | 工具调用次数与结果 |
| `agent_tool_duration_seconds` | Histogram | tool | 工具耗时分布 |
| `agent_llm_tokens_total` | Counter | model、kind、cached | 输入/输出/cache token |
| `agent_llm_cost_usd_total` | Counter | model | 估算成本 |
| `agent_queue_depth` | Gauge | queue | 等待执行的任务数 |
| `agent_queue_wait_seconds` | Histogram | queue | 排队时间 |
| `agent_approvals_total` | Counter | decision | 审批通过/拒绝/过期 |
| `agent_approval_wait_seconds` | Histogram | — | 人工等待时间 |
| `agent_active_runs` | Gauge | — | 正在执行的 Run |
| `agent_guardrail_blocks_total` | Counter | rule | 策略拦截次数 |

Python 侧使用 `prometheus_client` 定义与记录：

```python
from prometheus_client import Counter, Histogram, Gauge

RUNS = Counter(
    "agent_runs_total",
    "Agent runs by terminal status",
    ["status", "agent", "version"],
)
RUN_DURATION = Histogram(
    "agent_run_duration_seconds",
    "End-to-end run duration",
    ["agent", "version"],
    buckets=(1, 5, 10, 30, 60, 120, 300, 600),
)
TOOL_CALLS = Counter(
    "agent_tool_calls_total",
    "Tool calls by tool and status",
    ["tool", "status", "error_type"],
)
TOOL_DURATION = Histogram(
    "agent_tool_duration_seconds",
    "Tool call duration",
    ["tool"],
    buckets=(0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30),
)
TOKENS = Counter(
    "agent_llm_tokens_total",
    "LLM tokens",
    ["model", "kind", "cached"],
)
COST = Counter(
    "agent_llm_cost_usd_total",
    "Estimated LLM cost in USD",
    ["model"],
)
ACTIVE_RUNS = Gauge("agent_active_runs", "Currently executing runs")


def record_run_finished(run) -> None:
    RUNS.labels(status=run.status, agent=run.agent, version=run.version).inc()
    RUN_DURATION.labels(agent=run.agent, version=run.version).observe(run.duration_s)
```

记录 token 时，把 provider 返回的 usage 分输入、输出与缓存分别累加；成本用版本化的价格表计算，不要硬编码在业务逻辑里。

### 标签基数要节制

Prometheus 的标签组合会直接乘出时间序列数量。**不要把 `run_id`、`user_id`、完整 URL、错误消息放进标签**。`tenant_id` 在租户数量可控时可以放标签便于隔离；租户很多时改为按租户层级聚合，或把明细放到 trace/日志里，用 `group_left` 关联。

### 常用 PromQL

```promql
# 任务成功率（5 分钟窗口）
sum(rate(agent_runs_total{status="succeeded"}[5m]))
/
sum(rate(agent_runs_total[5m]))

# 按 Agent 的 P95 端到端耗时
histogram_quantile(
  0.95,
  sum by (le, agent) (rate(agent_run_duration_seconds_bucket[5m]))
)

# 每成功任务成本
sum(rate(agent_llm_cost_usd_total[1h]))
/
sum(rate(agent_runs_total{status="succeeded"}[1h]))

# 工具失败率
sum(rate(agent_tool_calls_total{status!="ok"}[5m]))
/
sum(rate(agent_tool_calls_total[5m]))
```

注意 Counter 只增不减，进程重启会归零；在 Prometheus 中 `rate()` 会自动处理重置，但不要用 `increase()` 的结果做精确计费。计费与配额以数据库账本为准，指标只用于监控趋势。

## 成本账本：从 token 到单位成功成本

模型账单与任务成本经常对不上，原因是只统计了“主模型调用”。完整成本至少包括：

```text
一次 Run 成本 =
  输入 token × 单价
  + 输出 token × 单价
  + 缓存读写 token × 缓存单价
  + 工具调用费（搜索、沙箱、外部 API）
  + 重试与失败任务的消耗
```

建一张价格表，带生效日期与版本，按模型与供应商分别维护；每次模型调用完成后写 `usage_ledger`，保存模型、token 分类、单价版本、成本、run_id、tenant_id、agent_version。做三层对账：

1. **Run 级**：trace 中模型调用之和 ≈ 账本记录。
2. **日级**：账本汇总 ≈ 供应商账单（处理价格变化、折扣与延迟出账）。
3. **任务级**：`cost_per_successful_task = 总成本 / 成功任务数`，同时看含人工介入的成本。

预算要有执行点：创建 Run 时检查租户配额；调用模型前检查 Run 的 token/成本上限；超出时暂停并明确告知用户，而不是静默失败。降级策略（换小模型、减少检索）也要记录决策，后续才能评估质量与成本的取舍。

## 告警与仪表盘

告警按“可行动”设计，每条规则都要有负责人和处置手册：

| 告警 | 触发条件示例 | 第一反应 |
| --- | --- | --- |
| 任务成功率下降 | 5 分钟成功率 < SLO | 看是否某模型/工具版本发布导致 |
| 工具错误激增 | 错误率 > 阈值且持续 10 分钟 | 检查依赖与限流，必要时熔断 |
| 队列积压 | 排队时间 P95 超阈值 | 扩容 Worker、检查租户公平性 |
| 审批超时 | 等待审批 P95 过长 | 通知审批人、检查通知链路 |
| 成本异常 | 每小时成本超预算 2 倍 | 定位高消耗 Run/租户，检查循环 |
| 安全事件 | 跨租户尝试、密钥扫描命中 | 按安全事件流程处理，必要时停用 |

仪表盘至少三块：服务健康（QPS、错误率、延迟、队列）、Agent 质量（成功率、一步成功率、人工介入率、工具成功率、上下文压缩率）、成本（token 趋势、单位成功成本、按租户/模型分布）。

## 排障示例：重复退款告警

1. 指标显示“退款工具错误率上升 + 重复退款告警”，先按租户与 Agent 版本下钻。
2. 采样 trace：看到某次工具超时后，同一个 Run 再次调用退款；或 Worker 在恢复后没有查到之前的调用结果。
3. 查 `tool_invocations` 与事件日志：幂等键是否绑定同一业务意图；恢复前是否查询了业务状态。
4. 立即缓解：暂停自动退款或切人工审批；对受影响订单对账。
5. 修复：工具幂等、恢复前核对、重复调用熔断；补一个“审批后崩溃恢复”回归测试。
6. 观测：增加重复副作用检测指标，并把该事件脱敏后加入评测集。

## 隐私、合规与数据治理

- 记录最少必要信息：能定位问题即可，不要把完整对话、密钥、身份证号、支付信息写进 trace。
- 假名化 user/tenant 标识；提供删除与保留策略；遵守跨境与数据驻留要求。
- 自部署 Langfuse 或选择合规区域；访问 trace 的权限与业务系统一致，按租户隔离。
- 指标标签与日志字段都要有 schema 和敏感字段清单；CI 中做日志脱敏检查。

:::pitfall 只建仪表盘，不建关联
有一堆看板但没有统一的 trace_id / run_id 关联，仍然无法从“成功率下降”追到“哪个工具、哪个版本、哪次调用”。先定义关联 ID 与埋点位置，再选工具。反过来，只上 trace 不做聚合指标，也会在事故时缺少全局影响面。
:::

:::interview Langfuse 和 Prometheus 有什么区别，为什么都要？
Prometheus 擅长低基数、可聚合的时序指标与告警，回答“整体是否健康、趋势如何”；Langfuse 擅长单次模型/工具调用的详细轨迹、prompt 版本与质量评分，回答“这次运行为什么这样”。两者通过 trace_id/run_id 关联，用 OpenTelemetry 或日志打通，不能用 trace 代替告警，也不能用指标代替排障细节。成本还要以数据库账本核对，而不是只看 Counter。
:::

:::practice 给 Run 加上可核对的三件套
为一次 Agent Run 同时输出：一个 Prometheus 指标（成功/失败与耗时）、一条 Langfuse trace（包含两次模型调用与一次工具调用）、一条数据库 usage_ledger。故意让模型超时重试一次，验证指标、trace 与账本三处记录的 token 与耗时一致，并检查没有泄漏用户原文。
:::

## 延伸阅读

- [Langfuse：Observability](https://langfuse.com/docs/observability/overview)
- [Langfuse：OpenTelemetry](https://langfuse.com/docs/observability/sdk/instrumentation)
- [Prometheus：Instrumentation](https://prometheus.io/docs/practices/instrumentation/)
- [Prometheus：Alerting](https://prometheus.io/docs/practices/alerting/)
- [OpenTelemetry：GenAI Semantic Conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/)
