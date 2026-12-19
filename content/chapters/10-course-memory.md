课程第 4 讲讲的是 Agent Memory。没有记忆的 Agent 每次对话都从零开始，用户不得不一遍又一遍说明自己的偏好；有了记忆，Agent 可以在下次做得更符合用户习惯。

但 Memory 不是“把聊天记录存下来”这么简单。存什么、什么时候写、如何召回、过期与冲突怎么处理，都是架构决策。

## 从一个歧义开始

课程把文件整理应用升级了一下：当模型遇到多种合理组织方式时，先问用户。

例如，用户同时有旅行文件与孩子的文件。那么“带孩子旅行”的资料应该放进 `Travel/`、`Kids/`，还是新建一个 `Travel_With_Kids/`？三种都合理，模型不应该替用户随便决定。

课程提出的交互是：让 Agent 提出一到两个多选问题，用户选择后，Agent 记住这个偏好。以后整理 Temp1、Temp2 或另一个 Downloads 目录时，直接复用，不再重复询问。

这就是 Memory 最典型的用途之一：**把一次性的澄清，变成可持续的个性化。**

## 课程里 Memory 的默认表示

OpenWorker Harness SDK 课程版本提供了一种默认的记忆机制：把记忆表示成一个列表，每个元素是一条偏好或事实。

初始为空，随着交互逐渐增长：

```text
1. 带孩子旅行归入 Kids/；不带孩子的旅行归入 Travel/。
2. 所有在线学习笔记放到 Learning/。
3. 工作相关文件放到 Work/，按项目名再分子目录。
4. 移动机密文件前必须询问我。
```

SDK 同时提供对记忆列表的操作工具，例如：

- 列出所有记忆。
- 读取某条记忆。
- 删除不再需要的记忆。
- 在对话中新增或更新记忆。

Agent 可以在需要时读取记忆，而不是把整个记忆库一次性塞进系统提示。课程也强调，这只是默认机制，真实应用可以替换成更复杂的记忆架构。

## 一张偏好卡片的生命周期

以“带孩子旅行放 Kids”为例：

```text
事件：用户回答多选题
  -> 抽取：偏好 = 带孩子旅行 -> Kids；非亲子旅行 -> Travel
  -> 校验：字段完整，来源为本轮用户回答，非模型猜测
  -> 写入：生成 memory_id，记录来源会话、时间、置信度
  -> 下一次任务：意图识别为整理文件
  -> 召回：查询与“整理文件”相关的偏好
  -> 注入：只放 2 到 3 条相关记忆到上下文
  -> 使用：模型按偏好决定分类
```

如果用户后来改口：“以后带孩子旅行也放 Travel”，系统需要识别冲突、决定以新偏好覆盖旧偏好，或者询问用户是否确认。没有冲突处理，记忆越多，模型越迷茫。

## 记忆与上下文压缩不是一回事

课程在讲 Memory 时顺带提到 **Context Compaction**（过去也叫 Memory Compaction）。它指的是：当代码与 LLM 之间的来回消息太长时，Agent 会自动总结较早的上下文，腾出窗口。

两者容易混淆，但职责不同：

| 概念 | 解决什么 | 生命周期 | 典型位置 |
| --- | --- | --- | --- |
| Guardrails | 防止不当读写与泄漏 | 每次动作 | 工具与模型边界 |
| 上下文压缩 | 单次长任务不超出窗口 | 一次会话内 | 消息历史与检查点 |
| Memory | 跨会话记住偏好与事实 | 多次会话 | 外部存储与检索 |
| RAG / 知识库 | 回答领域知识问题 | 长期 | 文档索引与检索 |

课程中的 OpenWorker SDK 提供自动上下文压缩，并允许调节参数。实际产品里，压缩与记忆需要配合：压缩负责“这一次别忘”，记忆负责“下一次还记得”。

## 其它记忆架构

课程只用一个记忆列表做示范，但明确说 Memory 是一个很大的话题。公开内容里提到的方向包括：

- **Markdown 文件**：把记忆保存在 `MEMORY.md`、`MEMORY.markdown` 等文件中，人类可读、可版本化。编码 Agent 常用这种方式保存项目约定与用户偏好。
- **检索对话历史**：保存完整交互历史，需要时搜索相关片段，再注入上下文。
- **关键事实数据库**：从对话中抽取“我女儿叫 Mina”“我妈妈生日是 5 月 12 日”这类事实，存入结构化数据库或知识图谱，便于精确查询。
- **上下文压缩**：用摘要替代较早消息，减少窗口占用。
- **定制记忆架构**：不同应用需要不同写入、召回、遗忘策略，没有通用银弹。

## 一个记忆列表的实现

```ts
type MemoryItem = {
  id: string;
  kind: "preference" | "fact" | "procedure";
  text: string;
  source: { threadId: string; messageId: string };
  createdAt: string;
  updatedAt: string;
  confidence: number;
};

interface MemoryStore {
  list(): Promise<MemoryItem[]>;
  search(query: string, limit?: number): Promise<MemoryItem[]>;
  add(item: Omit<MemoryItem, "id" | "createdAt" | "updatedAt">): Promise<MemoryItem>;
  remove(id: string): Promise<void>;
}
```

在整理文件前，Harness 可以先执行一次检索：

```ts
const preferences = await memory.search("file organization preference", 5);
const context = preferences.length
  ? `已知用户偏好：\n${preferences.map((item, index) => `${index + 1}. ${item.text}`).join("\n")}`
  : "暂无已知的用户整理偏好。遇到歧义时先询问。";
```

把这段作为系统消息的一部分发给模型，而不是让模型自己调用工具翻找全部记忆，通常更稳定、成本也更低。当然，如果记忆条目很多，也可以让模型按需查询。

## 让 Agent 自己管理记忆

更高级一点的方式，是把记忆操作也做成工具，让模型决定何时写、何时删：

```json
{
  "name": "save_memory",
  "description": "保存用户明确确认、未来仍然有用的长期偏好。不要保存临时任务状态或模型猜测。",
  "parameters": {
    "type": "object",
    "properties": {
      "text": { "type": "string", "description": "一条独立、完整、可执行的偏好" },
      "kind": { "type": "string", "enum": ["preference", "fact"] }
    },
    "required": ["text", "kind"],
    "additionalProperties": false
  }
}
```

课程里的实践任务就是让 Agent 在用户做出选择后保存偏好，并在下次任务中复用。这个设计同时要求：

- **写入条件**：只有用户明确确认的偏好才写入，不保存模型的猜测。
- **唯一性**：相同或相似偏好要合并，避免重复条目。
- **可删除**：用户能查看并删除自己的记忆。
- **租户隔离**：记忆必须按用户、组织或会话命名空间隔离。
- **控制注入量**：只召回相关条目，不是越多越好。

## 两道高价值面试题

**问：为什么不让模型每次自动把所有记忆都读一遍？**

答：记忆会增长，全量注入会占用上下文、增加成本，并引入过期或冲突信息。更合理的是按任务检索 Top-K，配合结构化状态与用户确认。重要且始终有效的规则（如安全边界）可以固定在系统提示中，但不应与动态偏好混在一起。

**问：记忆和 RAG 的区别是什么？**

答：RAG 主要面向外部知识库，内容相对客观、更新由数据源驱动；Memory 主要面向交互中产生的个性化事实与偏好，写入由 Agent 与用户互动驱动，更强调来源、隐私、可修改与冲突处理。两者可以共用向量检索基础设施，但生命周期和治理方式不同。

:::interview 面试官追问“记忆冲突怎么办”
先看来源和时间：用户明确的新指令通常覆盖旧偏好；系统规则拥有更高优先级，不能被用户偏好覆盖；模型推断的记忆置信度最低，应优先询问。工程上保留原始来源与更新时间，允许用户查看、删除与纠正，并用评测监控冲突率与过期率。
:::

## 实践任务的验收要点

对应课程的 Task 3，一个合格的实现应该做到：

- 在出现多解时，真的询问 1 到 2 个清晰的多选题，而不是直接猜。
- 用户回答后，把偏好写入持久存储。
- 新会话说“整理 Temp1”时，能够召回相关偏好并使用。
- 在 UI 或对话中能看到“引用了哪条记忆”，方便用户纠正。
- 用户可以删除记忆；删除后行为回到“没有该偏好”的状态。
- 重启进程后记忆仍然存在。

## 延伸阅读

- [第 4 讲：Agent Memory](https://www.deeplearning.ai/courses/agent-harness-engineering/lesson/796orm/agent-memory)
- [LangChain：Memory](https://docs.langchain.com/oss/python/concepts/memory)
- [LangMem SDK](https://docs.langchain.com/oss/python/langmem)
- [Mem0 文档](https://docs.mem0.ai/)
