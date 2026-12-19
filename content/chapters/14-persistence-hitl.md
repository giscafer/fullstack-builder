长任务与普通请求最大的区别是：它会暂停、会失败、会等待人、会跨越数分钟甚至数天。如果进程重启、浏览器关闭或审批人晚点才回复，系统必须能接着跑，而不是从头开始。

LangGraph 把这类能力拆成两个概念：**Checkpointer** 负责线程内的状态与恢复，**Store** 负责跨线程的长期数据；**interrupt** 负责在图中主动暂停、等待外部输入。

## 四类状态要分清

| 状态 | 生命周期 | 典型存储 | 例子 |
| --- | --- | --- | --- |
| 单次调用状态 | 一次请求内 | 内存 | 当前工具结果、临时变量 |
| 线程状态 | 一条会话/任务内 | Checkpointer | 消息历史、任务阶段、待审批动作 |
| 跨线程长期数据 | 多次会话 | Store | 用户偏好、事实、项目资料 |
| 业务数据 | 长期 | 业务数据库 | 订单、退款记录、文件 |

Checkpointer 不是业务数据库。它保存的是 Agent 的运行时状态，用来恢复执行；业务数据仍然应该在业务系统里。

## Checkpointer：保存每一步

```python
from typing import Annotated, TypedDict
from langchain_core.messages import AnyMessage
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.checkpoint.memory import InMemorySaver

class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
    stage: str

def gather(state: State) -> dict:
    return {"stage": "gathered"}

builder = StateGraph(State)
builder.add_node("gather", gather)
builder.add_edge(START, "gather")
builder.add_edge("gather", END)

graph = builder.compile(checkpointer=InMemorySaver())

config = {"configurable": {"thread_id": "thread-001"}}
graph.invoke({"messages": [{"role": "user", "content": "开始"}]}, config)

snapshot = graph.get_state(config)
print(snapshot.values["stage"])
```

`InMemorySaver` 只适合本地开发和测试。生产环境要使用数据库持久化实现，例如 Postgres 或 SQLite 的 saver（具体包与配置以当前版本为准）。生产时还要考虑：

- 数据库连接池与并发写入。
- 检查点体积与保留周期。
- 租户隔离与访问控制：`thread_id` 不能由用户任意指定别人的会话。
- 状态 schema 升级后的迁移与兼容。
- 敏感信息不要以明文长期留在检查点里。

## 检查点与“副作用”

这是面试里最容易答错的地方：**Checkpointer 让图状态可以恢复，不等于让任意外部副作用“恰好执行一次”。**

假设一个节点先调用支付接口，再返回更新后的 state。如果支付成功后进程崩溃，或者节点在执行后被重放，恢复时节点可能再次运行，导致重复支付。

要区分三类节点：

- **纯计算节点**：相同输入得到相同输出，可以安全重放。
- **可幂等节点**：重复执行有同样的最终效果，例如按幂等键退款的接口。
- **不可幂等节点**：发邮件、扣款、发送消息，必须额外设计。

实践原则：

1. 有副作用的操作尽量放在节点末尾，并带上由业务意图生成的幂等键。
2. 记录“已经执行”的明确状态，恢复时先检查再决定。
3. 对不确定的外部结果，先查询对方状态，再决定是否重试。
4. 把不可恢复的人工决策与不可逆操作分开，审批通过后执行失败可重新进入待执行状态。

:::pitfall “有检查点就不会重复执行”是错的
检查点保存的是图在某个时刻的状态，不会自动回滚外部世界。节点在中断恢复或失败重试时可能重新执行；如果在 `interrupt()` 之前已经做了有副作用的操作，恢复时这些操作可能再次发生。把副作用放在 `interrupt()` 之后，或用幂等键保护。
:::

## interrupt：主动暂停等待人

在 LangGraph 中，`interrupt()` 用来暂停图并等待外部输入。它抛出的是一个可恢复的中断，而不是普通异常。

```python
from langgraph.types import interrupt, Command

def approve_refund(state: State) -> dict:
    # 这个节点会在恢复时重新执行，interrupt 会返回外部传入的 resume 值
    decision = interrupt({
        "type": "approval",
        "question": "是否批准这笔退款？",
        "order_id": state.get("order_id"),
        "amount_cents": state.get("amount_cents"),
        "reversible": False,
    })

    if not decision.get("approved"):
        return {
            "messages": [{"role": "assistant", "content": "已取消本次退款，未执行任何扣款。"}],
            "stage": "rejected",
        }

    result = payment_service.refund(
        order_id=state["order_id"],
        amount_cents=state["amount_cents"],
        idempotency_key=state["refund_key"],
    )
    return {
        "messages": [{"role": "assistant", "content": f"退款已提交，退款单号 {result.id}。"}],
        "stage": "refunded",
    }
```

调用端第一次运行时会停在 `interrupt`：

```python
config = {"configurable": {"thread_id": "thread-001"}}
result = graph.invoke({"messages": [{"role": "user", "content": "退 200 元"}]}, config)

# 具体所在字段随版本可能略有差异，可以用 get_state 检查待处理中断
snapshot = graph.get_state(config)
for item in snapshot.interrupts:
    print(item.value)

# 用户批准后恢复。resume 的值会成为 interrupt() 的返回值。
final = graph.invoke(Command(resume={"approved": True}), config)
```

这段代码有几个重点：

- `interrupt()` 之前的节点代码没有副作用；有副作用的退款放在获得批准之后。
- 审批请求里包含具体参数与是否可撤销，用户能在上下文中做决定。
- 退款接口要求幂等键。即使恢复流程再次触发，也不会扣两次。
- 恢复时仍然要重新校验权限、时效与参数，不能只信任第一次的请求。

## 审批、编辑与拒绝

Human-in-the-loop 不只是“同意/不同意”。生产里常见三种决定：

- **approve**：按原参数执行。
- **edit**：修改参数后执行，例如把退款金额从 200 元改为 180 元；修改后的参数必须重新校验。
- **reject**：不执行，返回理由给 Agent，让它重新规划或告知用户。

在 `create_agent` 中，`HumanInTheLoopMiddleware` 提供了这类内建交互；在 `create_deep_agent` 中，可以通过 `interrupt_on={"edit_file": True}` 对某些工具要求审批。底层仍然是 LangGraph 的中断与恢复。

```python
from langchain.agents.middleware import HumanInTheLoopMiddleware

agent = create_agent(
    model="openai:gpt-6.1-sol",
    tools=[refund_order],
    middleware=[
        HumanInTheLoopMiddleware(
            interrupt_on={
                "refund_order": {
                    "allowed_decisions": ["approve", "edit", "reject"],
                }
            }
        )
    ],
)
```

审批不能由模型自己完成。审批请求必须来自可信的用户界面，绑定具体线程、具体工具调用与参数，并有明确的超时和撤销机制。

## Store：跨线程长期记忆

Checkpointer 以 `thread_id` 为范围；如果你希望“用户 Alice 的偏好”在多个会话间共享，就要用 `Store`。

```python
from langgraph.store.memory import InMemoryStore

store = InMemoryStore()
namespace = ("users", "alice")
store.put(namespace, "preferences", {"travel_with_kids": "Kids"})

item = store.get(namespace, "preferences")
results = store.search(namespace, query="travel", limit=3)
```

Store 的常见用途：

- 用户偏好与长期事实。
- 跨会话的项目上下文。
- Agent 之间共享的工件索引。
- 语义检索用的记忆嵌入。

它不替代业务数据库。Store 适合“Agent 需要读写的记忆与工件”，订单与用户主数据仍然留在业务系统。

## 时间旅行与分支

LangGraph 保存每个检查点，因此可以：

- 用 `get_state_history(config)` 查看某个线程的历史状态。
- 用 `update_state(config, values, as_node=...)` 修改状态，从某个节点继续。
- 从历史检查点 fork 出一条新分支，用于调试或重放。

这在排查“它为什么做了这个决定”时很有用：把当时的状态取出来，重新跑模型，观察在不同参数下的输出。但生产开放“任意回滚”很危险，容易出现业务状态与 Agent 状态不一致。时间旅行更适合调试、评测与受控修复。

## 设计检查清单

- 是否为每个长任务分配了稳定的 `thread_id`，并有租户/用户归属校验？
- 哪些节点可能有副作用？它们是否幂等，是否有明确的业务状态记录？
- 审批前是否避免了不可逆操作？恢复后是否重新校验参数与权限？
- 待审批请求是否有超时、撤销与通知机制？
- 检查点是否会存下敏感数据？是否需要加密或脱敏？
- 并行分支失败时是重跑分支、整体失败，还是继续并标记部分结果？
- 是否有并发运行同一线程的保护？例如同一线程不允许同时有两个 run。

:::interview 高频追问：“LangGraph 怎么保证恢复后不重复退款？”
先承认“检查点本身不保证外部副作用恰好一次”；再说明做法：退款调用使用业务幂等键，节点内先查询业务状态，确认未退款后再调用；把有副作用的调用放到审批之后；恢复时重新校验；对不确定结果做对账。这样的回答展示了你理解持久化运行时的边界。
:::

## 延伸阅读

- [LangGraph：Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)
- [LangGraph：Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)
- [LangChain：Human-in-the-loop](https://docs.langchain.com/oss/python/langchain/human-in-the-loop)
- [LangGraph：Time travel](https://docs.langchain.com/oss/python/langgraph/time-travel)
