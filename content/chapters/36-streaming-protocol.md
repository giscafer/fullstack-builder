聊天应用的流式输出，是把模型生成的 token 一个个推给浏览器；Agent 的流式输出，是把一次运行里发生的模型文本、工具调用、审批请求、状态变化与错误，按顺序、可恢复地告诉客户端。两者不是同一个协议问题。

这一章把“流”拆成三个容易混淆的东西：**模型 token 流、运行事件流、执行状态**。理解它们的边界，才能设计出断线能续、刷新不丢、审批不错乱的 Agent 产品。

## 三个流，不要混在一起

| 流 | 内容 | 谁产生 | 是否要持久化 |
| --- | --- | --- | --- |
| 模型 token 流 | 模型逐步生成的文本或结构化增量 | 模型调用 | 最终消息要，逐 token 通常不必 |
| 运行事件流 | run / tool / approval / state 等业务事件 | Harness 与 Worker | 要，供重放、审计与断线续传 |
| 执行状态 | 检查点、待执行动作、幂等记录 | Worker | 要，恢复执行时以它为准 |

UI 只需要消费运行事件流；运行事件流里可以携带模型增量，但**事件流本身不负责恢复执行**。客户端断线后靠事件序号补齐看到的进度；Worker 崩溃后靠检查点与租约恢复任务。这是两套不同的恢复机制，后面会分别展开。

## 事件信封与序号

所有事件用同一个信封，业务负载放在 `payload` 里：

```json
{
  "schema_version": 1,
  "event_id": "evt_01J...",
  "run_id": "run_123",
  "thread_id": "thr_9",
  "seq": 42,
  "ts": "2026-12-19T10:00:00.123Z",
  "type": "tool.started",
  "payload": {
    "tool_call_id": "call_1",
    "tool": "get_order",
    "args_preview": { "order_id": "ORD-1" }
  }
}
```

- `seq` 在每个 Run 内单调递增，客户端用它判断是否漏事件、去重和续传。不要用时间戳排序。
- `event_id` 全局唯一，用于幂等消费与日志关联。
- `schema_version` 支持协议演进；客户端遇到未知事件类型应忽略并记录，而不是崩溃。
- 事件要可序列化、可回放、可脱敏；大模型原文和大工具结果只存引用，别把整页 HTML 塞进事件。

最小事件集合：

- 生命周期：`run.started`、`run.completed`、`run.failed`、`run.cancelled`
- 消息：`message.started`、`message.delta`、`message.completed`
- 工具：`tool.started`、`tool.completed`、`tool.failed`
- 审批：`approval.required`、`approval.resolved`
- 状态：`state.updated` 或 `state.delta`
- 错误：`run.error`（可重试性、错误码、是否已进入死信）

## AG-UI：面向 Agent 前端的事件协议

[AG-UI](https://docs.ag-ui.com/) 定义了一套客户端与 Agent 之间的事件协议，适合作为前端渲染的公共词汇。核心事件族与上面的设计基本对齐：

| AG-UI 事件族 | 代表事件 | 含义 |
| --- | --- | --- |
| 运行生命周期 | `RUN_STARTED`、`RUN_FINISHED`、`RUN_ERROR` | 一次运行开始、结束或失败 |
| 文本消息 | `TEXT_MESSAGE_START`、`TEXT_MESSAGE_CONTENT`、`TEXT_MESSAGE_END` | 助手消息的增量内容 |
| 工具调用 | `TOOL_CALL_START`、`TOOL_CALL_ARGS`、`TOOL_CALL_END`、`TOOL_CALL_RESULT` | 工具调用参数流与结果 |
| 状态 | `STATE_SNAPSHOT`、`STATE_DELTA` | 共享状态的快照与增量 |
| 消息快照 | `MESSAGES_SNAPSHOT` | 全量消息列表，常用于重连或恢复 |
| 扩展 | `CUSTOM`、`RAW` | 自定义业务事件，例如审批 |

审批与恢复可以直接使用 AG-UI 的**中断生命周期**：Agent 需要人审时结束当前 Run，在 `RUN_FINISHED` 中带上 `outcome: { type: "interrupt", interrupts: [...] }`；每个 interrupt 包含 `id`、`reason`、`toolCallId`、`message`、`responseSchema` 与可选的 `expiresAt`。客户端据此渲染审批卡，用户决定后发起新的 Run，在 `RunAgentInput.resume` 里提交 `{ interruptId, status: "resolved" | "cancelled", payload }`，服务端校验 interrupt 归属、过期时间与响应 Schema 后恢复执行。拒绝可以表达为 payload 中的 `approved: false`。这套模型的好处是“暂停”是可持久化、可审计的一等状态，而不是一条容易被忽略的自定义消息。若项目选择自定义审批事件，也必须保持同样的权限、幂等、过期与参数绑定语义，不要两套并行。

## 传输方式：SSE 还是 WebSocket

| 维度 | SSE | WebSocket |
| --- | --- | --- |
| 方向 | 服务器到客户端单向 | 双向 |
| 协议 | 普通 HTTP，`text/event-stream` | 独立 `ws://` / `wss://` 连接 |
| 重连 | 浏览器原生重连，可带 `Last-Event-ID` | 需要自己实现重连与游标 |
| 鉴权 | 可用 Cookie；`EventSource` 不能自定义 Header | 握手时用短期票据或 Cookie |
| 代理与运维 | 走 HTTP 基础设施，注意缓冲与超时 | 需要支持升级，长连接治理更复杂 |
| 适用 | 事件推送、日志、令牌流 | 双向交互、低延迟命令、二进制 |

默认选择 **SSE 推事件 + HTTP 提交命令**。原因是：Agent 的大多数交互本来就是“服务器推送进展，客户端偶尔提交审批或取消”，HTTP 写接口天然有鉴权、幂等与审计。需要实时打断、语音、协作光标或高频双向指令时，再使用 WebSocket。

### SSE 的实现要点

```python
from typing import Annotated

from fastapi import APIRouter, Depends, Header, Request
from fastapi.responses import StreamingResponse

router = APIRouter()


@router.get("/runs/{run_id}/events")
async def stream_run_events(
    run_id: str,
    request: Request,
    principal: Annotated[Principal, Depends(get_principal)],
    last_event_id: Annotated[str | None, Header(alias="Last-Event-ID")] = None,
):
    await authorize_run(principal, run_id)  # 每个订阅都要验租户与资源权限

    async def generate():
        cursor = parse_seq(last_event_id)  # 只接受本 Run 的游标
        # 如果游标早于保留窗口，先下发一份快照事件，再切到最新游标
        cursor, snapshot = await event_store.prepare_resume(run_id, cursor)
        if snapshot is not None:
            yield format_sse(snapshot)

        while not await request.is_disconnected():
            events = await event_store.read_after(run_id, cursor, limit=100)
            if events:
                for event in events:
                    cursor = event.seq
                    yield format_sse(event)
                continue
            if await run_store.is_terminal(run_id):
                break
            # 等待新事件或超时，超时后输出注释行保活
            await wait_for_new_event(run_id, timeout=15)
            yield ": keep-alive\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )
```

`format_sse` 需要输出标准字段：

```text
id: evt_01J...
event: tool.started
data: {"schema_version":1,"seq":42,...}

```

- `id` 放事件 ID 或可解析的游标；浏览器重连会自动带 `Last-Event-ID`。
- 用 `retry:` 建议重连间隔；服务端不要假设客户端一定会遵守。
- 长连接要定期发注释行保活，否则会被网关或负载均衡断开。
- 关闭 Nginx 缓冲（`X-Accel-Buffering: no`），并确认代理读超时大于心跳间隔。
- 不要用查询参数传长期访问令牌；`EventSource` 需要自定义 Header 时改用 fetch 流式读取，或先换取短期一次性票据。

### WebSocket 的实现要点

- 握手时通过 Cookie 或短期票据认证，校验 `Origin`；不要再自己解析长期令牌。
- 每条连接维护已订阅的 Run 集合；切换订阅前重新做资源授权。
- 心跳与应用层 `ping/pong` 都要有，识别半开连接。
- 客户端到服务端的命令（审批、取消、订阅）都带请求 ID 与幂等键；服务端返回明确结果。
- 断线后由客户端带最后 `seq` 重新订阅，服务端补发或发快照，而不是依赖连接对象里的内存状态。

## 持久化、扇出与背压

事件流要“推”得稳，先把事件“存”对：

1. **先写持久化日志，再扇出**。Worker 在事务里分配 `seq` 并写入 `run_events`；提交后再通过 Redis Pub/Sub 或 Streams 通知订阅者。Pub/Sub 丢消息没关系，因为断线或漏消息时可以从数据库补。
2. **每个 Run 只有一个写入者**。Worker 通过租约保证同一时刻只有一个执行者推进 Run，因此 `seq` 单调。如果多实例可能并发写同一 Run，就要用数据库行锁或序列分配，不能靠进程内计数器。
3. **token 增量要合并**。模型每个 token 都写一行事件会让数据库与网络爆炸。可以按 30–50ms 或固定字符数合并成 `message.delta` 批次；最终消息完成后保存完整内容。UI 的流畅来自合并与本地渲染，不是来自逐 token 落库。
4. **慢消费者要能恢复**。每条连接设置发送缓冲上限；客户端太慢时主动断开连接，让它带游标重连。不要为慢连接无限堆积内存。
5. **保留与压缩**。事件有 TTL 或归档策略；超过保留窗口后，续传改为发送最新快照并重置游标。审计事件与展示事件分开保留，前者按合规要求保存，后者可以压缩。

扇出拓扑可以是：数据库事件日志 + Redis Pub/Sub 做低延迟通知 + 客户端按游标回读。多实例 SSE 服务不要求粘性会话，因为每个实例都能从同一日志补数据。

## 断线续传与断点恢复

这是 Agent 流式协议最容易讲混的两件事，分开记：

### 客户端续传：把看到的事件补齐

```text
1. 客户端已处理到 seq=42，连接断开。
2. 重连，带 Last-Event-ID 或 ?after=42。
3. 服务端从事件日志读取 seq > 42 的事件，按序补发。
4. 如果 seq=42 早于保留窗口：返回最新 STATE 快照 + MESSAGES_SNAPSHOT + 当前 seq。
5. 客户端用事件 ID 去重，把快照当作新的基线，继续订阅。
```

注意：**重放事件只重建 UI，不重新执行工具**。事件里已经有工具结果就直接展示；不要把“重放”实现成再次调用模型或工具。

### 服务端恢复：把执行从检查点继续

```text
1. Worker 崩溃，租约过期。
2. 巡检器或队列重新投递同一 run_id。
3. 新 Worker 领取租约，读取最后一个检查点。
4. 检查点之后的状态不明时，先核对业务系统（订单、退款单、文件操作日志）。
5. 只重做无副作用或幂等的步骤；等待审批的动作保持等待，不自动执行。
6. 继续推进，并按 seq 追加新事件。
```

审批流程要显式建模：

```text
running
  -> approval.required 事件写入
  -> waiting_approval（保存 approval 记录，绑定 tool_call_id、参数哈希、过期时间）
  -> 用户提交批准 / 拒绝（幂等键）
  -> 原子更新审批状态与 Run 状态，写入审批结果事件
  -> 批准：重新入队，从检查点恢复，执行前再次校验参数哈希
  -> 拒绝：Run 继续或结束，不产生副作用
  -> 过期 / Run 已取消：审批失效，客户端收到状态变更
```

审批必须与**具体参数**绑定。用户在界面上看到“退款 200 元给订单 ORD-1”，恢复执行时却变成另一个金额，就是审批语义被绕过。恢复前校验参数哈希、策略版本与过期时间。

:::pitfall 把事件流当作执行状态
事件日志里有 `tool.completed` 不代表外部副作用已经落库，也不代表 Worker 能据此安全重跑。执行恢复必须依赖检查点、幂等键与业务对账。事件是“发生过什么”的展示与审计记录，不是“下一步做什么”的唯一依据。
:::

## 安全、合规与协议演进

- **订阅与回放都要鉴权**：按 `run_id` 校验租户与资源归属，不能因为知道 ID 就能看。
- **事件内容分级**：工具参数与结果按权限脱敏；不向前端发送系统提示、内部推理、其他租户数据或密钥。审批事件只在有审批权限的会话里可见。
- **审计与隐私**：Who / When / What / Decision 记录完整；敏感字段加密或保存哈希引用；提供按用户删除与保留策略。
- **版本兼容**：事件新增字段保持向后兼容；删除字段要走版本迁移；客户端忽略未知 type；服务端支持至少一个旧版本的客户端重连。
- **协议契约测试**：把典型事件的 JSON 固化为测试样例，CI 中验证序列化、schema 校验与客户端解码。

:::interview 如何设计 Agent 的流式协议？
先说清三个流：模型 token、运行事件、执行状态。运行事件采用统一信封，包含 run_id、单调 seq、类型与版本；用 SSE 推送、HTTP 提交审批/取消，需要双向时再上 WebSocket。事件先持久化再扇出，客户端带游标断线续传，游标过期返回快照；执行恢复靠检查点、租约、幂等与对账，不靠重放事件。审批是独立的写操作，绑定参数、幂等且可过期。最后补上脱敏、订阅鉴权和背压。
:::

:::practice 写一个“杀人重启”测试
把 SSE 或 WebSocket 服务接上事件日志。让一个 Run 输出 100 条增量事件，在客户端收到第 50 条时断开连接再重连，验证：客户端最终看到完整且不重复的事件序列；Worker 中途被杀后，新 Worker 从检查点恢复且没有重复副作用；审批等待中的 Run 在重启后仍处于等待状态。
:::

## 上线前检查清单

- 事件有稳定顺序、唯一 ID 与 schema 版本；客户端能容忍重复、乱序到达与未知事件。
- SSE 有心跳与代理缓冲配置；断线重连带游标；游标过期有快照兜底。
- 事件先写持久化再扇出；token 增量已合并；慢连接有背压策略。
- 客户端续传不会触发工具重跑；执行恢复有检查点、租约与幂等对账。
- 审批绑定参数、幂等、可过期；拒绝与取消不会执行副作用。
- 所有订阅、回放、审批接口都验证租户与资源权限，事件内容已脱敏。

## 延伸阅读

- [AG-UI Protocol：Events](https://docs.ag-ui.com/concepts/events)
- [MDN：Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [FastAPI：Server-Sent Events](https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse)
- [Redis：Streams](https://redis.io/docs/latest/develop/data-types/streams/)
- [RFC 6455：The WebSocket Protocol](https://datatracker.ietf.org/doc/html/rfc6455)
