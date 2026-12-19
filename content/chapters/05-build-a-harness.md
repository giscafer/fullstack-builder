看懂框架的最好方式，是先亲手写一个足够小的 Harness。写完之后，你会发现 LangChain、LangGraph 与 Deep Agents 并没有魔法，它们只是把循环、状态、工具执行与上下文管理做成了可复用的抽象。

本章用约一百行 TypeScript 写一个最小可用版本：支持工具调用、权限判断、人工批准、错误回填、步数上限与工具结果截断。它不追求生产完备，但每个分支都对应一个真实问题。

## 先定义消息与模型接口

不同供应商的消息格式略有差异，这里做一层最小的归一化。

```ts
type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

type Message =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ToolCall[] }
  | { role: "tool"; toolCallId: string; content: string };

type ToolSpec = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  run: (args: Record<string, unknown>) => Promise<unknown>;
};

type ModelReply = {
  content: string;
  toolCalls: ToolCall[];
};

interface ChatModel {
  next(input: {
    system: string;
    messages: Message[];
    tools: Omit<ToolSpec, "run">[];
  }): Promise<ModelReply>;
}

type Decision = "allow" | "ask" | "deny";

type Authorize = (call: ToolCall) => Promise<Decision> | Decision;
type Approve = (call: ToolCall) => Promise<boolean>;
```

`ChatModel` 是一个很薄的适配器：真实实现会调用 OpenAI、Anthropic 或其他模型的 API，把返回结果转换成 `ModelReply`。把供应商差异挡在这里，循环逻辑就能保持清楚。

## 核心循环

```ts
type HarnessOptions = {
  model: ChatModel;
  system: string;
  tools: ToolSpec[];
  authorize: Authorize;
  approve: Approve;
  maxSteps?: number;
  maxToolResultChars?: number;
};

export async function runHarness(task: string, options: HarnessOptions): Promise<string> {
  const {
    model,
    system,
    tools,
    authorize,
    approve,
    maxSteps = 12,
    maxToolResultChars = 8000,
  } = options;

  const toolSpecs = tools.map(({ run: _run, ...spec }) => spec);
  const messages: Message[] = [{ role: "user", content: task }];

  for (let step = 1; step <= maxSteps; step += 1) {
    const reply = await model.next({ system, messages, tools: toolSpecs });

    if (reply.toolCalls.length === 0) {
      return reply.content;
    }

    messages.push({
      role: "assistant",
      content: reply.content,
      toolCalls: reply.toolCalls,
    });

    for (const call of reply.toolCalls) {
      const tool = tools.find((item) => item.name === call.name);
      if (!tool) {
        messages.push({
          role: "tool",
          toolCallId: call.id,
          content: JSON.stringify({
            ok: false,
            error: "UNKNOWN_TOOL",
            message: `没有名为 ${call.name} 的工具。`,
          }),
        });
        continue;
      }

      const decision = await authorize(call);
      if (decision === "deny") {
        messages.push(toolMessage(call.id, {
          ok: false,
          error: "POLICY_DENIED",
          message: "该操作被权限策略拒绝。",
        }));
        continue;
      }

      if (decision === "ask" && !(await approve(call))) {
        messages.push(toolMessage(call.id, {
          ok: false,
          error: "USER_REJECTED",
          message: "用户拒绝了这次操作，请不要重复尝试同一个动作。",
        }));
        continue;
      }

      try {
        const result = await tool.run(call.arguments);
        messages.push(toolMessage(call.id, result, maxToolResultChars));
      } catch (error) {
        messages.push(toolMessage(call.id, {
          ok: false,
          error: "TOOL_FAILED",
          message: error instanceof Error ? error.message : "工具执行失败。",
        }));
      }
    }
  }

  throw new Error(`Agent 超过最大步数 ${maxSteps}，已停止。`);
}

function toolMessage(
  toolCallId: string,
  payload: unknown,
  maxChars = Infinity,
): Message {
  const raw = typeof payload === "string" ? payload : JSON.stringify(payload);
  const content = raw.length > maxChars
    ? `${raw.slice(0, maxChars)}\n...[结果已截断，原长度 ${raw.length} 字符]`
    : raw;
  return { role: "tool", toolCallId, content };
}
```

上面这段代码大约七十行，已经具备 Harness 的骨架。它不是玩具：缺少的是持久化、流式输出、工具参数校验、工具重试、跨会话记忆和更完整的观测，但主干逻辑是完整的。

## 每个分支在解决什么问题

### 1. 工具循环而不是一次调用

模型返回工具调用时，Harness 执行工具并把结果追加到消息里，然后再次调用模型。这个“再调用一次”是 Agent 与普通聊天机器人的分界线。

### 2. 最大步数

模型可能陷入“调用工具 → 得到错误 → 再调用同一个工具”的循环。`maxSteps` 是成本与延迟的保险丝。超过后应该带着可诊断信息停止，而不是静默返回空字符串。

更细的控制还可以加：

- 最大墙钟时间。
- 最大 token 消耗。
- 同一工具连续失败次数。
- 同一参数调用的去重。

### 3. 未知工具返回给模型

模型偶尔会“幻觉”一个不存在的工具。直接抛异常会结束整个任务；返回结构化错误能让它自己纠正。这是 Harness 设计的基本原则：**可恢复的错误尽量作为观察结果回填，不可恢复的错误才中止运行。**

### 4. 权限判断与批准是同步的

`authorize` 决定 `allow / ask / deny`，`approve` 负责真正拿到用户决定。生产系统里，批准往往是异步的：动作被挂起，检查点保存，用户几分钟后点击同意，任务再从挂起点恢复。本章用 `Promise<boolean>` 表达这个语义，便于理解。

:::warning 批准必须是人的决定
不要让模型自己生成“批准”结果，也不要把审批按钮的回调当成普通工具调用。批准是一次可信的用户交互，必须绑定具体的动作、参数、发起人、过期时间与可撤销性。
:::

### 5. 工具结果截断

一个数据库查询可能返回几万字符，直接塞回去会挤爆上下文。截断时要告诉模型发生了什么，最好同时把完整结果存到文件或数据库，并返回一个引用 ID，让模型需要时再读取。

### 6. 工具异常不直接 Crash

工具失败是常态。把错误信息转成回填结果，让模型决定是换一种方法、向用户解释，还是结束任务。但错误消息必须经过清洗，不能把内部堆栈或密钥带给模型。

## 还缺什么

一个能上线的最小 Harness，还至少需要以下增强：

| 缺失项 | 为什么重要 |
| --- | --- |
| 参数 Schema 校验 | 防止模型传入非法类型、越界值或额外字段 |
| 流式输出 | 用户需要在几十秒内看到进展 |
| 持久化与检查点 | 进程重启或等待审批后能够继续 |
| 幂等 | 重试有副作用的工具时不能重复执行 |
| 输入与输出 Guardrail | 敏感信息不能进入模型或离开系统 |
| 轨迹日志 | 出问题时要能回答“它当时看到了什么” |
| 回复格式约束 | 最终答案可能需要校验引用或 JSON |

这也是为什么“手写 Harness”和“用框架”并不矛盾。手写让你理解边界；框架帮你更快获得这些生产特性。你可以先用上面的代码做原型，再把需要的能力逐步替换为 LangGraph 的检查点或 Deep Agents 的中间件。

## 一个最小使用示例

```ts
const tools: ToolSpec[] = [
  {
    name: "read_file",
    description: "读取 workspace 内的文本文件。",
    parameters: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
      additionalProperties: false,
    },
    async run(args) {
      const path = String(args.path);
      if (!path.startsWith("/workspace/")) throw new Error("路径越界");
      return fs.readFile(path, "utf8");
    },
  },
];

const answer = await runHarness("读一下 notes.md，用三句话总结。", {
  model,
  system: "你是文件助手。只读取用户允许目录内的文件。",
  tools,
  authorize: () => "allow",
  approve: async () => false,
});

console.log(answer);
```

注意，`read_file` 内部仍然做了路径检查。`authorize` 返回 `allow` 不代表工具可以信任所有参数；策略层与工具层各自都要强制边界。

:::practice 把循环跑起来
用任意模型 SDK 实现 `ChatModel`，加一个假的 `list_dir` 与 `read_file`。然后故意做三个实验：让模型调用不存在的工具；让 `authorize` 返回 `deny`；让工具抛异常。观察模型在下一轮如何修正。这个练习比读十篇框架介绍更有用。
:::

## 面试速答

**问：为什么需要 maximum steps？** 步数上限防止模型循环、工具错误导致的无限重试、成本失控与延迟不可控，是成本保险丝。

**问：工具报错时应该结束循环吗？** 取决于错误是否可恢复。参数错误、未知工具、权限拒绝通常作为结构化观察结果回填；模型上下文已不可信或达到安全红线时直接中止。

**问：审批中断后如何恢复？** 保存当前图状态、消息、待执行工具调用与参数，恢复时重新校验权限与参数时效，再执行一次；执行要有幂等键，避免恢复时重复副作用。

**问：手写 Harness 有什么价值？** 理解循环与边界后，才能正确使用框架；框架抽象泄漏或需求特殊时，才有能力定位和接管。

## 延伸阅读

- [DeepLearning.AI：Agent Harness Engineering](https://www.deeplearning.ai/courses/agent-harness-engineering)
- [LangChain：Agents](https://docs.langchain.com/oss/python/langchain/agents)
- [Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
