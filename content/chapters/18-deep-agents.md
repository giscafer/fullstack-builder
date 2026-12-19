Deep Agents 是 LangChain 团队开源的“开箱即用的 Agent Harness”。官方定义是：一个带有规划、子 Agent、虚拟文件系统、上下文管理与长期记忆的 harness，用来处理复杂的多步任务。它构建在 LangChain 的 `create_agent` 之上，运行时使用 LangGraph。

理解 Deep Agents 的关键，是把它看成“一组默认打开的 Middleware 与 Backend”，而不是另一个黑盒模型。

## 从三层继承关系看

```text
LangGraph        状态图、持久化、流式、interrupt
   ^
LangChain        模型与工具抽象、create_agent、Middleware
   ^
Deep Agents      规划、子 Agent、文件系统、压缩、技能、记忆
```

官方对三者的选型建议很直接：

- 需要精确控制状态与流程：直接用 LangGraph。
- 只需要轻量循环与 Middleware：用 LangChain `create_agent`。
- 需要规划、上下文管理、文件系统和委派：用 Deep Agents。
- 在 Deep Agents 里需要自定义流程：把 LangGraph 子图或编译后的 Agent 作为子 Agent 接进去。

## 一个最小示例

```python
from deepagents import create_deep_agent

def get_weather(city: str) -> str:
    """查询某个城市今天的天气。"""
    return f"{city} 今天晴，22 度。"

agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",  # 示例模型名
    tools=[get_weather],
    system_prompt="你是有用的研究助理。先规划，再行动。",
)

result = agent.invoke({
    "messages": [{"role": "user", "content": "比较上海和北京今天的天气，写成三行报告。"}]
})
```

这段代码看起来和 `create_agent` 差不多，但 Deep Agents 默认挂载了更多能力。

## 默认能力拆解

### 虚拟文件系统

Deep Agents 提供一组文件工具，让 Agent 可以把中间结果写到“文件”里，而不必全部塞在消息里。

常见的文件工具包括：

- `ls`、`glob`、`grep`：浏览与搜索。
- `read_file`：读取文件，支持行号与分页。
- `write_file`：创建或覆盖文件。
- `edit_file`：字符串替换式编辑。
- `delete`：删除文件或目录（需要对应的后端支持）。

在默认的 `StateBackend` 下，这些文件保存在当前线程的 state 中，随检查点持久化；换成 `StoreBackend`，它们可以跨线程保存；换成 `FilesystemBackend`，它们就是磁盘上的真实文件，必须谨慎配置。

文件系统的价值：

- 长报告、日志、网页原文放在文件里，只在需要时读取，节省上下文。
- 子 Agent 产出的中间产物可以被主 Agent 引用。
- 工具结果可以“卸载”到文件，而不是全部变成消息。
- 状态与工件分离，检查点体积更可控。

### 规划

在当前版本（`deepagents >= 0.7`）中，规划是**显式开启**的。把 `TodoListMiddleware` 传给 `middleware`，Agent 就会得到一个结构化的待办列表工具：

```python
from deepagents import create_deep_agent
from langchain.agents.middleware import TodoListMiddleware

agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",
    middleware=[TodoListMiddleware()],
)
```

规划适合长任务、较弱模型，以及需要把进度展示给用户的 UI。对于很短的任务，规划反而增加步骤与成本。

### 子 Agent 委派

Deep Agents 的 `task` 工具可以让主 Agent 创建子 Agent 处理独立子任务。默认有一个 `general-purpose` 子 Agent；也可以定义自己的专家。

```python
research_subagent = {
    "name": "researcher",
    "description": "当需要查阅大量资料并返回带引用的摘要时使用。",
    "system_prompt": "你是严谨的研究员。只返回结论、关键证据与来源。",
    "tools": [web_search, web_fetch],
}

agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",
    subagents=[research_subagent],
)
```

子 Agent 的特点：

- 默认上下文隔离（`mode: "isolated"`），只返回最终报告。
- 可以设置 `mode: "fork"` 继承父 Agent 的完整上下文，但会增加 token 成本。
- 同步子 Agent 是默认方式；较新版本提供异步子 Agent，可并行执行并中途查询或取消。
- 子 Agent 可以配置自己的工具、模型、middleware 与 skills。

### 上下文摘要与卸载

当对话变长、工具结果太大时，Deep Agents 内置了摘要与上下文卸载机制：较早的消息会被压缩，大型中间结果会被放到文件系统，模型保留摘要与引用。

这与第 06 章讲的原则一致：窗口是工作台，文件系统与外部存储是仓库。Deep Agents 把这条原则做成了默认行为。

### Skills

Skills 是按需加载的技能包，每个技能通常是一个目录，包含 `SKILL.md` 及可选脚本、模板与参考资料。启动时只把技能的名称与简介放进上下文；需要时再读取完整内容。

```python
agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",
    skills=["./skills/"],
)
```

适合放进 skills 的内容：领域流程、操作手册、代码规范、可复用脚本、工具使用方法。不适合：用户隐私数据、动态变化的机密、与当前任务无关的长文档。

### Memory

Deep Agents 的 memory 由 `AGENTS.md` 风格的 Markdown 文件组成，在启动时加载。它适合放长期有效的项目约定、代码风格、领域规则与用户偏好。

```python
agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",
    memory=["./AGENTS.md"],
)
```

Memory 与 skills 的区别：

- Memory 是始终加载的长期上下文；Skills 是按需读取的能力包。
- Memory 适合“始终要知道的规则”；Skills 适合“遇到某类任务才需要的方法”。
- Memory 会持续占用上下文，必须控制长度；Skills 更像模块化的知识库。

### Human-in-the-loop

通过 `interrupt_on` 可以让指定工具在真正执行前暂停审批：

```python
agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",
    tools=[send_email, edit_file],
    interrupt_on={"send_email": True, "edit_file": True},
)
```

执行会暂停，用户可以选择批准、编辑参数或拒绝。底层是 LangGraph 的 interrupt 与检查点。

## Backend 与权限

Deep Agents 的文件工具可以路由到不同后端：

| 后端 | 存储位置 | 适用场景 | 注意 |
| --- | --- | --- | --- |
| `StateBackend` | 当前线程的 LangGraph state | 临时工作区、短期任务 | 跨线程不共享，线程结束或清理后消失 |
| `FilesystemBackend` | 本地磁盘目录 | 受控的本地文件任务 | 必须使用绝对 `root_dir`，并设置 `virtual_mode=True` 才能启用路径限制 |
| `StoreBackend` | LangGraph Store | 跨线程长期记忆与工件 | 需要配置持久化 Store 与命名空间 |
| `CompositeBackend` | 多个后端按路径路由 | 项目文件与内部状态分离 | 路由顺序与隔离要测试 |
| 沙箱后端 | 隔离环境内文件系统 | 需要运行命令或安装依赖 | 权限规则不覆盖沙箱 |

权限通过声明式规则设置：

```python
from deepagents import FilesystemPermission, create_deep_agent
from deepagents.backends import FilesystemBackend

workspace = "/Users/me/agent-workspace"

agent = create_deep_agent(
    model="anthropic:claude-sonnet-4-6",
    backend=FilesystemBackend(root_dir=workspace, virtual_mode=True),
    permissions=[
        FilesystemPermission(
            operations=["read"],
            paths=["/workspace/.env", "/workspace/**/*.key"],
            mode="deny",
        ),
        FilesystemPermission(
            operations=["write"],
            paths=["/workspace/Confidential/**"],
            mode="interrupt",
        ),
        FilesystemPermission(
            operations=["read", "write"],
            paths=["/workspace/**"],
            mode="allow",
        ),
        FilesystemPermission(
            operations=["read", "write"],
            paths=["/**"],
            mode="deny",
        ),
    ],
)
```

规则按声明顺序匹配，**第一条匹配的规则生效**；没有匹配时默认允许。上面的示例先写敏感路径的拒绝与审批，再写工作区允许，最后用 `/**` 兜底拒绝。路径是模型可见的虚拟路径，实际映射取决于 backend，请按你的根目录约定调整。

更关键的限制：

- 权限只作用于内置文件工具（`ls`、`read_file`、`write_file`、`edit_file` 等）。
- 自定义工具、MCP 工具和沙箱命令不受这些规则约束。
- 需要自定义校验逻辑或审计时，使用后端 policy hooks 或在工具包装层实现。
- `LocalShellBackend` 直接访问宿主机，没有隔离，只适合受控开发环境。

:::warning 不要开启“本地无隔离”当默认
官方文档明确提醒，`LocalShellBackend` 在宿主机执行文件与 Shell 操作，没有隔离。生产必须使用沙箱后端，或把 Agent 放到隔离容器中，并限制它可访问的目录与凭证。权限规则不能替代沙箱。
:::

## 流式与可观测性

Deep Agents 会为消息、工具调用、状态更新与子 Agent 输出发出事件。使用子图流式时，可以分辨事件来自主 Agent 还是某个子 Agent，从而在 UI 中展示任务树。

配合 LangSmith 或 OpenTelemetry，可以追踪：

- 每次模型调用的输入输出与 token。
- 每次工具调用的参数、耗时与结果。
- 子 Agent 的创建、委派与返回。
- 摘要触发与上下文卸载。
- 中断、审批与恢复。

## 什么时候不用 Deep Agents

- 任务很短，一个 `create_agent` 加两个工具足够。
- 你需要完全自定义状态拓扑，而默认中间件会干扰。
- 你不能接受它默认允许的文件系统模型，或无法配置合适的后端。
- 你不需要文件系统与子 Agent，但希望最小依赖。

使用 Deep Agents 的正确姿势，是把它当作“带默认值的 Harness 框架”：先接受默认值快速做原型，再逐个检查默认中间件、后端、权限与上下文策略是否符合你的风险模型。

:::interview “Deep Agents 和 LangGraph 是什么关系？什么时候不用 Deep Agents？”
Deep Agents 是构建在 LangChain 与 LangGraph 之上的 harness，它把规划、子 Agent、文件系统、上下文压缩、技能与记忆做成默认能力，LangGraph 提供状态图与持久化运行时。需要完全控制图拓扑、审批位置或状态结构时，直接用 LangGraph；简单工具循环用 `create_agent`；需要长任务与上下文隔离时，Deep Agents 最省力。
:::

## 延伸阅读

- [Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)
- [Deep Agents customization](https://docs.langchain.com/oss/python/deepagents/customization)
- [Deep Agents permissions](https://docs.langchain.com/oss/python/deepagents/permissions)
- [Deep Agents subagents](https://docs.langchain.com/oss/python/deepagents/subagents)
