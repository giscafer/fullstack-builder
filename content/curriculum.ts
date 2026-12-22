export type Level = "入门" | "进阶" | "高级";

export type Part = {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  color: string;
};

export type Chapter = {
  slug: string;
  number: number;
  partId: string;
  title: string;
  summary: string;
  tags: string[];
  level: Level;
  minutes: number;
};

export type ChapterWithPart = Chapter & {
  part: Part;
};

export const parts: Part[] = [
  {
    id: "orientation",
    number: "00",
    title: "导读",
    subtitle: "先建立一张完整地图",
    description:
      "理解为什么 Agent 工程的重心正在从 Prompt 转向 Harness，以及 Agent 全栈与 AI 应用架构师分别需要什么能力。",
    color: "var(--part-orientation)",
  },
  {
    id: "foundations",
    number: "01",
    title: "基座",
    subtitle: "模型、工具与循环",
    description:
      "从 token、上下文窗口与工具调用协议出发，亲手写出一个可运行、可中断、可扩展的 Agent Harness。",
    color: "var(--part-foundations)",
  },
  {
    id: "course",
    number: "02",
    title: "课程全解",
    subtitle: "Agent Harness Engineering",
    description:
      "完整覆盖 DeepLearning.AI 课程 Agent Harness Engineering 的公开视频内容：循环、动机、文件整理实战、Guardrails 与 Memory。",
    color: "var(--part-course)",
  },
  {
    id: "frameworks",
    number: "03",
    title: "框架",
    subtitle: "LangChain 与 LangGraph",
    description:
      "掌握 create_agent、Middleware、状态图、持久化、interrupt、多 Agent 编排，以及把 Agent 做成可部署的服务。",
    color: "var(--part-frameworks)",
  },
  {
    id: "harness",
    number: "04",
    title: "Harness",
    subtitle: "Deep Agents、MCP 与执行环境",
    description:
      "拆解现代 Harness 的五个平面，深入 Deep Agents、MCP、主流 Agent SDK，以及本地执行、沙箱与隔离边界。",
    color: "var(--part-harness)",
  },
  {
    id: "memory",
    number: "05",
    title: "记忆",
    subtitle: "Memory 与 Agentic RAG",
    description:
      "建立从工作记忆到长期记忆的架构观，读懂 LangMem、Mem0、Letta、Zep，并把 RAG 升级为可控的 Agentic RAG。",
    color: "var(--part-memory)",
  },
  {
    id: "security",
    number: "06",
    title: "治理",
    subtitle: "安全、权限与可靠性",
    description:
      "用威胁模型思考 Prompt Injection、工具投毒与数据外泄，设计最小权限、审批分层、沙箱执行与生产级可观测性。",
    color: "var(--part-security)",
  },
  {
    id: "architecture",
    number: "07",
    title: "架构与面试",
    subtitle: "系统设计、自我测试与作品集",
    description:
      "把知识组织成架构判断与面试表达：参考架构、技术选型、四道系统设计真题、答题框架与 30 天冲刺计划。",
    color: "var(--part-architecture)",
  },
  {
    id: "product",
    number: "08",
    title: "产品工程",
    subtitle: "平台、协议与桌面客户端",
    description:
      "把 Agent 能力交付成产品：FastAPI 平台后端与多租户插件装配、SSE/WebSocket 与 AG-UI 流式协议、React 控制台、Langfuse/Prometheus 可观测性，以及 Electron 桌面端的数据、签名与发布工程。",
    color: "var(--part-product)",
  },
];

export const chapters: Chapter[] = [
  {
    slug: "why-agent-harness",
    number: 1,
    partId: "orientation",
    title: "为什么 2026 年要学 Agent Harness",
    summary:
      "模型能力越强，决定产品上限的反而越少是 Prompt 技巧，越多是模型外面的那层工程系统。",
    tags: ["Harness", "行业判断", "能力模型"],
    level: "入门",
    minutes: 8,
  },
  {
    slug: "capability-map",
    number: 2,
    partId: "orientation",
    title: "能力地图：Agent 全栈与 AI 应用架构师",
    summary:
      "把岗位要求拆成六层能力，并给出三条可执行的学习路线，让每一章都知道自己为什么存在。",
    tags: ["学习路线", "岗位", "能力模型"],
    level: "入门",
    minutes: 9,
  },
  {
    slug: "llm-first-principles",
    number: 3,
    partId: "foundations",
    title: "LLM 应用第一性原理",
    summary:
      "Token、上下文窗口、采样、延迟与成本：所有 Agent 架构决策，最后都会落回这几个约束。",
    tags: ["LLM", "上下文", "成本"],
    level: "入门",
    minutes: 12,
  },
  {
    slug: "tool-calling",
    number: 4,
    partId: "foundations",
    title: "Tool Calling：把模型输出变成可靠动作",
    summary:
      "工具不是函数那么简单。Schema、幂等、错误语义、权限与可观测性，决定模型能否安全地影响真实世界。",
    tags: ["Tool Calling", "JSON Schema", "幂等性"],
    level: "入门",
    minutes: 14,
  },
  {
    slug: "build-a-harness",
    number: 5,
    partId: "foundations",
    title: "从零手写 Agent Harness",
    summary:
      "不依赖任何 Agent 框架，用两百行 TypeScript 写出循环、工具注册、审批中断、上下文预算与日志。",
    tags: ["Agent Loop", "TypeScript", "手写"],
    level: "进阶",
    minutes: 18,
  },
  {
    slug: "context-engineering",
    number: 6,
    partId: "foundations",
    title: "Context Engineering：上下文的预算与治理",
    summary:
      "上下文不是越长越好。学会为消息、工具结果、记忆与中间状态做预算，并用压缩、卸载与缓存对抗上下文腐化。",
    tags: ["Context", "压缩", "Prompt Caching"],
    level: "进阶",
    minutes: 14,
  },
  {
    slug: "course-overview",
    number: 7,
    partId: "course",
    title: "课程全景：Harness 工程到底是什么",
    summary:
      "逐条拆解 DeepLearning.AI 课程前两讲：Agentic Loop、请求与响应、工具调用，以及为什么同一套循环能长出不同 Agent。",
    tags: ["DeepLearning.AI", "Harness", "课程"],
    level: "入门",
    minutes: 13,
  },
  {
    slug: "course-file-organizer",
    number: 8,
    partId: "course",
    title: "课程实战：Downloads 文件整理 Agent",
    summary:
      "完整复盘课程中的文件整理项目：安装 builder skill、写 Prompt、暴露工具、展示执行过程，以及三阶段实践任务。",
    tags: ["DeepLearning.AI", "OpenWorker", "实战"],
    level: "入门",
    minutes: 16,
  },
  {
    slug: "course-guardrails",
    number: 9,
    partId: "course",
    title: "课程精讲：Guardrails 的四道关口",
    summary:
      "在工具调用、工具结果、模型请求与最终输出四处设防，阻止密钥进入模型，并让敏感文件移动必须经过人工批准。",
    tags: ["DeepLearning.AI", "Guardrails", "安全"],
    level: "进阶",
    minutes: 15,
  },
  {
    slug: "course-memory",
    number: 10,
    partId: "course",
    title: "课程精讲：Agent Memory 与上下文压缩",
    summary:
      "从一次澄清问题到长期偏好：复盘课程的记忆列表、读写删工具、跨目录复用，以及 MEMORY.md、检索与压缩等延伸方向。",
    tags: ["DeepLearning.AI", "Memory", "压缩"],
    level: "进阶",
    minutes: 14,
  },
  {
    slug: "course-practice-lab",
    number: 11,
    partId: "course",
    title: "课程自测与两个扩展项目",
    summary:
      "用一套贯穿课程的检查清单确认你真的掌握，然后完成深度研究 Agent 与井字棋 Agent 两个扩展项目。",
    tags: ["DeepLearning.AI", "自测", "项目"],
    level: "进阶",
    minutes: 12,
  },
  {
    slug: "langchain-1x",
    number: 12,
    partId: "frameworks",
    title: "LangChain 1.x：模型、工具与 Middleware",
    summary:
      "用 create_agent 搭起最小可用 Agent，理解 middleware 如何接管模型调用、工具执行、上下文与人工审批。",
    tags: ["LangChain", "create_agent", "Middleware"],
    level: "进阶",
    minutes: 15,
  },
  {
    slug: "langgraph-1x",
    number: 13,
    partId: "frameworks",
    title: "LangGraph 1.x：状态、节点与控制流",
    summary:
      "State、Reducer、Node、Edge、Command：用图的方式表达可恢复的 Agent 控制流，并在确定性流程与模型自主之间取得平衡。",
    tags: ["LangGraph", "StateGraph", "控制流"],
    level: "进阶",
    minutes: 16,
  },
  {
    slug: "persistence-hitl",
    number: 14,
    partId: "frameworks",
    title: "持久化与 Human-in-the-Loop",
    summary:
      "Thread、Checkpointer、Store 与 interrupt：让长任务暂停、让人修改状态、在崩溃后从正确的位置继续。",
    tags: ["Checkpointer", "interrupt", "HITL"],
    level: "高级",
    minutes: 17,
  },
  {
    slug: "multi-agent-orchestration",
    number: 15,
    partId: "frameworks",
    title: "多 Agent 编排：Supervisor、Swarm 与反思",
    summary:
      "多 Agent 不是免费的并行。比较 Supervisor、Handoff/Swarm、Map-Reduce、反思与评估器模式，知道何时不该拆。",
    tags: ["Multi-Agent", "Supervisor", "编排"],
    level: "高级",
    minutes: 15,
  },
  {
    slug: "service-and-deploy",
    number: 16,
    partId: "frameworks",
    title: "服务化：流式、队列、部署与可观测性",
    summary:
      "从一次 agent.invoke 到一条产品链路：流式协议、后台任务、状态存储、超时取消、追踪与成本，全部要工程化。",
    tags: ["部署", "流式", "可观测性"],
    level: "高级",
    minutes: 16,
  },
  {
    slug: "harness-anatomy",
    number: 17,
    partId: "harness",
    title: "现代 Harness 解剖：五个平面",
    summary:
      "控制、上下文、工具、执行、治理与观测六个平面：一张图看清任何 Agent Harness 的组成与缺口。",
    tags: ["Harness", "架构", "五大平面"],
    level: "进阶",
    minutes: 13,
  },
  {
    slug: "deep-agents",
    number: 18,
    partId: "harness",
    title: "Deep Agents：规划、委派与文件系统",
    summary:
      "深入官方实现：todo 规划、subagent 委派、虚拟文件系统、summarization、skills、backend 与 memory，以及它们和 LangGraph 的关系。",
    tags: ["Deep Agents", "Subagent", "Skills"],
    level: "高级",
    minutes: 17,
  },
  {
    slug: "deep-agents-lab",
    number: 19,
    partId: "harness",
    title: "Deep Agents 实战：可委派的研究 Agent",
    summary:
      "从零配置一个研究 Agent：模型、工具、子 Agent、文件后端、记忆、审批与评测，形成可复用的项目骨架。",
    tags: ["Deep Agents", "实战", "研究 Agent"],
    level: "高级",
    minutes: 18,
  },
  {
    slug: "mcp",
    number: 20,
    partId: "harness",
    title: "MCP：工具生态的标准接口",
    summary:
      "理解 MCP 的 Client、Server、Tools、Resources、Prompts 与传输方式，掌握接入、鉴权、权限最小化和工具投毒防护。",
    tags: ["MCP", "协议", "工具生态"],
    level: "进阶",
    minutes: 15,
  },
  {
    slug: "harness-landscape",
    number: 21,
    partId: "harness",
    title: "横向对比：OpenAI、Claude、OpenWorker 与自研",
    summary:
      "把 OpenAI Agents SDK、Claude Agent SDK、OpenWorker Harness SDK、Deep Agents 与自研方案放在同一张坐标系里比较。",
    tags: ["Agent SDK", "OpenWorker", "技术选型"],
    level: "进阶",
    minutes: 13,
  },
  {
    slug: "sandbox-execution",
    number: 22,
    partId: "harness",
    title: "沙箱与本地执行：从 chroot 到 microVM",
    summary:
      "为什么权限校验还不够：对比进程隔离、容器、gVisor、microVM、E2B 与系统级沙箱，设计本地执行的信任边界。",
    tags: ["沙箱", "微虚机", "本地执行"],
    level: "高级",
    minutes: 15,
  },
  {
    slug: "memory-taxonomy",
    number: 23,
    partId: "memory",
    title: "Memory 分类学：Agent 应该记住什么",
    summary:
      "区分工作记忆、情景记忆、语义记忆、程序记忆与实体记忆，画出写入、检索、更新、遗忘的完整生命周期。",
    tags: ["Memory", "分类", "生命周期"],
    level: "进阶",
    minutes: 13,
  },
  {
    slug: "memory-frameworks",
    number: 24,
    partId: "memory",
    title: "Memory 框架实战：LangMem、Mem0、Letta 与 Zep",
    summary:
      "比较四类主流记忆方案的抽象、存储与取舍，并给出一套可运行的分层记忆实现，而不是只会背概念。",
    tags: ["LangMem", "Mem0", "Letta", "Zep"],
    level: "高级",
    minutes: 18,
  },
  {
    slug: "agentic-rag",
    number: 25,
    partId: "memory",
    title: "从 RAG 到 Agentic RAG",
    summary:
      "检索不是一次性的向量相似度。掌握查询改写、混合检索、重排、证据评估、引用与多跳检索，并尊重文档级权限。",
    tags: ["RAG", "检索", "引用"],
    level: "进阶",
    minutes: 15,
  },
  {
    slug: "memory-lifecycle",
    number: 26,
    partId: "memory",
    title: "记忆生命周期：写入、合并、遗忘与隐私",
    summary:
      "记忆系统的难点不在存，而在什么时候写、写哪一条、冲突时信谁、何时删。补齐 GDPR 视角与记忆评测。",
    tags: ["Memory", "隐私", "评测"],
    level: "高级",
    minutes: 13,
  },
  {
    slug: "threat-model",
    number: 27,
    partId: "security",
    title: "Agent 威胁模型：不可信输入的连锁反应",
    summary:
      "从直接与间接 Prompt Injection、工具投毒、数据外泄，到“致命三要素”，建立可落地的资产、入口、影响与控制措施清单。",
    tags: ["安全", "Prompt Injection", "威胁建模"],
    level: "高级",
    minutes: 14,
  },
  {
    slug: "permissions",
    number: 28,
    partId: "security",
    title: "权限边界：最小权限、策略与审批",
    summary:
      "把“能不能做”从 Prompt 里拿出来：身份、租户、资源范围、策略即代码、风险分级、审批分层与不可抵赖的审计。",
    tags: ["权限", "策略", "审批"],
    level: "高级",
    minutes: 16,
  },
  {
    slug: "tool-security",
    number: 29,
    partId: "security",
    title: "工具执行安全：路径、命令、网络与密钥",
    summary:
      "逐项击破路径穿越、命令注入、SSRF、凭证泄漏与工具返回注入，给出输入校验、输出编码、网络出口与密钥隔离模式。",
    tags: ["沙箱", "注入", "密钥"],
    level: "高级",
    minutes: 15,
  },
  {
    slug: "production-reliability",
    number: 30,
    partId: "security",
    title: "生产可靠性：评测、可观测性与成本",
    summary:
      "用离线评测、在线监控、轨迹采样与回归集管理 Agent 的质量，并给延迟、token、失败率与成本建立可运营的预算。",
    tags: ["评测", "可观测性", "成本"],
    level: "高级",
    minutes: 17,
  },
  {
    slug: "reference-architecture",
    number: 31,
    partId: "architecture",
    title: "参考架构：从单体 Agent 到 Agent 平台",
    summary:
      "从 Studio 到生产平台，给出四种演进阶段、请求链路、存储选型与团队协作方式，明确每一阶段该引入什么复杂度。",
    tags: ["架构", "平台", "演进"],
    level: "高级",
    minutes: 16,
  },
  {
    slug: "system-design-cases",
    number: 32,
    partId: "architecture",
    title: "系统设计真题：四个高频场景",
    summary:
      "客服 Agent、编码 Agent、深度研究 Agent、企业知识库：用同一套九步框架拆解需求、约束、架构与失败处理。",
    tags: ["系统设计", "面试", "案例"],
    level: "高级",
    minutes: 22,
  },
  {
    slug: "interview-playbook",
    number: 33,
    partId: "architecture",
    title: "自我测试与答题框架",
    summary:
      "基础、框架、架构、安全、行为五类问题的共同结构，以及如何把你的项目讲成有数据、有取舍、有反思的工程故事。",
    tags: ["面试", "自测", "表达"],
    level: "进阶",
    minutes: 15,
  },
  {
    slug: "portfolio-30-days",
    number: 34,
    partId: "architecture",
    title: "作品集与 30 天冲刺计划",
    summary:
      "用三个递进项目撑起简历：一个手写 Harness、一个生产级 Agent 服务、一个带权限边界的多 Agent 系统。附 30 天日程。",
    tags: ["作品集", "冲刺", "项目"],
    level: "入门",
    minutes: 12,
  },
  {
    slug: "agent-platform-backend",
    number: 35,
    partId: "product",
    title: "Agent 平台后端：FastAPI、任务队列与插件装配",
    summary:
      "从控制面、数据面与执行面拆解 Agent 平台：FastAPI 异步边界、Outbox 与 Celery/Redis 任务语义、PostgreSQL 多租户隔离，以及技能、工具与 MCP 的插件化装配。",
    tags: ["FastAPI", "PostgreSQL", "多租户", "插件"],
    level: "高级",
    minutes: 18,
  },
  {
    slug: "streaming-protocol",
    number: 36,
    partId: "product",
    title: "流式协议：SSE、WebSocket 与 AG-UI 事件",
    summary:
      "区分模型 token 流、运行事件流与执行状态，设计有序事件信封、AG-UI 映射、断线续传、审批事件与背压，并讲清事件重放和检查点恢复的边界。",
    tags: ["SSE", "WebSocket", "AG-UI", "断线续传"],
    level: "高级",
    minutes: 16,
  },
  {
    slug: "agent-console-frontend",
    number: 37,
    partId: "product",
    title: "Agent 控制台：React、TypeScript 与流式交互",
    summary:
      "用事件驱动的状态管理构建调试与管理界面：Token 级流式渲染、增量 Markdown、长列表虚拟化、断线重连、审批确认卡与类型安全的协议消费。",
    tags: ["React", "TypeScript", "流式渲染", "虚拟列表"],
    level: "高级",
    minutes: 17,
  },
  {
    slug: "observability-stack",
    number: 38,
    partId: "product",
    title: "可观测性落地：Langfuse、Prometheus 与成本账本",
    summary:
      "把 Trace、Metrics 与成本落到工具链：Langfuse 记录模型与工具轨迹，Prometheus 定义并聚合服务指标，建立可核对的 token 账本、告警与单位成功任务成本。",
    tags: ["Langfuse", "Prometheus", "指标", "成本"],
    level: "高级",
    minutes: 15,
  },
  {
    slug: "electron-desktop-architecture",
    number: 39,
    partId: "product",
    title: "Electron 桌面端：多进程、多窗口与本地能力",
    summary:
      "设计安全的 Electron 进程模型、最小化 IPC 与 BFF、多窗口与事件路由，并接入本地文件、系统通知、全局快捷键、本地 MCP 与后台任务恢复。",
    tags: ["Electron", "多进程", "BFF", "本地 MCP"],
    level: "高级",
    minutes: 17,
  },
  {
    slug: "desktop-data-and-release",
    number: 40,
    partId: "product",
    title: "桌面数据与发布：离线同步、签名与自动更新",
    summary:
      "补齐桌面端的交付工程：SQLite 与 IndexedDB 分层、加密存储、outbox 与增量同步、electron-builder 打包、代码签名与公证、灰度更新和崩溃监控。",
    tags: ["SQLite", "IndexedDB", "electron-builder", "自动更新"],
    level: "高级",
    minutes: 18,
  },
];

export const chapterBySlug = new Map(chapters.map((chapter) => [chapter.slug, chapter]));
export const partById = new Map(parts.map((part) => [part.id, part]));

export function getChaptersByPart(partId: string): Chapter[] {
  return chapters.filter((chapter) => chapter.partId === partId);
}

export function getChapterWithPart(slug: string): ChapterWithPart | undefined {
  const chapter = chapterBySlug.get(slug);
  if (!chapter) return undefined;
  const part = partById.get(chapter.partId);
  if (!part) return undefined;
  return { ...chapter, part };
}

export function getAdjacentChapters(slug: string): {
  previous: Chapter | null;
  next: Chapter | null;
} {
  const index = chapters.findIndex((chapter) => chapter.slug === slug);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index > 0 ? chapters[index - 1] : null,
    next: index < chapters.length - 1 ? chapters[index + 1] : null,
  };
}

export function formatChapterNumber(number: number): string {
  return String(number).padStart(2, "0");
}

export function chapterPath(slug: string): string {
  return `/chapters/${slug}`;
}

export const BOOK_STATS = {
  parts: parts.length,
  chapters: chapters.length,
  minutes: chapters.reduce((total, chapter) => total + chapter.minutes, 0),
};
