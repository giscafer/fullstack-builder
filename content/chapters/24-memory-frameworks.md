知道了记忆的分类，接下来要回答一个更现实的问题：自己实现，还是用现成框架？

LangMem、Mem0、Letta、Zep 与 Deep Agents 的记忆方案代表了不同路线。没有哪个“最好”，只有哪个与你的存储、治理和交互模式更匹配。

## 一条分界线：记忆谁来做主

这些方案大体分成两类：

- **记忆作为服务/工具**：LangMem、Mem0、Zep 提供记忆的写入、检索与管理能力，Agent 在需要时调用工具或由后台任务处理。
- **记忆作为 Agent 运行时的一部分**：Letta 把长期记忆与有状态 Agent 深度绑定；Deep Agents 把 `AGENTS.md`、Store 与文件系统做进 Harness。

第一类更容易接入现有 Agent；第二类更强调整体运行时与 Agent 状态。选择前先确认：你希望记忆是一个可替换的基础设施，还是 Agent 自身的核心状态？

## LangMem

LangMem 是 LangChain 生态中的记忆 SDK，核心思路是：

- 提供 **semantic / episodic / procedural** 三类记忆概念。
- 提供记忆管理工具，让 Agent 在对话中保存或搜索记忆。
- 支持后台记忆管理，从对话中提取、合并与更新知识。
- 原生使用 LangGraph 的 Store；也可以与任意存储系统配合。

其一大特点是“热路径与后台路径”两种写入方式：

- **热路径（hot path）**：Agent 在对话中通过工具主动写入或检索，延迟敏感、可控。
- **后台路径（background）**：对话结束后由记忆管理器提取和更新，不阻塞用户，但可能有延迟与额外成本。

最小代码形态（API 可能随版本变化，以实现版本为准）：

```python
from langgraph.store.memory import InMemoryStore
from langmem import create_manage_memory_tool, create_search_memory_tool
from langchain.agents import create_agent

store = InMemoryStore(
    index={"dims": 1536, "embed": "openai:text-embedding-3-small"}
)

agent = create_agent(
    model="openai:gpt-6.1-sol",
    tools=[
        create_manage_memory_tool(namespace=("memories",)),
        create_search_memory_tool(namespace=("memories",)),
    ],
    store=store,
)
```

适合：

- 已经在用 LangChain/LangGraph，想要较低接入成本。
- 需要语义、情景、程序三类记忆，并愿意探索后台记忆处理。
- 希望记忆存储与检索路径可替换。

注意：

- 记忆管理工具由模型调用，必须约束写入条件与命名空间隔离。
- 后台记忆处理需要单独评测，避免把临时信息或错误推断写入长期记忆。
- 与具体版本耦合较强，升级前看 changelog。

## Mem0

Mem0 是面向 AI 应用的记忆层，强调自动从对话中提取记忆、去重、合并，并按用户/会话等维度检索。开源版本可以自托管，也提供托管服务。

典型流程：

```text
对话消息 -> 提取候选事实 -> 与已有记忆比较 -> 新增/更新/删除 -> 向量（可选图）存储
查询 -> 按用户/会话过滤 -> 语义检索 -> 返回相关记忆
```

概念上的 SDK 使用：

```python
from mem0 import Memory

memory = Memory()
memory.add(
    "我喜欢靠窗座位，旅行预算在两万以内。",
    user_id="alice",
)
results = memory.search("旅行偏好", user_id="alice")
```

适合：

- 想要开箱即用的“对话自动记忆”能力。
- 多用户、多会话的应用，不想自己写抽取与去重逻辑。
- 接受使用外部存储或托管服务，或愿意自托管组件。

注意：

- 自动记忆的质量取决于抽取与合并策略，必须用自己的数据评测误记、漏记和冲突。
- 开源与托管的功能、扩展能力可能有差异。
- 图谱记忆、平台集成等选项会增加运维与数据治理复杂度。
- 多租户隔离必须确认是按 `user_id`、agent、session 还是组合过滤。

## Letta

Letta（前身是 MemGPT）把“有状态 Agent”作为核心抽象。Agent 长期存在，拥有可编辑的记忆块，并能在对话中管理自己的记忆。

常见概念：

- **Memory blocks**：存放在上下文中的结构化长期记忆，例如“用户画像”“项目约定”，可以带标签与描述。
- **Archival memory**：超出上下文的外部记忆，通过工具搜索。
- **Recall memory**：历史对话的检索。
- **Sleep-time agents / background processing**：在空闲时整理、总结与更新记忆。

Letta 的强项在于“Agent 本身有状态且长期存在”，适合需要持续陪伴、长期项目协作或希望 Agent 自己管理记忆的场景。

适合：

- 需要长期存在的 Agent 实例，而不是一次请求一个临时 Agent。
- 愿意围绕它的 Agent 运行时、存储与部署模型来构建。
- 需要记忆块在上下文中的显式布局与编辑控制。

注意：

- 运行时与数据模型耦合较深，迁移成本需要提前评估。
- 让 Agent 自己管理记忆，需要限制它写入敏感信息、覆盖重要记忆的权限。
- 不同部署方式（自托管/云）与许可条款要确认。

## Zep / Graphiti

Zep 是面向 Agent 的记忆平台，开源核心 Graphiti 是时间感知的知识图谱框架。它强调：

- 从对话与业务数据中抽取实体、关系与事实。
- **双时态（bi-temporal）**：区分“事件何时发生”和“系统何时知道”，支持按时间点查询与处理更正。
- 图检索与向量检索结合。
- 社区摘要、实体消歧、增量更新。

适合：

- 关系复杂、时间敏感、需要多跳查询的场景，例如客户成功、销售、医疗辅助、长期项目。
- 需要知道“在某个时间点，我们相信什么”的应用。

注意：

- 图谱抽取与维护成本高于简单向量库。
- 抽取错误会传播到关系与后续回答，需要人工校验与评测。
- 数据模型复杂，团队需要理解实体、关系、时间与来源。

## Deep Agents 的 Memory

Deep Agents 采用更“工程化”的记忆方案：

- `memory` 参数接收 `AGENTS.md` 之类的 Markdown 文件，启动时始终加载。
- Skills 按需加载，避免把所有长期内容都塞进上下文。
- 虚拟文件系统与后端（`StateBackend`、`StoreBackend`、`FilesystemBackend`、复合后端）提供跨线程或本地持久化。
- 结合 LangGraph Store，可构建更复杂的长期存储。

它适合项目规则、代码约定、领域流程与协作偏好，而不适合直接替代结构化的用户事实库。它的优势是与 Agent 运行时整合，劣势是更偏“文件与提示”，结构化查询和多租户治理需要你补齐。

## 横向对比

| 维度 | LangMem | Mem0 | Letta | Zep / Graphiti | Deep Agents |
| --- | --- | --- | --- | --- | --- |
| 主要形态 | 记忆工具 + 后台处理 | 记忆层/服务 | 有状态 Agent 运行时 | 时序知识图谱平台 | Harness 内置记忆 |
| 存储 | LangGraph Store / 任意 | 向量库 + 可选图 + 平台 | Agent 运行时与数据库 | 图数据库 + 检索 | 文件、Store、后端 |
| 自动抽取 | 支持 | 强项 | 由 Agent/后台处理 | 强项（实体关系） | 有限，偏文件 |
| 时序/冲突 | 需自行设计 | 一定合并能力 | 依赖运行时 | 强项（双时态） | 文件版本/Store |
| 结构化查询 | 中 | 中 | 中 | 强 | 弱到中 |
| 多租户 | 需要命名空间设计 | 需要过滤设计 | 平台侧支持 | 平台侧支持 | 需要 Store 命名空间 |
| 接入成本 | 低（LangChain 生态） | 低到中 | 中到高 | 中到高 | 低（已在用 Deep Agents） |
| 适合 | 通用 Agent 记忆 | 快速个性化 | 长期存在 Agent | 复杂关系与时间 | 项目规则与流程 |

## 分层实现参考

不管用哪个框架，生产系统通常需要多层组合：

```text
工作记忆：LangGraph 状态 / 对话上下文
短期记忆：Checkpointer / 当前线程文件
长期偏好：结构化表 + 向量检索（按用户）
事实与关系：关系库或知识图谱（必要时）
流程知识：Skills / 提示模板 / 过程文件
原始证据：对象存储中的对话与文档，带访问控制
```

一个可落地的数据模型：

```sql
CREATE TABLE memories (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  kind          TEXT NOT NULL,          -- preference | fact | episode | procedure
  content       TEXT NOT NULL,
  embedding     VECTOR(1536),
  source_type   TEXT NOT NULL,
  source_id     TEXT NOT NULL,
  confidence    REAL NOT NULL DEFAULT 1.0,
  status        TEXT NOT NULL DEFAULT 'active',  -- active | superseded | deleted
  valid_from    TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_to      TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ON memories (tenant_id, user_id, status);
```

所有检索查询必须先带上 `tenant_id` 与 `user_id`，并且 `status = 'active'`；向量检索只在这个过滤后的子集内排序。

## 一个简单的记忆服务接口

```python
from dataclasses import dataclass
from typing import Literal

@dataclass
class Memory:
    id: str
    kind: Literal["preference", "fact", "episode", "procedure"]
    content: str
    confidence: float
    source_id: str

class MemoryService:
    def remember(self, user_id: str, kind: str, content: str, source_id: str) -> Memory:
        """写入一条记忆；先检查重复与冲突，再决定新增、更新或忽略。"""
        raise NotImplementedError

    def recall(self, user_id: str, query: str, k: int = 5) -> list[Memory]:
        """按用户过滤后检索，只返回 active 且在有效期内的记忆。"""
        raise NotImplementedError

    def forget(self, user_id: str, memory_id: str) -> None:
        """删除或标记失效，并记录审计事件。"""
        raise NotImplementedError
```

## 选型建议

- **只做项目规则与流程**：Deep Agents 的 `AGENTS.md` + skills 通常够用，不必引入向量库。
- **需要快速做个性化推荐/偏好**：Mem0 或 LangMem 上手快，重点验证写入准确率与隔离。
- **需要长期存在、自己管理记忆的 Agent**：Letta 值得评估。
- **关系复杂、时间敏感、需要多跳**：考虑 Zep / Graphiti 或自建图存储。
- **已有成熟数据平台**：优先用自己的数据库 + 检索栈，记忆框架只做抽取与合并策略。

不要因为“框架支持自动记忆”就省掉治理。自动写错一条记忆，可能比没有记忆更糟。

## Memory Lab：五种方案，同一句追问

<!-- lab:memory -->

:::interview “你会在项目里选哪个记忆框架？”
我会先看三类约束：是否已有 LangGraph/Store 生态、是否需要复杂实体关系与时间查询、团队是否愿意承担图谱或运行时运维。如果只是偏好记忆，我会先用结构化表 + 向量检索或 LangMem；关系复杂再评估 Zep；需要 Agent 自管理记忆再考虑 Letta。最后用同一套评测比较写入准确率、召回命中率和跨租户泄漏，而不是凭功能列表选。
:::

## 延伸阅读

- [LangMem 文档](https://langchain-ai.github.io/langmem/)
- [Mem0 文档](https://docs.mem0.ai/)
- [Letta 文档](https://docs.letta.com/)
- [Zep 文档](https://help.getzep.com/)
- [Graphiti GitHub](https://github.com/getzep/graphiti)
