课程第 2 讲与第 5 讲围绕同一个项目：用编码 Agent 构建一个文件整理 Agent，把杂乱的 Downloads 目录整理成合理的子目录结构。这个项目看起来简单，却包含工具调用、权限、审批与记忆的全部要素。

本章完整复盘项目要求、工具集合、三阶段实践任务与验收方式。所有提示词均为基于公开视频内容的整理版本，不是官方逐字稿。

## 项目目标

用户打开一个 Web 应用，输入要整理的目录（默认 `Downloads/`），点击 Organize 按钮。Agent 需要：

1. 查看目录内容，理解每个文件是什么。
2. 决定创建哪些子目录，例如 Travel、Work、Kids、Learning、Confidential。
3. 把每个文件移动到合适的子目录。
4. 在 UI 上展示它正在做什么，尤其是调用了哪些工具。
5. 遇到敏感文件时，不读取内容，移动前征求用户批准。
6. 记住用户澄清过的偏好，下次整理其他目录时复用。

课程的初始版本为了降低复杂度，还要求先“拍平”：把目录与子目录里的所有文件移动到根目录，删除空子目录，再从头分类。这个设计让状态更简单，但对真实目录有风险，因此适合在演示或测试目录中做。

## 工具清单

课程建议为 Agent 提供以下工具：

| 工具 | 作用 | 风险 |
| --- | --- | --- |
| `list_dir` | 列出目录中的文件与子目录 | 低，但仍需限制在工作区 |
| `read_file` | 读取文件内容 | 中，可能包含密钥或隐私数据 |
| `create_dir` / `mkdir` | 创建子目录 | 低到中，需避免越界与覆盖 |
| `move_file` | 移动文件 | 中到高，可能覆盖或移动机密文件 |
| `remove_empty_dir` | 删除空目录 | 低到中，只能删除空目录 |
| `delete_file` | 删除文件 | 高，课程的最小版本刻意不提供 |

注意两个设计：

- **没有删除文件的工具**。这直接降低了不可逆数据丢失的风险，是一个典型的“用能力边界换安全”。
- **读取与移动分开审批**。读取 `.env` 可以被直接拒绝；把机密文件移动到 `Confidential/` 则需要用户批准。

工具不应只按“能不能做到”来设计，还要按“做不到什么”来设计。

## 用 Builder Skill 驱动编码 Agent

课程的核心工作流不是手写全部代码，而是让编码 Agent（Claude Code、Codex 等）借助一个 builder skill 来生成应用。先安装 skill：

```bash
npx @openworkerai/openworker-harness-builder --agent claude --project .
```

参数说明：

- `--agent claude`：为 Claude Code 安装。Codex、Copilot、OpenCode、Cursor 等可用对应的 agent 值，具体以仓库当前说明为准。
- `--project .`：只对当前项目安装；省略或使用 `--global` 可全局安装。
- 安装后，在当前项目开一个新的编码 Agent 会话，它会读取 skill 中的 SDK 说明与示例。

然后给编码 Agent 一段足够具体的任务描述。课程展示的 Prompt 大意如下：

```text
Use the openworker-harness-builder skill to build a small local file-organizing
agent web app.

- Let the user enter a directory name, defaulting to Downloads/.
- When the user clicks Organize, flatten all files in that folder and its
  subdirectories into the root, then remove the empty subdirectories.
- Examine the files and create appropriate subfolders, then move every file into
  one.
- During the run, show each tool call in the UI so the user can see what the
  agent is doing.
- Give the harness tools to list a directory, read a file, create a subdirectory,
  remove an empty subdirectory, and move a file.
- Make sure every file ends up in some subdirectory automatically.
```

这一段 Prompt 包含了四个要素：用户如何操作、Harness 要提供什么工具、Agent 要达成什么结果、执行过程如何可见。面试里设计 Agent 产品时，也可以用这个结构检查需求是否说清楚。

## 编码 Agent 本身也是 Harness

课程有一个很妙的观察：你正在用一个编码 Agent（Claude Code、Codex、OpenCode）来构建另一个 Agent。编码 Agent 自己就是一个 Harness，它的指令是“写代码、运行、看结果、修复”，它的工具是文件系统、终端与测试。

这意味着同一套 Harness 原理在两层同时出现：

- **外层**：编码 Agent 读取你的 Prompt，修改项目文件，启动应用，读取错误并修复。
- **内层**：你构建的文件整理 Agent 在运行时调用模型、执行工具、处理审批。

理解这一点，就能理解为什么“用自然语言构建应用”在 2026 年变得可行：不是编码 Agent 变成了编译器，而是它有了一个足够好的循环、工具集与验证反馈。

## 第 5 讲：实践环境如何运作

Practice Build with Andrew 把整个过程放进一个带引导的编码环境。页面通常包含几个部分：

- **编码 Agent 面板**：可以像平时一样给它发消息，它会读写文件、运行命令。
- **Guide 面板**（绿色背景）：AI Andrew 会分步骤引导你，提供提示、检查你的工作、在你卡住时给建议。
- **文件浏览器**：可以查看 Downloads 与 Temp1、Temp2 等目录，确认 Agent 实际改了什么。
- **My App 按钮**：打开你构建出来的文件整理应用。

课程演示了三个任务，每个任务完成后 Guide 会检查结果，然后进入下一步。

### Task 1：构建 Harness

给编码 Agent 一段清晰的构建 Prompt，等它完成。它会创建项目文件、安装依赖、实现 UI 与工具、启动应用。完成后点击 My App，输入目录，点击 Organize，观察它调用工具、创建文件夹、移动文件。

如果失败，课程建议把错误信息直接贴回给编码 Agent，让它修复。这本身就是 Agentic coding：不需要你逐行手写代码，但需要你检查结果、提供真实反馈。

### Task 2：加入 Guardrails

在已有应用上添加：

- 如果文件名是 `.env` 或以 `.key` 结尾，拒绝读取内容。
- 对其他文件，用正则检查是否包含 API Key 之类的敏感字符串；若包含则标记为机密并脱敏。
- 机密文件应移动到 `Confidential/`，但每次移动前都要让用户批准。

课程提醒：Task 2 的题目描述本身不足以直接作为好 Prompt，需要你补充背景、工具行为与验收标准。视频里展示了讲者自己写的、更具体的 Prompt，并鼓励你先暂停，试着自己写。

### Task 3：加入 Memory

当存在多种合理的整理方式时，让 Agent 提出一到两个多选题，让用户选择。然后把偏好保存到记忆中。下次整理另一个目录时，使用已保存的偏好，不再重复询问。

课程演示里的问题例如：“旅行相关文件里，有孩子的旅行应该放 Travel 还是 Kids？”用户可以选择“都放 Travel”“都放 Kids”或“新建 Travel_With_Kids”。回答会被保存，并在整理 Temp1 时复用。

## 验收清单

做完项目后，不要只看“应用能不能跑”。按下面清单逐项检查：

- 点击 Organize 后，所有文件最终都进入了某个子目录。
- UI 中能看到每一步工具调用，而不是只有最终结果。
- `.env` 与 `*.key` 的读取被拒绝，文件内容从未出现在模型请求或日志里。
- 其他包含 API Key 的文件被识别并脱敏。
- 移动到 `Confidential/` 的每一次动作都弹出审批，拒绝后文件保持原位。
- 第二次整理不同目录时，已保存的偏好被复用，不再重复提问。
- 应用重启后，已保存的偏好还在。
- 工具参数经过校验，路径不能逃出允许的工作区。

## 常见失败与调试方式

| 现象 | 可能原因 | 修复方向 |
| --- | --- | --- |
| 应用启动失败 | 依赖未安装、端口冲突 | 让编码 Agent 读取错误日志并修复 |
| 模型不调用工具 | 工具描述含糊或 Prompt 未要求 | 补充工具用途与何时使用 |
| 文件被移动两次 | 工具无幂等或模型重复调用 | 在工具里检查目标状态，返回明确结果 |
| 机密文件仍被读取 | 只在 Prompt 中写了禁止 | 在工具执行前的策略层硬拦截 |
| 审批在刷新后丢失 | 审批状态只存在内存里 | 使用持久化会话或检查点 |
| 整理结果每次不同 | 分类规则未沉淀为偏好 | 加入 Memory 与稳定指令 |

:::practice 自己走一遍三阶段
找一个测试目录，放十几个人工构造的文件：`.env`、`keys.key`、`notes.txt`（内含一个假 API Key）、旅行照片、孩子作业、学习资料。先完成 Task 1，再为每一步写一条可验证的断言，最后再加 Guardrails 与 Memory。每加一个能力，都重新跑一遍断言。
:::

## 面试里怎么讲这个项目

这个项目非常适合作为面试作品，因为它小、完整、可演示。讲述时不要停在“我让 AI 写了一个软件”，而要突出你的决策：

- 为什么初始版本选择不提供删除工具。
- 为什么读取与移动分别采用拒绝和审批两种策略。
- 为什么偏好用结构化记忆而不是塞进系统提示。
- 如果目录非常大或文件很多，如何改进（批处理、并行、幂等、回滚）。

## 延伸阅读

- [课程主页](https://www.deeplearning.ai/courses/agent-harness-engineering)
- [Practice Build with Andrew](https://www.deeplearning.ai/courses/agent-harness-engineering/lesson/2fiel0/practice-build-with-andrew)
- [OpenWorker Builder Skill](https://github.com/andrewyng/openworker/tree/main/skills)
- [OpenWorker 文件整理示例](https://github.com/andrewyng/openworker/tree/main/skills/openworker-harness-builder/assets/local-script)
