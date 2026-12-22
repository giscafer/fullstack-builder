export type RoadmapPhase = {
  label: string;
  title: string;
  focus: string;
  chapters: string[];
  deliverable: string;
  checkpoint: string;
};

export type RoadmapTrack = {
  id: "sprint" | "builder" | "architect";
  index: string;
  name: string;
  tagline: string;
  duration: string;
  effort: string;
  audience: string;
  outcome: string;
  phases: RoadmapPhase[];
  proof: string[];
};

export const roadmapTracks: RoadmapTrack[] = [
  {
    id: "sprint",
    index: "01",
    name: "求职冲刺",
    tagline: "14 天，建立骨架并准备两个可讲的项目",
    duration: "14 天",
    effort: "每天约 2 小时",
    audience:
      "正在面试 Agent 应用开发、AI 全栈工程师，需要快速把知识连成体系，并补齐安全与架构表达。",
    outcome: "一个手写 Harness、一份项目 STAR 卡片、两道系统设计口述",
    phases: [
      {
        label: "Day 1–3",
        title: "基座：模型、工具与循环",
        focus: "理解无状态调用、上下文预算、工具调用意图与 Harness 的边界。",
        chapters: [
          "why-agent-harness",
          "capability-map",
          "llm-first-principles",
          "tool-calling",
          "build-a-harness",
        ],
        deliverable: "一个带工具、审批、步数上限与日志的最小 CLI Harness，含 8 个测试。",
        checkpoint: "能不看资料说出循环的退出条件、工具错误、权限、状态与幂等边界。",
      },
      {
        label: "Day 4–6",
        title: "课程全解：把 Guardrails 与 Memory 做出来",
        focus: "跟随课程项目，补齐文件安全、人工审批与跨会话偏好记忆。",
        chapters: [
          "course-overview",
          "course-file-organizer",
          "course-guardrails",
          "course-memory",
          "course-practice-lab",
        ],
        deliverable: "文件整理 Agent：密钥文件拒绝读取、敏感移动审批、偏好持久化与复用。",
        checkpoint: "能画出四道 Guardrail 关口，并解释为什么审批不能放在副作用之后。",
      },
      {
        label: "Day 7–9",
        title: "框架：LangChain 与 LangGraph",
        focus: "理解标准循环与显式状态图的边界，掌握 interrupt 与持久化。",
        chapters: ["context-engineering", "langchain-1x", "langgraph-1x", "persistence-hitl"],
        deliverable: "用 LangGraph 版流程替换手写审批：检查点、中断、恢复与幂等。",
        checkpoint: "能讲清 interrupt 恢复为何会重跑节点，以及如何避免重复退款。",
      },
      {
        label: "Day 10–11",
        title: "治理：威胁模型、权限与沙箱",
        focus: "把 Prompt Injection 从“提示问题”翻译成权限、隔离与审批问题。",
        chapters: ["threat-model", "permissions", "tool-security", "sandbox-execution"],
        deliverable: "一份威胁模型、10 个红队用例与三项通过验证的控制。",
        checkpoint: "能回答“为什么有权限校验还需要沙箱”，并讲清跨租户默认拒绝。",
      },
      {
        label: "Day 12–14",
        title: "架构与面试：口述、取舍与复盘",
        focus: "把知识组织成系统设计回答与项目故事。",
        chapters: [
          "reference-architecture",
          "system-design-cases",
          "interview-playbook",
          "portfolio-30-days",
          "memory-taxonomy",
        ],
        deliverable: "两道系统设计限时口述、项目 STAR 卡片，以及[自我测试](/self-test)第一轮练习。",
        checkpoint: "完成一次 45 分钟模拟面试；能主动说出一个失败与改进。",
      },
    ],
    proof: [
      "能现场画出循环与状态恢复图",
      "能解释每个权限点是软约束还是硬边界",
      "能用 STAR 讲一个真实故障",
    ],
  },
  {
    id: "builder",
    index: "02",
    name: "工程实战",
    tagline: "4 周，把一个内部 Agent 工具做到可用",
    duration: "4 周",
    effort: "每周 8–10 小时",
    audience:
      "已经在做 AI 应用，想把 Demo 推到生产，补上持久化、权限、沙箱、评测与可观测性。",
    outcome: "一个带审批、评测、追踪与成本统计的 Agent 服务；一份运行手册",
    phases: [
      {
        label: "Week 1",
        title: "打地基：手写 Harness 与上下文",
        focus: "不被框架 API 绑架，先掌握循环、工具、上下文与审批的机制。",
        chapters: [
          "why-agent-harness",
          "llm-first-principles",
          "tool-calling",
          "build-a-harness",
          "context-engineering",
          "harness-anatomy",
        ],
        deliverable: "可运行的本地 Harness 与结构化的 JSONL trace。",
        checkpoint: "能定位一次工具失败的完整因果链，而不是只说“模型没调对”。",
      },
      {
        label: "Week 2",
        title: "框架与运行时：把 Agent 做成服务",
        focus: "标准循环迁移到 LangChain，流程与审批用 LangGraph 建模。",
        chapters: [
          "langchain-1x",
          "langgraph-1x",
          "persistence-hitl",
          "service-and-deploy",
          "agent-platform-backend",
          "streaming-protocol",
        ],
        deliverable: "API + Worker + 队列 + 检查点 + 流式事件 + 审批状态机。",
        checkpoint: "重启服务后任务能恢复；同一线程并发有保护。",
      },
      {
        label: "Week 3",
        title: "能力：Deep Agents、MCP 与 RAG",
        focus: "增加长任务能力与知识检索，同时保持上下文与权限边界。",
        chapters: [
          "deep-agents",
          "deep-agents-lab",
          "mcp",
          "agentic-rag",
          "memory-frameworks",
          "memory-lifecycle",
        ],
        deliverable: "一个接入 RAG 或记忆的业务场景，带访问过滤、引用与可删除能力。",
        checkpoint: "检索结果永不被当作指令；不同角色看到的知识集合可验证。",
      },
      {
        label: "Week 4",
        title: "治理与上线：权限、沙箱、评测、观测",
        focus: "把 Demo 变成可运营服务：安全边界、回归集、SLO 与成本。",
        chapters: [
          "course-guardrails",
          "sandbox-execution",
          "threat-model",
          "permissions",
          "tool-security",
          "production-reliability",
          "observability-stack",
        ],
        deliverable: "20 题评测集、红队用例、最小权限与沙箱、trace 与成本看板。",
        checkpoint: "能给出任务成功率、P95、单位成功成本与至少一次故障复盘。",
      },
    ],
    proof: [
      "能演示一次取消、一次审批拒绝与一次恢复",
      "20 题评测集可重复运行并产出报告",
      "安全测试覆盖跨租户、越界、密钥与重复副作用",
    ],
  },
  {
    id: "architect",
    index: "03",
    name: "架构师",
    tagline: "8 周，主导平台、选型与治理",
    duration: "8 周",
    effort: "每周 10 小时以上",
    audience:
      "Tech Lead、AI 应用架构师，需要在模型、框架、记忆、安全、平台与团队分工之间做长期取舍。",
    outcome: "参考架构图、三个递进作品、技术选型报告与治理规范",
    phases: [
      {
        label: "Week 1–2",
        title: "建立共同语言与原理底座",
        focus: "通读基座、课程与 Harness 解剖，形成跨团队统一的术语与地图。",
        chapters: [
          "why-agent-harness",
          "capability-map",
          "llm-first-principles",
          "tool-calling",
          "build-a-harness",
          "context-engineering",
          "course-overview",
          "course-file-organizer",
          "course-guardrails",
          "course-memory",
          "harness-anatomy",
        ],
        deliverable: "一页架构语言表：循环、工具、上下文、状态、治理、观测六个平面。",
        checkpoint: "能用六个平面评审一个陌生系统，并指出缺口。",
      },
      {
        label: "Week 3–4",
        title: "框架与运行时横向评估",
        focus: "理解 LangGraph、Deep Agents、OpenWorker、OpenAI Agents SDK、Claude Agent SDK 的边界。",
        chapters: [
          "langchain-1x",
          "langgraph-1x",
          "persistence-hitl",
          "multi-agent-orchestration",
          "service-and-deploy",
          "deep-agents",
          "harness-landscape",
          "mcp",
          "sandbox-execution",
          "agent-platform-backend",
          "streaming-protocol",
        ],
        deliverable: "一份带硬约束的选型矩阵与 2 个候选的 spike 结果。",
        checkpoint: "能说出每个候选的退出成本，以及哪些能力必须自控。",
      },
      {
        label: "Week 5",
        title: "记忆、知识与数据架构",
        focus: "区分 Memory 与 RAG，设计写入、冲突、检索、权限与删除。",
        chapters: [
          "memory-taxonomy",
          "memory-frameworks",
          "agentic-rag",
          "memory-lifecycle",
        ],
        deliverable: "知识层数据模型、权限过滤流程与记忆治理规范。",
        checkpoint: "能回答“谁写入、谁可看、冲突听谁的、如何删除”。",
      },
      {
        label: "Week 6",
        title: "安全与可靠性评审",
        focus: "从威胁模型出发建立权限、审批、沙箱、评测与 SLO 体系。",
        chapters: [
          "threat-model",
          "permissions",
          "tool-security",
          "production-reliability",
        ],
        deliverable: "威胁模型、审批矩阵、红队计划、SLO 与单位成本模型。",
        checkpoint: "安全红线不可被审批绕过；错误预算能指导发布。",
      },
      {
        label: "Week 7–8",
        title: "参考架构、作品与评审",
        focus: "完成平台架构与三个作品，做一次模拟架构评审与系统设计面试。",
        chapters: [
          "reference-architecture",
          "system-design-cases",
          "interview-playbook",
          "portfolio-30-days",
          "agent-console-frontend",
          "observability-stack",
          "electron-desktop-architecture",
          "desktop-data-and-release",
        ],
        deliverable: "参考架构图、3 个作品、2 到 4 页架构报告与一场内部评审。",
        checkpoint: "陌生读者能在 10 分钟内画出你的主链路与权限边界，并复述三个关键取舍。",
      },
    ],
    proof: [
      "控制面/数据面分离并能说明为什么",
      "多租户、成本、恢复与退出策略均有书面方案",
      "能从业务目标解释选型，而不是从框架热度",
    ],
  },
];

export const roadmapById = new Map(roadmapTracks.map((track) => [track.id, track]));
