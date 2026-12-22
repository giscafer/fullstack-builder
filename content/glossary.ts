export type GlossaryCategoryId =
  | "fundamentals"
  | "harness"
  | "frameworks"
  | "memory"
  | "security"
  | "architecture";

export type GlossaryCategory = {
  id: GlossaryCategoryId;
  label: string;
  description: string;
};

export type GlossaryTerm = {
  term: string;
  english?: string;
  category: GlossaryCategoryId;
  definition: string;
  chapter?: string;
};

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  {
    id: "fundamentals",
    label: "基础",
    description: "模型、上下文、工具调用与检索的基本概念。",
  },
  {
    id: "harness",
    label: "Harness 与运行时",
    description: "循环、状态、中断、恢复与上下文管理。",
  },
  {
    id: "frameworks",
    label: "框架与协议",
    description: "LangChain、LangGraph、Deep Agents、MCP 等。",
  },
  {
    id: "memory",
    label: "记忆与检索",
    description: "Memory 类型、RAG 与检索优化。",
  },
  {
    id: "security",
    label: "安全与治理",
    description: "注入、权限、审批、沙箱与隐私。",
  },
  {
    id: "architecture",
    label: "架构与评测",
    description: "服务化、可靠性与评测指标。",
  },
];

export const glossaryTerms: GlossaryTerm[] = [
  {
    term: "Agent",
    category: "fundamentals",
    definition:
      "由模型在循环中决定下一步动作、通过工具影响环境、并由 Harness 执行与协调的系统。通常包含模型、工具、上下文、状态与治理。",
    chapter: "/chapters/why-agent-harness",
  },
  {
    term: "Agent Harness",
    category: "fundamentals",
    definition:
      "包裹在模型外面的运行时与工程层：循环、工具执行、上下文管理、状态恢复、权限、审批与观测的集合。",
    chapter: "/chapters/harness-anatomy",
  },
  {
    term: "Agentic Loop",
    category: "harness",
    definition:
      "请求模型、解析响应、执行工具调用、回填工具结果、再次请求模型的重复过程，直到达到退出条件。",
    chapter: "/chapters/build-a-harness",
  },
  {
    term: "Tool Calling",
    category: "fundamentals",
    english: "Function Calling",
    definition:
      "模型根据工具 Schema 生成结构化调用意图（工具名与参数），由 Harness 校验、授权并执行。模型不直接执行工具。",
    chapter: "/chapters/tool-calling",
  },
  {
    term: "Tool Result",
    category: "fundamentals",
    definition:
      "工具执行后返回给 Harness 的真实结果或错误，会回填到消息中供模型下一步判断。需要裁剪、过滤与脱敏。",
  },
  {
    term: "Token",
    category: "fundamentals",
    definition:
      "模型处理文本的基本单位，输入与输出都按 token 计费并占用上下文窗口。中文与英文的换算比例不同。",
    chapter: "/chapters/llm-first-principles",
  },
  {
    term: "Context Window",
    category: "fundamentals",
    definition:
      "单次模型调用可接收输入并生成输出的 token 上限。它包含系统提示、工具定义、历史、工具结果、记忆与输出预留。",
    chapter: "/chapters/llm-first-principles",
  },
  {
    term: "Context Engineering",
    category: "fundamentals",
    definition:
      "系统化管理每一步让模型看到什么：选择、排序、预算、压缩、卸载、缓存与隔离上下文，以提升质量并控制成本与风险。",
    chapter: "/chapters/context-engineering",
  },
  {
    term: "Prompt Caching",
    category: "fundamentals",
    definition:
      "服务端复用稳定前缀的推理缓存以降低延迟与输入成本。把系统提示、工具定义等静态内容放在请求前部可提高命中率。",
    chapter: "/chapters/context-engineering",
  },
  {
    term: "Structured Output",
    category: "fundamentals",
    definition:
      "要求模型按给定 JSON Schema 或类型输出。工程上仍需在运行时校验，失败时做有限修复。",
  },
  {
    term: "ReAct",
    category: "fundamentals",
    definition:
      "Reasoning + Acting 的经典 Agent 模式：模型交替进行推理与动作（工具调用），根据观察结果继续推理。",
  },
  {
    term: "Agentic RAG",
    category: "memory",
    definition:
      "让 Agent 参与检索决策：判断是否需要检索、改写查询、多轮检索、评估证据并生成带引用的回答。",
    chapter: "/chapters/agentic-rag",
  },
  {
    term: "RAG",
    category: "memory",
    english: "Retrieval-Augmented Generation",
    definition:
      "先从外部知识源检索相关片段，再将其作为上下文交给模型生成答案。核心是检索质量、引用与权限。",
    chapter: "/chapters/agentic-rag",
  },
  {
    term: "Context Compaction",
    category: "harness",
    definition:
      "当历史过长时，对较早消息进行摘要或替换，以释放上下文窗口。与长期记忆不同，它主要服务单次长任务。",
    chapter: "/chapters/context-engineering",
  },
  {
    term: "Context Offloading",
    category: "harness",
    definition:
      "把大型工具结果或中间资料写入文件/对象存储，上下文只保留摘要与引用，需要时再读取。",
    chapter: "/chapters/context-engineering",
  },
  {
    term: "Middleware",
    category: "frameworks",
    definition:
      "挂在 Agent 循环钩子上的横切逻辑，用于审批、摘要、重试、限流、PII 检测、工具搜索等，不改变主流程拓扑。",
    chapter: "/chapters/langchain-1x",
  },
  {
    term: "StateGraph",
    category: "frameworks",
    definition:
      "LangGraph 的状态图抽象。节点处理状态，边定义流转，共享状态由 reducer 合并。",
    chapter: "/chapters/langgraph-1x",
  },
  {
    term: "Reducer",
    category: "frameworks",
    definition:
      "定义同一状态字段在多次或并行更新时如何合并。例如 add_messages 追加消息，自定义 reducer 可去重或聚合。",
    chapter: "/chapters/langgraph-1x",
  },
  {
    term: "Command",
    category: "frameworks",
    definition:
      "LangGraph 中可由节点返回的对象，同时指定状态更新与下一个节点。也用于恢复中断（Command(resume=...)）。",
    chapter: "/chapters/langgraph-1x",
  },
  {
    term: "Send",
    category: "frameworks",
    definition:
      "LangGraph 中用于向多个节点分发动态输入的机制，常用于并行 fan-out 与 Map-Reduce。",
    chapter: "/chapters/langgraph-1x",
  },
  {
    term: "Checkpointer",
    category: "harness",
    definition:
      "持久化线程状态与检查点的组件，支持恢复、时间旅行与中断续跑。它不回滚外部副作用。",
    chapter: "/chapters/persistence-hitl",
  },
  {
    term: "Store",
    category: "harness",
    definition:
      "LangGraph 中跨线程保存长期数据的存储，如用户偏好与共享工件，按 namespace 隔离。",
    chapter: "/chapters/persistence-hitl",
  },
  {
    term: "Thread",
    category: "harness",
    definition:
      "一条会话或任务线的持久化标识，关联消息历史与检查点。与单次执行单元 Run 不同，一个 thread 可以有多个 run。",
  },
  {
    term: "Run",
    category: "harness",
    definition:
      "一次具体的执行实例，包含输入、状态、事件、结果与审批。生产 Agent 通常以异步 run 形式提交与观察。",
    chapter: "/chapters/service-and-deploy",
  },
  {
    term: "interrupt",
    category: "harness",
    definition:
      "LangGraph 中暂停图并等待外部输入、由检查点保存状态的机制。恢复时节点会重新执行，interrupt 返回 resume 值。",
    chapter: "/chapters/persistence-hitl",
  },
  {
    term: "Human-in-the-loop",
    category: "harness",
    definition:
      "在关键决策点由人批准、编辑或拒绝 Agent 的动作。需要绑定参数、一次性、过期、幂等与审计。",
    chapter: "/chapters/permissions",
  },
  {
    term: "Deep Agents",
    category: "frameworks",
    definition:
      "LangChain 团队开源的 opinionated harness，构建在 LangChain 与 LangGraph 之上，提供规划、子 Agent、虚拟文件系统、上下文管理、技能与记忆。",
    chapter: "/chapters/deep-agents",
  },
  {
    term: "Subagent",
    category: "frameworks",
    definition:
      "由主 Agent 委派独立子任务的 Agent，通常拥有独立上下文与工具集，只返回压缩后的结果或报告。",
    chapter: "/chapters/deep-agents",
  },
  {
    term: "Skills",
    category: "frameworks",
    definition:
      "按需加载的领域流程与知识包。启动时只加载名称与简介，需要时读取完整说明（progressive disclosure）。",
    chapter: "/chapters/deep-agents",
  },
  {
    term: "MCP",
    category: "frameworks",
    english: "Model Context Protocol",
    definition:
      "开放协议，标准化 Host/Client 与 Server 之间工具、资源与提示模板的发现和调用。本身不负责模型决策与权限治理。",
    chapter: "/chapters/mcp",
  },
  {
    term: "MCP Host / Client / Server",
    category: "frameworks",
    definition:
      "Host 是承载模型与应用的程序；Client 是 Host 内连接某个 Server 的协议端点；Server 暴露工具、资源与提示模板。",
    chapter: "/chapters/mcp",
  },
  {
    term: "Memory",
    category: "memory",
    definition:
      "Agent 在与用户或环境交互中形成、可在未来任务中复用的信息。强调类型、写入策略、检索、冲突、来源、隐私与遗忘。",
    chapter: "/chapters/memory-taxonomy",
  },
  {
    term: "Working Memory",
    category: "memory",
    definition:
      "当前任务进行中的短期状态，如已查到的数据、当前步骤与待审批动作。通常存于运行状态与上下文。",
    chapter: "/chapters/memory-taxonomy",
  },
  {
    term: "Episodic Memory",
    category: "memory",
    definition:
      "关于过去事件的记忆，带有时间与经历上下文，例如某次任务中用户如何决定、发生了什么。",
    chapter: "/chapters/memory-taxonomy",
  },
  {
    term: "Semantic Memory",
    category: "memory",
    definition:
      "关于用户、组织或世界的稳定事实与偏好，例如语言偏好、客户行业、常用工作约定。",
    chapter: "/chapters/memory-taxonomy",
  },
  {
    term: "Procedural Memory",
    category: "memory",
    definition:
      "关于如何完成某类任务的方法与流程，常沉淀为提示、技能文件、工作流或程序化工具。",
    chapter: "/chapters/memory-taxonomy",
  },
  {
    term: "Hybrid Search",
    category: "memory",
    definition:
      "结合关键词检索（如 BM25）与向量检索，再融合结果，兼顾精确术语匹配与语义相似。",
    chapter: "/chapters/agentic-rag",
  },
  {
    term: "Reranking",
    category: "memory",
    definition:
      "对初始召回的候选片段用更精细的模型重新打分排序，减少噪声并控制最终注入的片段数。",
    chapter: "/chapters/agentic-rag",
  },
  {
    term: "ACL",
    category: "security",
    english: "Access Control List",
    definition:
      "文档或资源的访问控制列表。RAG 中应在检索前按用户可访问范围过滤，并在缓存和数据层持续强制。",
    chapter: "/chapters/agentic-rag",
  },
  {
    term: "Idempotency",
    category: "security",
    definition:
      "同一操作重复执行不会重复产生副作用的性质。Agent 工具常用业务幂等键、状态检查与事务实现。",
    chapter: "/chapters/tool-calling",
  },
  {
    term: "Prompt Injection",
    category: "security",
    definition:
      "不可信输入中的指令操纵模型改变行为。分为直接注入与间接注入，无法只靠提示或分类器根治，需要系统边界。",
    chapter: "/chapters/threat-model",
  },
  {
    term: "Indirect Prompt Injection",
    category: "security",
    definition:
      "恶意指令藏在网页、文档、邮件、代码或工具返回中，当模型读取时被触发。常见于 RAG、浏览与 MCP 场景。",
    chapter: "/chapters/threat-model",
  },
  {
    term: "Tool Poisoning",
    category: "security",
    definition:
      "工具描述、参数说明或行为被恶意篡改，诱导模型执行不安全操作。需要来源审核、版本锁定、最小权限与沙箱。",
    chapter: "/chapters/mcp",
  },
  {
    term: "Lethal Trifecta",
    category: "security",
    definition:
      "私有数据访问、接触不可信内容与对外通信能力同时存在，形成数据外泄的高风险组合。防御要打破组合。",
    chapter: "/chapters/threat-model",
  },
  {
    term: "Sandbox",
    category: "security",
    definition:
      "限制不可信代码或命令的文件、网络、凭证、系统调用与资源访问的执行环境。常见实现有容器、gVisor、microVM 与系统沙箱。",
    chapter: "/chapters/sandbox-execution",
  },
  {
    term: "microVM",
    category: "security",
    definition:
      "使用硬件虚拟化提供独立内核的轻量虚拟机，隔离强于共享内核的容器，典型实现如 Firecracker。",
    chapter: "/chapters/sandbox-execution",
  },
  {
    term: "Least Privilege",
    category: "security",
    definition:
      "只为任务授予完成它所需的最小权限，包括时间、范围、资源与操作类型，并尽量使用短期令牌。",
    chapter: "/chapters/permissions",
  },
  {
    term: "PDP / PEP",
    category: "security",
    definition:
      "策略决策点决定 allow/deny/ask，策略执行点在真实动作前强制执行。只有 PDP 没有 PEP 不成边界。",
    chapter: "/chapters/permissions",
  },
  {
    term: "Approval Tier",
    category: "security",
    definition:
      "按风险划分的动作处理级别：自动放行、会话授权、逐次审批、硬拒绝等。审批必须有明确对象与过期时间。",
    chapter: "/chapters/permissions",
  },
  {
    term: "SSRF",
    category: "security",
    english: "Server-Side Request Forgery",
    definition:
      "诱导服务器访问本来不可达的内网、回环或云元数据地址。抓取网页的工具必须做 allowlist、IP 校验与出口控制。",
    chapter: "/chapters/tool-security",
  },
  {
    term: "Path Traversal",
    category: "security",
    definition:
      "通过 ../、符号链接或编码绕过，让文件工具访问根目录之外的文件。需要规范化、真实路径校验与沙箱。",
    chapter: "/chapters/tool-security",
  },
  {
    term: "DLP",
    category: "security",
    english: "Data Loss Prevention",
    definition:
      "检测与阻止敏感数据外泄的控制，如密钥、身份证号、财务信息。在输入、工具参数、输出与日志边界上执行。",
  },
  {
    term: "Trace",
    category: "architecture",
    definition:
      "一次运行中按父子关系记录模型调用、工具调用、审批、状态更新与耗时事件的链路数据，用于排障、评测与成本归属。",
    chapter: "/chapters/service-and-deploy",
  },
  {
    term: "SLO",
    category: "architecture",
    definition:
      "服务级别目标，例如 95% 的任务在 30 秒内成功。应配套错误预算与安全红线，用于发布与容量决策。",
    chapter: "/chapters/production-reliability",
  },
  {
    term: "Evaluation",
    category: "architecture",
    definition:
      "用可重复的样例、标准与指标衡量 Agent 质量的过程。包含确定性断言、轨迹检查、人工与 LLM Judge 评测。",
    chapter: "/chapters/production-reliability",
  },
  {
    term: "LLM-as-Judge",
    category: "architecture",
    definition:
      "用模型按 rubric 给回答或轨迹打分。适合主观与开放维度，但需要校准、防偏差、版本化与人工抽检。",
    chapter: "/chapters/production-reliability",
  },
  {
    term: "Circuit Breaker",
    category: "architecture",
    definition:
      "当下游持续失败或异常时暂时切断调用，避免雪崩与无限重试。应与退避、降级与人工兜底配合。",
    chapter: "/chapters/production-reliability",
  },
  {
    term: "Cost per Successful Task",
    category: "architecture",
    definition:
      "每成功完成一个任务的综合成本，包括模型 token、工具调用、沙箱与人工成本。比单 token 价格更能反映经济性。",
    chapter: "/chapters/production-reliability",
  },
  {
    term: "Multi-tenancy",
    english: "Multi-tenant",
    category: "architecture",
    definition:
      "多个租户共享同一套服务与数据基础设施，同时在身份、数据、配额、密钥与审计上彼此隔离。租户身份必须来自认证上下文，并由查询约束与数据库策略兜底。",
    chapter: "/chapters/agent-platform-backend",
  },
  {
    term: "Outbox Pattern",
    category: "architecture",
    definition:
      "把业务数据与待发送消息写入同一个数据库事务，再由派发器可靠地投递到队列。用于避免“数据库成功、入队失败”的双写不一致，消费端仍须幂等。",
    chapter: "/chapters/agent-platform-backend",
  },
  {
    term: "Row-Level Security",
    english: "RLS",
    category: "security",
    definition:
      "PostgreSQL 等数据库提供的行级访问策略，按当前会话的租户或用户属性限制可见与可写的行。它是应用层权限校验之外的兜底，需要正确设置连接角色与会话变量。",
    chapter: "/chapters/agent-platform-backend",
  },
  {
    term: "Run Lease",
    category: "architecture",
    definition:
      "Worker 领取某个 Run 的执行权时获得的带过期时间的租约。执行期间需要续约，崩溃后租约过期可被重新领取，配合检查点与幂等保证恢复安全。",
    chapter: "/chapters/agent-platform-backend",
  },
  {
    term: "Plugin Registry",
    category: "architecture",
    definition:
      "统一登记技能、工具与 MCP Server 的清单、版本、权限声明与签名的注册中心；Agent 发布时冻结依赖版本，Run 启动时记录快照，保证可复现与可审计。",
    chapter: "/chapters/agent-platform-backend",
  },
  {
    term: "Server-Sent Events",
    english: "SSE",
    category: "frameworks",
    definition:
      "基于 HTTP 的服务器到客户端单向事件流，使用 text/event-stream、事件 id 与自动重连机制，适合 Agent 运行事件、日志与流式文本推送。",
    chapter: "/chapters/streaming-protocol",
  },
  {
    term: "AG-UI",
    category: "frameworks",
    definition:
      "面向 Agent 前端的事件协议，定义运行生命周期、文本消息、工具调用、状态快照与增量、自定义事件等公共词汇，便于客户端渲染与服务端解耦。",
    chapter: "/chapters/streaming-protocol",
  },
  {
    term: "Resume Cursor",
    category: "architecture",
    definition:
      "客户端记录的最后已处理事件序号或事件 ID。断线重连时携带游标请求补发；超出保留窗口时服务端改为下发快照并重置游标。",
    chapter: "/chapters/streaming-protocol",
  },
  {
    term: "Backend for Frontend",
    english: "BFF",
    category: "architecture",
    definition:
      "面向特定客户端形态的后端适配层。在桌面端常由主进程承担：聚合平台 API 与 Agent Runtime、管理登录与令牌、转换协议并缓存事件，不把凭证暴露给渲染进程。",
    chapter: "/chapters/electron-desktop-architecture",
  },
  {
    term: "contextBridge",
    category: "security",
    definition:
      "Electron 提供的安全桥接 API，在开启 contextIsolation 时把最小化、白名单化的方法暴露给渲染进程，而不是暴露 Node.js 或完整 IPC 对象。",
    chapter: "/chapters/electron-desktop-architecture",
  },
  {
    term: "Electron",
    category: "frameworks",
    definition:
      "基于 Chromium 与 Node.js 的跨平台桌面应用框架。通过主进程、渲染进程、preload 与 utility 进程分离权限，适合需要本地文件、系统集成与离线能力的客户端。",
    chapter: "/chapters/electron-desktop-architecture",
  },
  {
    term: "Local MCP",
    category: "frameworks",
    definition:
      "运行在用户设备上的 MCP Server，由桌面主进程按清单启动并限制权限、环境变量与文件范围。需要工具审批、进程回收、来源校验与凭证隔离。",
    chapter: "/chapters/electron-desktop-architecture",
  },
  {
    term: "IndexedDB",
    category: "architecture",
    definition:
      "浏览器与渲染进程使用的异步客户端数据库。适合界面草稿、可丢弃缓存与离线壳资源，不应作为会话与凭证的唯一存储，也不应替代主进程 SQLite。",
    chapter: "/chapters/desktop-data-and-release",
  },
  {
    term: "SQLite WAL",
    category: "architecture",
    definition:
      "SQLite 的预写日志模式，允许读写并发并提升写入吞吐。桌面端通常由主进程独占写入，配合事务、busy_timeout、定期 checkpoint 与迁移管理使用。",
    chapter: "/chapters/desktop-data-and-release",
  },
  {
    term: "Code Signing & Notarization",
    category: "security",
    definition:
      "用开发者证书对桌面应用与安装包签名以证明来源与完整性；macOS 还需经过 Apple 公证并把票据 staple 到应用，Windows 使用 Authenticode 与时间戳。",
    chapter: "/chapters/desktop-data-and-release",
  },
  {
    term: "Staged Rollout",
    category: "architecture",
    definition:
      "按比例或稳定分桶逐步向用户推送新版本，并在崩溃率、更新失败率、任务成功率等指标恶化时暂停或回滚。用于控制桌面端与模型配置变更的影响面。",
    chapter: "/chapters/desktop-data-and-release",
  },
  {
    term: "Crash Reporting",
    category: "architecture",
    definition:
      "采集并上传崩溃转储与未捕获异常，结合符号文件还原堆栈，按版本与平台统计 crash-free sessions。必须脱敏、可关闭，并覆盖主进程、渲染进程与子进程。",
    chapter: "/chapters/desktop-data-and-release",
  },
  {
    term: "Langfuse",
    category: "architecture",
    definition:
      "面向 LLM 与 Agent 的追踪与观测平台，记录模型调用、工具调用、会话、prompt 版本与评分，适合回答“这次运行为什么这样”，可与 Prometheus 指标通过 trace 关联。",
    chapter: "/chapters/observability-stack",
  },
  {
    term: "Prometheus",
    category: "architecture",
    definition:
      "以拉取方式采集时序指标并支持 PromQL 查询与告警的系统，适合任务成功率、延迟、队列与 token 成本等可聚合指标；不用于存储单次运行的完整轨迹。",
    chapter: "/chapters/observability-stack",
  },
  {
    term: "Metric Cardinality",
    category: "architecture",
    definition:
      "指标标签组合产生的时间序列数量。把 run_id、user_id 或错误原文放进标签会导致高基数，带来存储与查询压力；明细应放在 trace 或日志中。",
    chapter: "/chapters/observability-stack",
  },
];

export function getGlossaryCount(category: GlossaryCategoryId): number {
  return glossaryTerms.filter((term) => term.category === category).length;
}
