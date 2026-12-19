如果把 LangChain 只当成“帮你拼 Prompt 的库”，会低估它。LangChain 1.x 的重心已经是 **Agent 框架**：用最小的循环把模型与工具连起来，再通过 Middleware 把上下文、审批、重试、限流与审计挂到循环上。

理解它的最好方式，是把它放回分层里。

## LangChain 生态的四层

官方当前的划分与本书第 17 章的六个平面可以对应起来：

| 层 | 代表 | 负责什么 |
| --- | --- | --- |
| Harness | Deep Agents | 规划、子 Agent、虚拟文件系统、上下文管理、技能、记忆 |
| Agent 框架 | LangChain | 模型与工具抽象、`create_agent`、Middleware |
| 编排运行时 | LangGraph | 状态图、持久化、流式、human-in-the-loop、恢复 |
| 可观测与平台 | LangSmith | 追踪、评测、监控、提示词与部署 |

LangChain 的 `create_agent` 运行在 LangGraph 之上。也就是说，Middleware 不是另一套调度器，它就运行在编译后的图中。这一点解释了为什么一个带 Middleware 的 Agent 可以作为一个子图，被放进更大的 `StateGraph` 里。

## 最小 Agent

```python
from langchain.agents import create_agent
from langchain.tools import tool

@tool
def get_order(order_id: str) -> dict:
    """按订单号查询当前用户的订单状态、金额与收货地址。"""
    return order_service.get(order_id)

agent = create_agent(
    model="openai:gpt-6.1-sol",   # 示例模型名，请替换为账号可用模型
    tools=[get_order],
    system_prompt="你是客服助手。先查询订单，再回答；不要编造订单状态。",
)

result = agent.invoke({"messages": [{"role": "user", "content": "帮我查订单 ORD-2026-0001"}]})
```

几个细节：

- 工具函数的名字、类型注解与 docstring 会被转换为工具 Schema。docstring 不是注释，而是模型看到的工具描述，应该写清边界。
- `system_prompt` 取代了旧版本里的 `prompt` 参数。
- `invoke` 返回的 state 中通常包含 `messages`，最后一条 assistant 消息就是最终答复。
- 默认循环会在模型不再调用工具时结束；生产里还应通过 Middleware 加上调用次数与 token 限制。

## Middleware：Agent 的中间件层

Middleware 在模型调用与工具执行的前后挂钩，官方的描述是“在循环的每一步控制与定制 Agent”。常见钩子包括：

- `before_model` / `after_model`：模型调用前后修改状态、检查输出。
- `wrap_model_call`：包住模型调用，实现重试、降级、缓存、限流。
- `wrap_tool_call`：包住工具执行，实现参数校验、审批、重试、审计。
- Agent 级钩子：在一次运行开始或结束时注入上下文、检查输入输出。

一个带生产特性的配置大致是这样：

```python
from langchain.agents import create_agent
from langchain.agents.middleware import (
    HumanInTheLoopMiddleware,
    ModelCallLimitMiddleware,
    SummarizationMiddleware,
    ToolCallLimitMiddleware,
    ToolRetryMiddleware,
)
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver

@tool
def get_order(order_id: str) -> dict:
    """按订单号查询当前用户的订单。"""
    return order_service.get(order_id)

@tool
def refund_order(order_id: str, amount_cents: int) -> dict:
    """为指定订单退款，金额单位为分。需要人工批准。"""
    return payment_service.refund(order_id, amount_cents)

agent = create_agent(
    model="openai:gpt-6.1-sol",
    tools=[get_order, refund_order],
    system_prompt="你是客服助手。查询后再回答，金额不确定时先追问。",
    middleware=[
        SummarizationMiddleware(
            model="openai:gpt-6.1-sol",  # 可换成更便宜的摘要模型
            trigger=("tokens", 80_000),
            keep=("messages", 20),
        ),
        ToolCallLimitMiddleware(run_limit=12),
        ModelCallLimitMiddleware(run_limit=16),
        ToolRetryMiddleware(max_retries=2),
        HumanInTheLoopMiddleware(
            interrupt_on={
                "refund_order": {
                    "allowed_decisions": ["approve", "edit", "reject"],
                }
            }
        ),
    ],
    checkpointer=InMemorySaver(),
)

config = {"configurable": {"thread_id": "thread_123"}}
result = agent.invoke(
    {"messages": [{"role": "user", "content": "订单 ORD-2026-0001 能退 200 元吗？"}]},
    config=config,
)
```

这段配置说明了 Middleware 的价值：你不必修改循环，也不需要重新实现图，只要把横切能力挂到标准钩子上。

## 常用内置 Middleware

| Middleware | 解决的问题 | 面试里的说法 |
| --- | --- | --- |
| `HumanInTheLoopMiddleware` | 对指定工具暂停并等待批准、编辑或拒绝 | 审批是工具执行前的图中断，不是提示词要求 |
| `SummarizationMiddleware` | 上下文接近上限时总结较早历史 | 压缩发生在运行时，保留近期原文 |
| `ModelCallLimitMiddleware` | 控制单次运行或会话的模型调用次数 | 成本与延迟保险丝 |
| `ToolCallLimitMiddleware` | 限制工具调用次数，可按工具配置 | 防止工具循环与重复副作用 |
| `ToolRetryMiddleware` | 对可重试的工具失败做重试 | 需要与工具幂等一起设计 |
| `ModelFallbackMiddleware` | 主模型失败或拒绝时切换到备用模型 | 降级必须有评测，不能盲切 |
| `PIIMiddleware` | 检测和脱敏邮箱、信用卡号等 PII | 最好在进入模型前处理 |
| `TodoListMiddleware` | 给 Agent 一个结构化的待办列表工具 | 长任务的显式计划 |
| `ToolSearchMiddleware` | 工具太多时按需检索工具定义 | 降低工具选择难度与 token 占用 |
| `ContextEditingMiddleware` | 清理旧工具结果等上下文编辑策略 | 控制上下文膨胀 |

具体类名与参数以你使用的版本为准；选型时记住每个 Middleware 对应哪类风险，而不是背 API。

## 上下文与运行配置

LangChain 1.x 把“会话语义”和“本次调用语义”分开了：

- `thread_id` 放在 `config` 中，用来关联消息历史与检查点。
- 每次运行需要的用户身份、租户、功能开关、API Key 等，用 `context` 传入，并通过 `context_schema` 定义结构。
- 工具与 Middleware 可以通过运行时上下文读取这些信息，而不是从模型参数里接受 `user_id`。

```python
agent = create_agent(
    model="openai:gpt-6.1-sol",
    tools=[get_order],
    context_schema=UserContext,
)

result = agent.invoke(
    {"messages": [{"role": "user", "content": "查我的订单"}]},
    config={"configurable": {"thread_id": "thread_123"}},
    context=UserContext(user_id="u_42", tenant_id="t_7", scopes={"orders:read"}),
)
```

工具内部应该从可信的运行时上下文拿 `user_id`，而不是让模型填。这样即使模型被诱导，也无法查询别人的订单。

## 什么时候用 LangChain，什么时候下探 LangGraph

**用 `create_agent` 的典型场景**：

- 任务是“模型调用几个工具，直到完成”，流程相对标准。
- 需要快速接入模型与工具，并加一些通用中间件。
- 想用 Middleware 处理审批、摘要、重试、限流。

**应该下探到 LangGraph 的信号**：

- 流程里有大量确定性步骤，或者多阶段、多角色、不同退出条件。
- 需要把 Agent 作为图中的一个节点，和其他节点共享状态。
- 需要精确控制路由、并行、恢复点和分支合并。
- 多个 Agent 之间需要消息传递、并行执行与聚合。

**可以直接用 Deep Agents 的信号**：

- 需要开箱即用的规划、子 Agent、虚拟文件系统、上下文压缩、技能与记忆。
- 团队愿意接受 opinionated 默认值，并能在其之上做定制。

## 常见坑

- **把权限写进工具描述**：描述只影响模型行为，不构成边界。
- **工具返回过多数据**：长结果会让上下文迅速膨胀，应裁剪或卸载。
- **无限循环**：只设 `recursion_limit` 不够，还要设模型与工具调用限制、墙钟超时。
- **Middleware 顺序随意**：重试与审批、限流与降级之间的顺序会改变语义，应该显式设计并写测试。
- **忽略 checkpointer 的存储**：`InMemorySaver` 只适合开发，生产要用持久化实现并处理并发与清理。

:::interview “Middleware 和 LangGraph 节点有什么区别？”
Middleware 是挂在标准 Agent 循环钩子上的横切逻辑，适合重试、摘要、权限、限流这类不改变主流程拓扑的能力；LangGraph 节点是图里的显式计算步骤，适合改变控制流、增加阶段与分支。两者不冲突：Middleware 可以访问图状态，图也可以复用带 Middleware 的 Agent。
:::

## 延伸阅读

- [LangChain：Agents](https://docs.langchain.com/oss/python/langchain/agents)
- [LangChain：Middleware](https://docs.langchain.com/oss/python/langchain/middleware)
- [LangChain：Prebuilt middleware](https://docs.langchain.com/oss/python/langchain/middleware/built-in)
- [Frameworks, runtimes, and harnesses](https://docs.langchain.com/oss/python/concepts/products)
