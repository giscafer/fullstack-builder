选型面试里最忌讳的回答是“我们用了某某，因为社区很火”。更有说服力的方式，是先把候选方案放在同一张坐标系里，再说明为什么当前约束下某个差异是决定性的。

本章比较五个常被放在一起讨论的方案：OpenAI Agents SDK、Claude Agent SDK、OpenWorker Harness SDK、Deep Agents，以及自研 Harness。它们的抽象层级、运行方式与适用范围并不相同。

## 先放在同一张表里

| 维度 | OpenAI Agents SDK | Claude Agent SDK | OpenWorker Harness SDK | Deep Agents | 自研 Harness |
| --- | --- | --- | --- | --- | --- |
| 定位 | 轻量 Agent 构建组件 | 面向 Claude 的编码/自动化 Agent SDK | 应用内嵌的 Agent 运行时 | 开箱即用的 Python/JS Harness | 完全按业务定制 |
| 语言 | Python、TypeScript | Python、TypeScript | TypeScript、Rust | Python、TypeScript（deepagents.js） | 任意 |
| 核心运行时 | 自带 Agent 循环 | 自带 Agent 循环与工具执行 | Rust 引擎 | LangGraph | 自己实现 |
| 主要模型 | OpenAI 模型为主，可适配其他模型/兼容接口 | Claude 为主 | 多提供方，云端与本地模型 | 任意支持工具调用的模型 | 任意 |
| 持久化 | Sessions、可接外部存储 | Sessions、可恢复会话 | 持久会话、状态目录/数据库 | LangGraph Checkpointer | 自己实现 |
| 人工审批 | 工具审批与中断能力 | 权限模式、hooks、审批 | 审批、session grants、AI reviewer 可选 | HITL / interrupt | 自己实现 |
| 工具 | 函数工具、托管工具、MCP | 内置文件/命令/搜索工具、MCP | 自定义工具、MCP | 文件系统、子 Agent、`task`、MCP | 任意 |
| 子 Agent | Handoffs、Agents as tools | Subagents | 子 Agent/团队 | `subagents`、`task` | 自己实现 |
| 上下文管理 | 手动 + Sessions | 自动压缩 + 手动 | 自动上下文压缩 | 摘要、卸载、技能、文件系统 | 自己实现 |
| 沙箱 | 交给外部环境 | 权限控制 + 典型本地执行 | OpenShell 沙箱可选 | 沙箱后端可选 | 自己实现 |
| 观测 | 内置 tracing，可接外部 | 日志/追踪与钩子 | 可选 trace、usage、导出 | LangSmith/OTel | 自己实现 |

表中是定位对比，不表示某项能力只能由某个方案提供。具体 API 与支持范围会随版本变化，落地前以官方文档为准。

## OpenAI Agents SDK

OpenAI Agents SDK 是从 Swarm 演化而来的轻量 Agent 构建框架，强调几个小而清晰的 primitives：

- **Agents**：模型、指令、工具与配置。
- **Handoffs**：把一个 Agent 的会话交给另一个 Agent。
- **Guardrails**：输入与输出检查。
- **Sessions**：自动维护会话历史。
- **Tracing**：内置运行追踪。

它适合已经在 OpenAI 生态里、希望快速构建工具调用、多 Agent handoff 与 session 管理的团队。由于抽象较薄，它不会替你解决所有执行安全与沙箱问题；执行环境与权限通常由你的应用负责。

选它时要确认：

- 是否需要多模型切换，锁定风险如何评估。
- 会话存储放在哪里、如何做租户隔离。
- 工具执行在哪个边界内，是否接自己的沙箱与策略引擎。
- 观测数据是否需要导出到现有 APM。

## Claude Agent SDK

Claude Agent SDK 与 Claude Code 同源，面向“让 Agent 读写文件、运行命令、调用工具、完成编码与自动化任务”的场景。它的特点包括：

- 内置 Agent 循环与一组文件/命令/搜索工具。
- 权限模式与工具审批机制。
- hooks，用于在工具调用前后插入检查或记录。
- subagents，把独立子任务交给有独立上下文的 Agent。
- MCP 集成，用统一协议接入外部工具。
- sessions，支持保存与恢复会话。

它适合以 Claude 为主要模型、任务偏本地工程或需要强工具执行能力的团队。需要注意：

- 本地文件与命令执行的安全责任仍在你这一侧，需要配合沙箱、目录限制与最小权限凭证。
- 权限模式不能替代业务策略与审计。
- 如果模型需要高度异构或多提供方，评估锁定与能力差异。

## OpenWorker Harness SDK

OpenWorker 的 Harness SDK 把 Agent 循环、持久会话、审批、子 Agent/团队、模型提供方、Guardrails 与可观测性做成一个应用可嵌入的运行时。其官方仓库描述的核心架构是：

- 一个 Rust 引擎驱动循环与工具，TypeScript 与 Rust 两种 SDK。
- 你的应用负责 UI、身份、会话归属与策略选择。
- SDK 负责模型调用、工具调用循环、流式、取消、上下文压缩与恢复。
- 工具可以是应用内回调，也可以通过 MCP 接入。
- 会话持久化可以本地运行，也可以通过独立服务与 Postgres 扩展。
- 可选 OpenShell 沙箱隔离命令与文件执行。

一个 TypeScript 最小示例（来自官方 README，示例中的模型名需要替换）：

```typescript
import { resolve } from "node:path";
import { Harness } from "@openworkerai/harness-sdk";

const model = process.env.OPENWORKER_MODEL;
if (!model) throw new Error("Set OPENWORKER_MODEL");

const harness = await Harness.start({
  stateDir: resolve(".openworker-state"),
  sandbox: "off", // 纯文本示例；生产按需启用沙箱
});

try {
  await harness.setModelProvider({
    name: "OpenAI",
    api: "responses",
    baseUrl: process.env.OPENWORKER_MODEL_URL ?? "https://api.openai.com/v1",
    credentials: { apiKeyEnv: "OPENAI_API_KEY", storage: "memory" },
  });

  const agent = harness.createAgent({
    name: "first-agent-v1",
    instructions: "Give concise, helpful answers.",
    defaultModel: { provider: "OpenAI", name: model },
    tools: [],
    planning: false,
    memory: false,
    scheduling: false,
  });

  const session = await agent.newSession();
  const result = await session.run("Suggest three names for a file-organizing app.");
  if (result.status !== "completed") throw new Error(`Run ended: ${result.status}`);
  console.log(result.finalOutput);
} finally {
  await harness.shutdown();
}
```

官方文档还有几条重要的工程约定：

- Agent 身份不可变；修改指令、工具或审批策略应创建新名称。
- 凭证与持久状态放在模型不可读的文件之外。
- 审批必须来自真实用户决定，观察流结束不等于执行被取消。
- 工具结果不确定时，先核对再重试。
- 优先使用公开 SDK/服务接口，而不是内部表或私有传输方式。

OpenWorker 仍在快速演进，API 可能变化。适合想快速获得“循环 + 会话 + 审批 + 观测”并且偏好本地优先、应用自有 UI 的团队。

## Deep Agents

Deep Agents 的定位是“长任务、复杂多步工作的默认 Harness”。它把以下能力做成默认中间件：

- 虚拟文件系统与可插拔后端。
- 规划（当前版本需显式传入 `TodoListMiddleware`）。
- 子 Agent 委派（`task` 工具）。
- 上下文摘要与卸载。
- Skills 与 `AGENTS.md` 记忆。
- LangGraph 运行时带来的持久化、流式与 interrupt。

它适合需要快速获得长任务能力、并且已经或愿意使用 LangChain 生态的团队。需要注意：

- 默认能力不是安全策略；文件权限只覆盖内置文件工具，自定义工具、MCP 与沙箱命令需要额外控制。
- opinionated 的默认值可能不适合特殊流程，需要评估是否下探到 LangGraph。
- Python 与 TypeScript 版本的功能同步程度需按具体版本确认。

## 自研 Harness

自研并不神秘。第 05 章已经写出核心循环。真正的工作量在循环之外：

- 流式与取消。
- 检查点、恢复与幂等。
- 工具审批与持久化中断。
- 多模型适配、重试、限流与降级。
- 上下文压缩与记忆。
- 多租户、审计与合规。
- 调试、评测、版本迁移与向后兼容。

适合自研的情况：

- 你的产品差异化就在运行时本身，例如特殊的本地执行模型、专用协议、极端成本或延迟要求。
- 现成 SDK 的抽象与你的控制需求冲突，二次定制成本高于自研。
- 团队有长期维护一名运行时工程师的能力。

不适合自研的情况：

- 只是想让 Demo 上线。
- 把“没有依赖”当成目标，却低估了后续功能与安全维护。
- 还没有跑通业务场景，就先投入半年造平台。

## 一个务实的选型步骤

1. 列出前三个业务场景与硬约束：数据能否出域、是否执行本地代码、是否要人审、是否要跨日恢复。
2. 做一张硬约束淘汰表：不满足的直接出局，不要因为 demo 好看而妥协。
3. 用同一个业务样例做 1 到 2 天的 spike：接入工具、跑 20 个任务的评测、观察 trace 与失败模式。
4. 重点检查失败模式：上下文超限、工具超时、审批恢复、重复副作用、租户隔离。
5. 再评估开发效率、生态、许可、维护活跃度与退出成本。

:::interview 如何回答“为什么选这个框架”？
不要只说功能多。用“约束 -> 候选 -> spike -> 结果”的结构：我们先列出安全、部署、长任务恢复三个硬约束，淘汰了 A 与 B；对 C 和 D 用同一组 20 个任务做了 spike，C 在恢复与审批上更直接，D 在上下文管理上更强，但会引入我们不想承担的运行时。最后选择 C，并接受在观测上自建一层导出。能说出代价，比只列优点更可信。
:::

## 退出成本

选型不只看接入，还要看离开：

- 会话与记忆数据能否导出？格式是否开放？
- 工具与 Prompt 是否与厂商绑定？
- 追踪数据能否导出到标准格式（如 OpenTelemetry）？
- 审批与策略是否可以在自己的网关层实现，而不是只能在框架里配置？
- 替换模型、替换运行时、替换沙箱分别需要改多少代码？

好的架构会把业务逻辑、工具定义与权限策略放在相对独立的层，避免被某个 SDK 的 API 形状绑死。

## 延伸阅读

- [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/)
- [Claude Agent SDK](https://docs.claude.com/en/api/agent-sdk/overview)
- [OpenWorker Harness SDK](https://github.com/andrewyng/openworker/tree/main/harness)
- [Deep Agents](https://docs.langchain.com/oss/python/deepagents/overview)
- [Google Agent Development Kit](https://google.github.io/adk-docs/)
