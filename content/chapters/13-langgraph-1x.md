`create_agent` 适合“模型自主调用工具直到完成”的任务。但真实系统里，很多流程不是自由循环：先分类，再路由，某些步骤必须查数据库，某些步骤需要并行，某些分支必须在人工审批后继续。

LangGraph 就是为这些场景准备的。它提供一个低层运行时，让你用图描述状态、节点与控制流。它不规定 Prompt 怎么写，也不规定 Agent 必须长成什么样。

## 三个核心对象

**State**：整张图共享的状态。通常是一个 `TypedDict` 或 Pydantic 模型，包含消息、任务状态、用户输入、中间结果等。

**Node**：一个函数或可调用对象，读取当前 state，返回要更新的字段。节点可以是确定性的代码，也可以是调用模型的 Agent。

**Edge**：节点之间的流转关系。普通边是无条件跳转，条件边根据 state 决定下一个节点。

```python
from typing import Annotated, Literal, TypedDict
from langchain_core.messages import AnyMessage
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
    intent: str

def classify(state: State) -> dict:
    # 这里可以调用一个便宜的小模型做路由
    text = state["messages"][-1].content.lower()
    if "退款" in text or "订单" in text:
        return {"intent": "order"}
    return {"intent": "general"}

def route(state: State) -> Literal["order_agent", "general_agent"]:
    return "order_agent" if state["intent"] == "order" else "general_agent"

def order_node(state: State) -> dict:
    ...

def general_node(state: State) -> dict:
    ...

builder = StateGraph(State)
builder.add_node("classify", classify)
builder.add_node("order_agent", order_node)
builder.add_node("general_agent", general_node)
builder.add_edge(START, "classify")
builder.add_conditional_edges(
    "classify",
    route,
    {"order_agent": "order_agent", "general_agent": "general_agent"},
)
builder.add_edge("order_agent", END)
builder.add_edge("general_agent", END)

graph = builder.compile()
result = graph.invoke({"messages": [{"role": "user", "content": "这笔订单怎么退款？"}]})
```

这段代码里有几个 LangGraph 的关键机制。

## Reducer：状态如何合并

节点返回的字典不会直接替换整个 state，而是合并进去。对于普通字段，后写覆盖先写；对于 `messages`，我们希望追加而不是覆盖，所以用 `Annotated[list, add_messages]` 指定 reducer。

```python
class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
    attempts: int
    status: str
```

自定义 reducer 可以表达更复杂的合并，例如并行研究结果去重：

```python
from typing import Annotated

def merge_findings(left: list[str], right: list[str]) -> list[str]:
    return list(dict.fromkeys([*left, *right]))

class ResearchState(TypedDict):
    topics: list[str]
    findings: Annotated[list[str], merge_findings]
```

用错 reducer 是 LangGraph 里最常见的问题之一。例如把并行节点写入的字段定义成普通 `str`，最后写入的节点会覆盖其他节点的结果；此后无论怎么调 Prompt 都解决不了，因为状态在合并阶段就丢了。

## 条件边与 Command

条件边是最基础的动态路由：根据 state 返回下一个节点名。

另一种方式是从节点里直接返回 `Command`，同时完成状态更新和路由：

```python
from typing import Literal
from langgraph.types import Command

def triage(state: State) -> Command[Literal["billing", "support", "finish"]]:
    if state["intent"] == "billing":
        return Command(goto="billing", update={"status": "routed_billing"})
    if state["intent"] == "support":
        return Command(goto="support", update={"status": "routed_support"})
    return Command(goto="finish", update={"status": "done"})
```

`Command` 的好处是路由决策可以来自一个节点，而不需要另一个条件边函数；在需要“多 Agent handoff”时很自然。代价是控制流分散在节点里，图的可视化与测试需要更明确的设计约束。

## Send：并行与 Map-Reduce

当需要对多个子任务并行处理，并在之后汇总时，用 `Send`：

```python
from typing import Annotated
from operator import add
from langgraph.types import Send

def fan_out(state: ResearchState) -> list[Send]:
    return [Send("research_one", {"topic": topic}) for topic in state["topics"]]

builder.add_node("research_one", research_one)
builder.add_node("synthesize", synthesize)
builder.add_conditional_edges("plan", fan_out, ["research_one"])
builder.add_edge("research_one", "synthesize")
builder.add_edge("synthesize", END)
```

并行会带来新的工程问题：

- 结果合并顺序不确定，需要用 reducer 或 ID 对齐。
- 沙箱或 API 可能承受不了高并发，需要并发上限。
- 每个并行分支都消耗 token，需要整张图级别的预算。
- 一个分支失败时，是重试该分支、继续汇总，还是整体失败？

## 确定性与 Agentic 的混合

LangGraph 最大的价值，是允许把确定性的步骤与模型节点放在同一个图里：

```text
校验输入（确定性）
  -> 分类（小模型）
  -> 查询订单（确定性工具调用）
  -> 判断是否可退（确定性规则）
  -> 生成回复（大模型）
  -> 必要时人工审批（interrupt）
```

不要把所有事情都交给模型。能写成代码的规则就写成代码；需要理解模糊语言的步骤才用模型。这样系统的可测试性、成本与可解释性都会显著提升。

## 用 Agent 作为图中的节点

你可以把 `create_agent` 编译后的对象接到 `StateGraph` 里，只要它的 state 与图的 state 兼容，或者用一个包装节点转换输入输出：

```python
from langchain.agents import create_agent

refund_agent = create_agent(
    model="openai:gpt-6.1-sol",
    tools=[get_order, refund_order],
    system_prompt="你是退款专员，只能处理当前用户的订单。",
)

def call_refund_agent(state: State) -> dict:
    result = refund_agent.invoke({"messages": state["messages"]})
    return {"messages": result["messages"][-1:]}
```

这个模式适合“外层是确定性的业务流程，局部由 Agent 自主处理”的系统。反过来，在 Agent 的工具里调用一个 LangGraph 子图，也可以把复杂子流程封装成工具。

## 设计一张好图

不要先画节点，再想状态。更可靠的设计顺序是：

1. 写出任务的生命周期与所有退出条件。
2. 定义 state：每个字段由谁写、何时读、是否需要 reducer。
3. 标记哪些步骤必须确定性执行，哪些可以交给模型。
4. 找出需要持久化和人工介入的位置。
5. 再拆节点与边，最后考虑并行。

常见的坑：

- **状态过大**：把完整网页、全部历史都放进图 state，检查点变得巨大。大对象应放外部存储，state 只放引用与摘要。
- **图变成意大利面**：节点很多、条件边互相跳转，没有清晰阶段。考虑子图或把某些阶段封装成 Agent。
- **忘记退出条件**：带循环的图必须有明确终止与最大轮次。
- **在节点里做非幂等副作用**：图可能从检查点重放，下一章会详细说。
- **用图实现单次工具调用**：过度设计。简单任务一个 `create_agent` 就够。

:::interview “LangGraph 和 LangChain 的区别是什么？”
LangChain 提供模型、工具、Agent 抽象与 Middleware，让你快速构建标准循环；LangGraph 提供更低层的状态图运行时，让你显式定义状态、节点、边、持久化、流式与 human-in-the-loop。`create_agent` 本身运行在 LangGraph 之上；需要自定义控制流时，下探到 LangGraph。
:::

## 面试速答

**问：Reducer 解决什么问题？** 多个节点或并行分支更新同一个状态字段时，定义如何合并，避免覆盖或丢失。`add_messages` 是典型例子。

**问：`Command` 和条件边怎么选？** 需要节点同时更新状态并路由，或实现 handoff 时用 `Command`；路由规则独立于节点计算、希望更显式时用条件边。

**问：`Send` 的风险是什么？** 并发、成本、结果合并、失败处理和部分成功语义，需要 reducer、预算与并发控制配合。

**问：什么时候不该用 LangGraph？** 单轮或标准工具循环、没有复杂状态与分支时，直接用 `create_agent` 或手写循环更简单。

## 延伸阅读

- [LangGraph 概览](https://docs.langchain.com/oss/python/langgraph/overview)
- [LangGraph Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)
- [LangGraph 快速开始](https://docs.langchain.com/oss/python/langgraph/quickstart)
