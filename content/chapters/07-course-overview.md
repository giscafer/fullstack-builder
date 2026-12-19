这一部分完整对应 DeepLearning.AI 的短课程《Agent Harness Engineering: Build an agent by wrapping an LLM with a harness》。课程由 Andrew Ng 与 Rohit Prasad 讲授，以 OpenWorker Harness SDK 和一个 Downloads 文件整理项目为主线。

课程本身只有五节视频与一个 Practice Build，但信息密度很高。下面两章先把课程前两讲的核心概念讲透，再逐章拆解 Guardrails、Memory 与实践任务。

| 课程内容 | 课程页时长 | 本书对应章节 |
| --- | --- | --- |
| Build an Agent by Wrapping an LLM with a Harness | 8 分钟 | 本章 |
| Why Agent Harness Engineering | 8 分钟 | 本章 |
| Agent Safety: Implementing Guardrails | 8 分钟 | 第 09 章 |
| Agent Memory | 5 分钟 | 第 10 章 |
| Practice Build with Andrew | 13 分钟 | 第 08、11 章 |
| Code Example / Review Questions / Glossary | 课程内 | 第 08、11 章与全书自测 |

## 一个不断重复的循环

课程把 Agent 的核心画成一个非常朴素的循环：

```text
用户输入需求
   |
   v
Harness 构造请求（指令 + 工具 + 消息）
   |
   v
LLM 生成响应
   |
   +---- 没有工具调用 ----> 把最终回答发给用户
   |
   +---- 有工具调用 ----> Harness 执行工具
                              |
                              v
                        工具结果回填到消息
                              |
                              +----> 再次调用 LLM
```

关键点在最后一步：**工具结果不是终点，而是下一轮模型调用的输入。** 模型根据真实结果重新判断，继续调用工具或给出最终答复。

课程里有一个术语澄清：过去我们用 “prompt” 指传给模型的内容，为了更准确，课程统一称之为 **request**。一次 request 包含系统指令、当前消息历史与可用工具；模型返回 response；response 里可能包含工具调用意图；Harness 执行后得到 tool response，再成为下一轮 request 的一部分。

## Harness 的范围

课程对 Agent Harness 的定义很宽，基本包括你自己写的所有协调代码与工具：

- 接受用户请求，决定何时调用模型。
- 构造发给模型的 request。
- 解析模型的 response。
- 识别工具调用，执行工具，并把结果放回消息。
- 在合适的时候把最终回答发回用户。
- 在循环外围加上 Guardrails、Memory、持久化与观测。

一个 Agent 可以**不**包含某些能力，但几乎所有 Agent 都共享这个循环。课程也明确指出，许多 Agent 会有记忆，但并非全部；不同 Agent 会有非常不同的工具集合。

## 三个关键术语

**Tool call**：模型生成的“我想调用某个工具”的结构化请求，包含工具名与参数。模型本身不执行函数。

**Tool response**：Harness 执行工具后得到的真实结果，可能是成功数据、错误、空结果或部分结果。它会被追加到消息中，成为后续推理的依据。

**Agentic loop**：请求、响应、工具调用、工具结果不断重复，直到模型不再调用工具或满足停止条件的整个过程。

:::insight 为什么这个循环突然好用了
课程提到，直到 2026 年初，这种“用代码包住 LLM、让它反复决定下一步”的模式效果并不够好，原因是模型还不够聪明；而今天，把指令、工具、Guardrails 与 Memory 组合起来，已经能做出相当能干的 Agent。这是模型能力跨过阈值后，工程范式随之改变的例子。
:::

## 同一套循环，长成不同的 Agent

课程用几个例子说明：不同 Agent 的区别，主要不在循环，而在**指令与工具**。

### 文件整理 Agent

给 Agent 的指令是“你是文件整理专家，查看目录内容，创建合适的子目录，把文件移到正确位置”，工具是 `list_dir`、`mkdir`、`move_file` 等。模型自己决定怎么分类，而 Harness 负责真的移动文件。

### 编码 Agent

指令大致是“你是软件工程师，编写代码、运行代码、检查结果、修复错误，直到任务完成”，工具包括文件读写与命令执行。模型写代码，Harness 运行代码并把编译错误或测试结果回填，模型再修正。Claude Code、Codex、OpenCode 本质上都是更复杂的 Harness。

### 客服 Agent

指令是“你是网店客服，帮助用户查订单、处理退款”，工具包括查询订单、查询物流、取消订单、退款。真实产品里，退款这类高影响动作会被 Guardrails 包住，或者要求人工批准。

### 领域创意 Agent

课程还举了一个周末项目：为想做的网站头脑风暴域名，并调用“检查域名是否可用”的工具。模型先想出一批候选，再逐个查询可用性，最后把真正可注册的域名呈现给用户。

这些例子共同说明：**模型是通用的决策器，Harness 决定了它能感知什么、能做什么、做错时会怎样。**

## 课程实践用什么工具

课程使用 **OpenWorker Harness SDK** 来构建文件整理 Agent。它不是一个让模型“更聪明”的库，而是把 Agent 循环、工具调用、审批、会话和流式输出打包起来的运行框架。

按官方仓库当前说明，SDK 的核心形态是：

- 用 Rust 引擎负责 Agent 循环，TypeScript 或 Rust SDK 作为宿主接口。
- 应用自己拥有 UI、身份、会话归属与工具策略。
- Harness 负责模型调用、工具调用循环、流式输出、持久会话与审批。
- 可以用应用内工具，也可以通过 MCP 接入外部工具。
- 支持模型提供方切换、会话恢复、Guardrails 与可选的 OpenShell 沙箱。

本书第 21 章会把 OpenWorker 与 OpenAI Agents SDK、Claude Agent SDK、Deep Agents 做横向对比。这里只需要理解：课程希望你**用现成 Harness 去构建应用**，而不是从零重写循环。

## 为什么叫 Harness Engineering

“Harness”原本有马具、挽具的意思：把动力套住，引导到正确的方向。用在 Agent 上非常贴切：

- 模型提供动力与判断。
- Harness 负责工具、上下文、权限、状态与反馈。
- 没有 Harness，模型只能生成文本；有了 Harness，模型才能完成真实任务。
- 同时，Harness 也限制模型，让它不会因为一次错误判断造成不可逆后果。

软件一直在分层：每一层成熟后，开发者就不必重复实现底层。课程的观点是，Agent Harness 正在成为新的基础层：应用开发者专注自己的业务、工具与用户体验，而不必从零构建并测试循环、审批、持久化和可观测性。

:::interview “Agent Harness Engineering 和 Prompt Engineering 有什么区别？”
Prompt Engineering 优化一次模型调用的输入与输出；Harness Engineering 设计围绕模型的整套运行时：循环如何继续、工具如何执行、上下文如何管理、状态如何恢复、权限如何约束。前者决定“这一次问得好不好”，后者决定“这个系统能否长期做对事”。
:::

## 课程隐藏的主线

把五节课连起来看，会发现课程有一条非常清楚的递进：

1. 先让循环跑起来，接受它“有时不太可靠”。
2. 承认不可靠，于是在工具输入、输出与模型边界上加 Guardrails。
3. 再进一步，让 Agent 拥有跨会话的记忆，从“这次做对”变成“下次更懂你”。
4. 最后，这些能力全部通过实践任务做出来，而不是只看视频。

这条线也是生产级 Agent 的演进路线：**先能跑，再可控，再可记忆，最后可运营。**

## 延伸阅读

- [课程主页](https://www.deeplearning.ai/courses/agent-harness-engineering)
- [第 1 讲：Build an Agent by Wrapping an LLM with a Harness](https://www.deeplearning.ai/courses/agent-harness-engineering/lesson/0k7lsk/build-an-agent-by-wrapping-an-llm-with-a-harness)
- [第 2 讲：Why Agent Harness Engineering](https://www.deeplearning.ai/courses/agent-harness-engineering/lesson/nab5i8/why-agent-harness-engineering)
- [OpenWorker Harness SDK 文档](https://docs.openworker.com/docs/sdk/)
