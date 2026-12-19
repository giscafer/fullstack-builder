export type InterviewCategoryId =
  | "basics"
  | "frameworks"
  | "architecture"
  | "security"
  | "behavior";

export type InterviewCategory = {
  id: InterviewCategoryId;
  label: string;
  description: string;
};

export type InterviewQuestion = {
  id: string;
  category: InterviewCategoryId;
  question: string;
  answer: string;
  tags: string[];
  hot?: boolean;
};

export const INTERVIEW_CATEGORIES: InterviewCategory[] = [
  {
    id: "basics",
    label: "基础原理",
    description: "模型、上下文、工具调用、RAG 与记忆的第一性原理。",
  },
  {
    id: "frameworks",
    label: "框架与运行时",
    description: "LangChain、LangGraph、Deep Agents、MCP 与持久化运行。",
  },
  {
    id: "architecture",
    label: "架构与工程",
    description: "系统设计、服务化、多租户、成本、可靠性与评测。",
  },
  {
    id: "security",
    label: "安全与治理",
    description: "注入、权限、审批、沙箱、数据边界与隐私。",
  },
  {
    id: "behavior",
    label: "行为与项目",
    description: "项目复盘、故障处理、协作与岗位动机。",
  },
];

export const interviewQuestions: InterviewQuestion[] = [
  // 01-12 基础
  {
    id: "q01",
    category: "basics",
    question: "Token、上下文窗口和模型调用成本是什么关系？",
    answer:
      "Token 是模型处理文本的基本单位。每次调用要把输入（系统提示、工具定义、历史、工具结果）和输出一起装进上下文窗口。输入输出 token 都计入成本，输入越长通常延迟与费用越高，窗口是硬上限。工程上要按 token 做预算并为输出预留空间。",
    tags: ["Token", "Context", "成本"],
    hot: true,
  },
  {
    id: "q02",
    category: "basics",
    question: "模型本身有记忆吗？多轮对话为什么能记住上下文？",
    answer:
      "推理时模型参数不更新，每次调用都是无状态的。多轮对话是应用每一轮把历史消息重新放进请求，模型在这份上下文里看到之前内容。所谓长期记忆需要外部存储、选择与检索，再按需注入上下文。",
    tags: ["无状态", "Memory"],
    hot: true,
  },
  {
    id: "q03",
    category: "basics",
    question: "把 temperature 设为 0，Agent 就一定可复现吗？",
    answer:
      "不一定。采样只是随机性的一个来源，服务端批处理、硬件、模型版本、上下文顺序与工具返回都可能改变结果。更可靠的是确定性校验、评测集、重试与幂等，而不是假设输出稳定。",
    tags: ["采样", "确定性"],
  },
  {
    id: "q04",
    category: "basics",
    question: "Tool Calling 的真实执行链路是怎样的？",
    answer:
      "Harness 把工具 Schema 发给模型；模型生成包含工具名和参数的结构化调用意图；Harness 校验参数与权限，执行工具，把真实结果作为 tool message 回填；模型看到结果后决定下一步。模型不直接执行工具。",
    tags: ["Tool Calling"],
    hot: true,
  },
  {
    id: "q05",
    category: "basics",
    question: "设计一个可靠的 Agent 工具，最重要的原则有哪些？",
    answer:
      "工具要窄、意图清晰、参数有严格 Schema 与范围校验；身份与租户由可信上下文注入，不让模型填写；有副作用的工具要有幂等键与状态检查；错误要结构化、可行动且不泄漏敏感信息；返回结果要裁剪；执行要有超时与权限边界。",
    tags: ["工具设计", "幂等"],
    hot: true,
  },
  {
    id: "q06",
    category: "basics",
    question: "为什么 Agent 工具特别需要幂等？",
    answer:
      "Agent 会重试：工具超时、模型重新规划、检查点恢复、队列重复投递、用户刷新都可能再次调用。没有幂等，就会重复退款、重复发邮件。幂等键绑定业务意图与关键参数，重复调用返回同一结果或明确状态。",
    tags: ["幂等", "恢复"],
  },
  {
    id: "q07",
    category: "basics",
    question: "RAG 和 Memory 有什么区别？",
    answer:
      "RAG 面向外部知识库或文档，重点是切分、检索、重排、引用与权限，内容相对静态。Memory 主要来自交互中形成的偏好、事实与经历，重点是写入判断、合并冲突、来源、遗忘与隐私。两者可以共用向量库，但生命周期不同。",
    tags: ["RAG", "Memory"],
    hot: true,
  },
  {
    id: "q08",
    category: "basics",
    question: "什么是 Context Engineering？它和写 Prompt 有什么区别？",
    answer:
      "Prompt Engineering 优化一次模型调用的指令；Context Engineering 管理系统在每一步让模型看到什么：系统规则、历史、工具定义、检索结果、记忆、技能与状态，并做预算、压缩、卸载、缓存与隔离。它关注的是整个循环中的上下文供给。",
    tags: ["Context"],
  },
  {
    id: "q09",
    category: "basics",
    question: "上下文压缩和长期记忆是一回事吗？",
    answer:
      "不是。压缩是在一次长任务内总结较早消息，腾出窗口、避免超限；长期记忆是跨会话保存偏好与事实，下一次任务再召回。压缩负责当前别忘，记忆负责下次还记得，两者需要配合。",
    tags: ["压缩", "Memory"],
  },
  {
    id: "q10",
    category: "basics",
    question: "MCP 的三个核心原语是什么？角色怎么划分？",
    answer:
      "核心原语是 Tools、Resources、Prompts：工具通常由模型决定调用，资源通常由应用或用户读取，提示模板通常由用户选择。Host 承载应用与模型，Client 连接 Server，Server 暴露能力。MCP 标准化发现与调用，但不替代 Harness 的权限与审批。",
    tags: ["MCP"],
    hot: true,
  },
  {
    id: "q11",
    category: "basics",
    question: "如何保证 Agent 输出可靠的 JSON？",
    answer:
      "优先使用模型提供的结构化输出或 JSON Schema 能力；在 Harness 里对输出做 Schema 校验；失败时让模型看到具体错误并有限次修复；关键字段再做业务校验。不要只依赖提示词“请返回 JSON”。",
    tags: ["Structured Output"],
  },
  {
    id: "q12",
    category: "basics",
    question: "Agent 太慢或太贵，你会从哪些方向优化？",
    answer:
      "先看 trace 找瓶颈：减少不必要的模型与工具调用、设置步数与 token 预算、裁剪上下文与工具结果、做摘要与卸载、把子任务放独立子 Agent、稳定前缀做 Prompt Caching、分层使用小模型和大模型、并行独立只读任务、缓存可复用检索与工具结果。优化必须同时看任务成功率。",
    tags: ["延迟", "成本"],
    hot: true,
  },

  // 13-26 框架
  {
    id: "q13",
    category: "frameworks",
    question: "LangChain、LangGraph、Deep Agents 三者是什么关系？怎么选？",
    answer:
      "LangChain 是模型、工具与 Agent 抽象，create_agent 提供标准循环与 Middleware；LangGraph 是更低层的状态图运行时，负责持久化、流式、interrupt 与恢复；Deep Agents 是建在二者之上的开箱即用 harness，提供规划、子 Agent、文件系统、上下文管理与记忆。标准循环用 create_agent，精确控制流程图用 LangGraph，长任务与委派用 Deep Agents。",
    tags: ["LangChain", "LangGraph", "Deep Agents"],
    hot: true,
  },
  {
    id: "q14",
    category: "frameworks",
    question: "LangChain 的 Middleware 是什么？适合放什么逻辑？",
    answer:
      "Middleware 是挂在 Agent 循环钩子上的横切逻辑，可在模型调用前后、工具调用前后修改状态或包装执行，例如审批、摘要、重试、限流、PII 检测、工具搜索。它不改变循环拓扑，适合标准循环的增强；需要改变控制流时下探到 LangGraph 节点。",
    tags: ["Middleware"],
  },
  {
    id: "q15",
    category: "frameworks",
    question: "LangGraph 的 State、Node、Edge、Reducer 分别是什么？",
    answer:
      "State 是图共享的带类型状态；Node 是读取状态并返回更新的函数或 Agent；Edge 定义流向，条件边根据状态路由；Reducer 定义同一字段被多次或并行更新时如何合并。messages 等列表字段常用 add_messages，并行写入字段必须显式设计 reducer。",
    tags: ["LangGraph", "StateGraph"],
    hot: true,
  },
  {
    id: "q16",
    category: "frameworks",
    question: "LangGraph 的 Command 和条件边有什么区别？",
    answer:
      "条件边把路由判断放在独立函数里，节点只更新状态；Command 让节点在更新状态的同时指定 goto，适合 handoff 或让决策与更新保持一致。代价是路由分散在节点中，可读性需要约束。两者可以混用，但要避免同一处决策出现两套路径。",
    tags: ["Command"],
  },
  {
    id: "q17",
    category: "frameworks",
    question: "LangGraph 的 Send 适合什么场景？有什么风险？",
    answer:
      "Send 在运行时向多个节点分发不同输入，适合 Map-Reduce 式并行研究、批量分析。风险包括并发与成本放大、结果合并顺序不确定、部分失败处理与状态设计复杂。需要 reducer、并发上限、预算、结果 ID 对齐和失败策略。",
    tags: ["Send", "并行"],
  },
  {
    id: "q18",
    category: "frameworks",
    question: "LangGraph 的 interrupt 是怎么工作的？",
    answer:
      "节点调用 interrupt() 时抛出可恢复中断，检查点保存当前状态，图暂停等待外部输入。恢复时用 Command(resume=...) 继续，节点会重新执行，interrupt() 返回 resume 值。因此 interrupt 之前的代码应无副作用，或副作用使用幂等保护。",
    tags: ["interrupt", "HITL"],
    hot: true,
  },
  {
    id: "q19",
    category: "frameworks",
    question: "Checkpointer 和 Store 的区别是什么？",
    answer:
      "Checkpointer 保存线程状态与检查点，用于恢复、时间旅行和中断续跑，以 thread_id 为范围。Store 保存跨线程的长期数据，例如用户偏好、共享工件与记忆，按命名空间隔离。线程内的状态用 Checkpointer，跨线程的长期数据用 Store。",
    tags: ["Checkpointer", "Store"],
  },
  {
    id: "q20",
    category: "frameworks",
    question: "为什么恢复执行可能重复外部副作用？如何避免？",
    answer:
      "检查点只保存图状态，不回滚数据库、支付或邮件等外部世界。节点在失败重试或中断恢复时可能重新运行。避免方法：有副作用的工具使用业务幂等键与状态检查，确认是否已执行；把副作用放到审批后；对未知结果先核对再重试；不要假设 exactly-once。",
    tags: ["恢复", "幂等", "副作用"],
    hot: true,
  },
  {
    id: "q21",
    category: "frameworks",
    question: "Human-in-the-loop 的审批应该包含哪些语义？",
    answer:
      "审批要绑定具体工具、参数、资源、发起人和过期时间，通常用参数哈希防止被替换；支持批准、编辑、拒绝；来自真实用户，不能让模型代为批准；一次性、可撤销、超时处理；执行前重新校验；重复提交幂等；并记录审计。",
    tags: ["HITL", "审批"],
    hot: true,
  },
  {
    id: "q22",
    category: "frameworks",
    question: "多 Agent 有哪些常见编排模式？",
    answer:
      "常见有 Supervisor（主管路由与汇总）、Handoff/Swarm（控制权交给另一个专家）、Pipeline（阶段流水线）、Map-Reduce（并行子任务与聚合）、Reflection/Evaluator（生成者与评审者迭代）。选择的依据是上下文隔离、并行、职责专精還是独立审查。",
    tags: ["多 Agent", "编排"],
  },
  {
    id: "q23",
    category: "frameworks",
    question: "什么时候不该用多 Agent？",
    answer:
      "任务短、工具少、上下文不大、没有独立审查需求时，多 Agent 只会增加延迟、成本、调试难度和错误级联。如果不能用一句话说清每个 Agent 的职责、独立验收标准和交接 schema，就先用单 Agent 加好工具、上下文与评测。",
    tags: ["多 Agent"],
    hot: true,
  },
  {
    id: "q24",
    category: "frameworks",
    question: "Deep Agents 提供了哪些核心能力？它和 LangGraph 如何组合？",
    answer:
      "Deep Agents 在 LangChain create_agent 与 LangGraph 之上提供虚拟文件系统、规划（通过 TodoListMiddleware 显式启用）、子 Agent 委派、上下文摘要与卸载、skills、AGENTS.md 记忆、权限与 interrupt_on 审批。需要自定义控制流时，把 LangGraph 子图或编译后的 Agent 接入子 Agent 或中间件。",
    tags: ["Deep Agents"],
    hot: true,
  },
  {
    id: "q25",
    category: "frameworks",
    question: "Deep Agents 的声明式文件权限有哪些边界？",
    answer:
      "权限规则只作用于内置文件工具，如读取、写入、编辑、删除；按声明顺序 first-match-wins，未匹配默认允许。它不会自动覆盖自定义工具、MCP 工具或沙箱命令。需要额外管控时要用后端策略钩子、工具包装、最小权限凭证与沙箱。",
    tags: ["Deep Agents", "权限"],
  },
  {
    id: "q26",
    category: "frameworks",
    question: "MCP 相比普通函数工具，优势和风险分别是什么？",
    answer:
      "优势是统一协议，工具可跨 Host 与框架复用，能力发现与远程接入标准化。风险是工具供应链更长，存在工具投毒、描述注入、过度授权、数据外泄与版本漂移。需要来源审核、版本锁定、最小权限凭证、沙箱或隔离、审批与审计。",
    tags: ["MCP", "工具生态"],
  },

  // 27-40 架构
  {
    id: "q27",
    category: "architecture",
    question: "一个生产级 Agent 服务通常包含哪些组件？",
    answer:
      "API 网关与身份、Run 编排与队列、Agent Worker、模型网关、工具网关、审批服务、沙箱池、状态存储（Postgres、对象存储、向量库）、事件流与可观测性、评测与成本统计。小型团队可以先合并部署，但要预留这些职责边界。",
    tags: ["架构"],
    hot: true,
  },
  {
    id: "q28",
    category: "architecture",
    question: "为什么 Agent 服务通常要异步化，而不是一个 HTTP 请求等到底？",
    answer:
      "Agent 执行时间不可预测，可能等待人工审批、需要跨重启恢复、用户会关闭页面或取消。同步请求容易撞网关超时，无法可靠承载流式进展与中断恢复。异步 run 模型把提交与观察解耦，便于队列削峰、重试、限流、审计与取消。",
    tags: ["异步", "Run"],
    hot: true,
  },
  {
    id: "q29",
    category: "architecture",
    question: "Agent 的流式事件应该设计哪些类型？",
    answer:
      "至少包括 run 开始、模型文本增量、工具开始与结束、状态更新、审批请求、错误与 run 完成。事件要有序号或游标支持断线重连，要按权限脱敏，避免把内部推理或敏感文件直接推送。UI 还应展示任务与审批，而不仅是 token。",
    tags: ["流式", "SSE"],
  },
  {
    id: "q30",
    category: "architecture",
    question: "设计多租户 Agent 平台，隔离要覆盖哪些面？",
    answer:
      "每个数据表、查询、向量索引与检索、缓存键、队列消息、对象存储路径、trace 日志、限流配额都要带租户维度。凭证按租户隔离，审批人必须在租户内有权，沙箱不跨租户复用可写状态。再做自动化测试验证跨租户访问为零。",
    tags: ["多租户"],
    hot: true,
  },
  {
    id: "q31",
    category: "architecture",
    question: "长任务中断后如何设计恢复流程？",
    answer:
      "持久化 run 与检查点，记录已完成步骤与待审批动作。重启后扫描未完成 run，根据检查点继续；对已开始但结果未知的副作用的工具先查询业务状态或对账，再决定重试；重新校验权限、参数与审批时效；保证并发同一线程与任务的锁；所有恢复动作可审计。",
    tags: ["恢复", "长任务"],
  },
  {
    id: "q32",
    category: "architecture",
    question: "什么是控制面与数据面？为什么企业级 Agent 平台要分开？",
    answer:
      "数据面处理用户请求、运行 Agent、调用模型与工具、读写数据；控制面管理身份、策略、模型路由、工具注册、评测、配额与密钥。两者变更频率、扩缩容与安全要求不同，分开可以统一治理与发布策略，同时让数据面按负载独立扩展。",
    tags: ["平台架构"],
  },
  {
    id: "q33",
    category: "architecture",
    question: "如何设计一个可靠的审批状态机？",
    answer:
      "至少包含 pending、approved、rejected、expired、cancelled 状态，以及执行中的 executed、failed 与对账状态。审批绑定动作与参数哈希，有过期时间；批准不直接执行工具，而由 Worker 校验后执行；重复提交幂等；超时自动取消；拒绝后任务可继续或结束；所有转换记录审计。",
    tags: ["审批", "状态机"],
  },
  {
    id: "q34",
    category: "architecture",
    question: "如何为 Agent 建立成本模型？",
    answer:
      "按 run 统计模型输入输出 token、缓存读写、工具调用费、沙箱时长与人工成本，按租户、场景、模型和 Agent 版本归集。核心指标是单位成功任务成本，并与成功率、延迟和人工介入率一起看。设置每 run、每用户、每租户预算与告警，容量规划时同时考虑峰值并发与模型配额。",
    tags: ["成本"],
  },
  {
    id: "q35",
    category: "architecture",
    question: "什么情况下应该把单 Agent 拆成多 Agent？",
    answer:
      "当单 Agent 遇到结构性限制时：上下文被大量中间资料污染、工具太多导致选择困难、任务可并行、需要独立评审者，或不同子任务需要不同的模型、权限与指令。拆分前要明确职责、交接 schema、共享状态与最大轮次；没有这些就先优化单 Agent。",
    tags: ["多 Agent", "取舍"],
  },
  {
    id: "q36",
    category: "architecture",
    question: "工具网关的作用是什么？",
    answer:
      "把工具调用从 Worker 内的直接函数调用变成受控服务：集中做身份与策略校验、审批票据验证、参数校验、租户与资源归属检查、DLP、请求转发、超时与重试、审计与限流。它让权限与审计不依赖每个 Worker 实现，也方便接入 MCP 与内部 API。",
    tags: ["Tool Gateway"],
  },
  {
    id: "q37",
    category: "architecture",
    question: "模型网关应该负责什么？",
    answer:
      "统一提供方接口与凭证管理，做模型路由、超时、重试、限流、配额、缓存、成本核算与内容策略，并记录每次调用的元数据。它让 Worker 不直接持有长期密钥，方便切换模型和降级，同时不把业务授权混进模型网关。",
    tags: ["Model Gateway"],
  },
  {
    id: "q38",
    category: "architecture",
    question: "长期记忆的数据模型应该包含哪些关键字段？",
    answer:
      "租户与用户、类型、内容、来源（线程、消息、时间）、置信度、状态、有效时间区间、创建与更新时间、嵌入向量或引用。所有检索必须先按租户用户和状态过滤，再按相关性与时间排序；用户删除要覆盖索引、缓存与备份策略。",
    tags: ["Memory", "数据模型"],
  },
  {
    id: "q39",
    category: "architecture",
    question: "本地执行的桌面 Agent 和云端 Agent 在架构上有什么不同？",
    answer:
      "云端的边界在网络、容器与凭证；本地 Agent 需要守护进程或桌面应用通过认证 IPC 调用本机能力，面对用户级文件、密钥、浏览器会话与内网访问。必须有工作区白名单、每任务沙箱、受控网络出口、密钥隔离、审批与审计，并限制本地服务的监听面与更新机制。",
    tags: ["本地执行", "沙箱"],
  },
  {
    id: "q40",
    category: "architecture",
    question: "一个 Agent 平台应该怎样分阶段演进？",
    answer:
      "P1：单体应用加 Worker，先跑通循环、审批、trace 与基础评测；P2：API/Worker 分离、队列、持久化检查点、取消、幂等与预算；P3：模型/工具网关、注册中心、沙箱池、租户配额、版本与成本；P4：控制面数据面分离、多区域、合规、策略即代码与灾备。不要跳过业务验证直接建平台。",
    tags: ["演进", "平台"],
  },

  // 41-52 安全
  {
    id: "q41",
    category: "security",
    question: "为什么 Prompt Injection 不能只靠系统提示或分类器解决？",
    answer:
      "模型无法可靠区分指令与数据。系统提示是输入的一部分，分类器是概率性的，可能被绕过或误报。真正的边界在模型之外：最小权限、工具参数校验、审批、沙箱、网络出口、数据隔离、输出处理与审计。",
    tags: ["Prompt Injection"],
    hot: true,
  },
  {
    id: "q42",
    category: "security",
    question: "直接注入与间接注入有什么区别？",
    answer:
      "直接注入来自用户输入，攻击者诱导模型违背系统规则。间接注入来自模型读取的外部内容，如网页、邮件、文档、工具返回，常在用户不知情时触发。间接注入更难防，因为内容看起来像正常数据，必须隔离不可信内容并限制高权限工具的组合。",
    tags: ["注入"],
  },
  {
    id: "q43",
    category: "security",
    question: "什么是“致命三要素”？如何打破它？",
    answer:
      "私有数据访问、接触不可信内容、对外通信能力同时存在时，攻击者可通过一条注入把私有数据带出。打破组合：不要在同一上下文同时给三样；处理不可信内容时去掉外发能力或放到低权限子 Agent；对外发送走审批与出口规则。",
    tags: ["数据外泄", "Trifecta"],
    hot: true,
  },
  {
    id: "q44",
    category: "security",
    question: "Agent 权限设计的核心原则有哪些？",
    answer:
      "默认拒绝、最小权限、主体与租户从可信上下文获取、资源级归属检查、短期范围受限令牌、硬红线不可审批绕过、高风险逐次审批、策略即代码、按动作与数据分级、审计可追溯、权限变更可撤销。",
    tags: ["权限", "最小权限"],
  },
  {
    id: "q45",
    category: "security",
    question: "如何设计一个安全的审批流程？",
    answer:
      "风险分级，硬禁止直接拒绝，敏感动作逐次审批；审批卡片展示工具、参数、资源、数据分类、可撤销性与过期时间；审批绑定参数哈希，来自真实认证用户；一次性、可撤销、超时；执行前重新校验；重复提交幂等；记录谁在何时看了什么并批准了什么。",
    tags: ["审批"],
  },
  {
    id: "q46",
    category: "security",
    question: "已经有权限校验了，为什么还需要沙箱？",
    answer:
      "权限校验依赖实现正确，可能被遗漏或绕过：shell 能绕过路径规则、工具库漏洞、模型被注入、符号链接等都可能导致越权。沙箱把执行限制在受控文件、网络、凭证与资源边界内，即使模型被说服，后果也被限制。两者是纵深防御，不是替代关系。",
    tags: ["沙箱"],
    hot: true,
  },
  {
    id: "q47",
    category: "security",
    question: "文件工具如何防止路径穿越与符号链接逃逸？",
    answer:
      "将路径规范化并基于可信根目录解析，验证最终真实路径仍在根内；拒绝空字节与异常格式；阻止符号链接逃逸或禁用符号链接；处理 TOCTOU，优先基于文件描述符的操作；限制大小与类型；敏感文件硬拦截；高风险操作放在沙箱；错误消息不泄漏宿主路径。",
    tags: ["路径穿越"],
  },
  {
    id: "q48",
    category: "security",
    question: "抓取网页的工具如何防 SSRF？",
    answer:
      "限制为 HTTPS，使用域名 allowlist，校验端口与重定向每一跳；解析 DNS 后阻断私网、回环、链路本地与云元数据地址；连接时固定解析结果，防 DNS rebinding；通过受控出口代理发送请求；限制响应大小、超时与内容类型。只做字符串黑名单不够。",
    tags: ["SSRF"],
  },
  {
    id: "q49",
    category: "security",
    question: "API Key 等密钥应该如何隔离？",
    answer:
      "放在密钥管理服务，由代理按需获取，不写入代码、记忆、Prompt 或沙箱环境；工具调用使用短期最小权限令牌或代理转发；日志与错误做脱敏；返回字段白名单；CI 加入密钥扫描；一旦怀疑泄漏立即吊销与轮换，而不是只删日志。",
    tags: ["密钥"],
  },
  {
    id: "q50",
    category: "security",
    question: "把第三方 MCP Server 接入企业系统，需要做哪些安全控制？",
    answer:
      "供应商与来源审核、版本锁定与哈希、工具描述和 Schema 变更审查；最小权限凭证与租户隔离；沙箱或独立进程执行；网络出口与域名 allowlist；高风险工具审批；调用审计与异常监控；下线与吊销流程。不要给第三方工具宿主特权或长期通用令牌。",
    tags: ["MCP", "供应链"],
  },
  {
    id: "q51",
    category: "security",
    question: "RAG 知识库如何避免越权泄漏？",
    answer:
      "ACL 与租户信息必须在检索前应用到查询过滤，并在数据层与缓存中强制；先过滤可访问文档，再在子集里做向量或关键词排序；权限变更要同步到索引与缓存；历史线程和日志同样按当前权限限制；用不同角色构造测试验证违规召回为零。",
    tags: ["RAG", "ACL"],
  },
  {
    id: "q52",
    category: "security",
    question: "记忆系统最容易出什么隐私问题？如何治理？",
    answer:
      "记了不该记的敏感信息、跨用户或租户召回、用户无法删除、删除不彻底、过期信息继续影响回答、记忆被投毒。治理包括数据最小化、默认不记敏感类别、写入需用户确认、租户过滤、可查看可编辑可删除、加密、过期、审计，以及覆盖索引和备份的删除流程。",
    tags: ["Memory", "隐私"],
  },

  // 53-64 行为
  {
    id: "q53",
    category: "behavior",
    question: "请讲一个你做过的、有取舍的技术项目。",
    answer:
      "用 STAR 但重点在 A：先给业务目标与硬约束，再说你比较过哪些方案与为什么不选，接着讲你具体负责的设计与实现，用一个故障或边界说明取舍，最后给可量化结果和反思。避免只列技术栈，也避免把团队成果说成个人成果。",
    tags: ["项目", "STAR"],
    hot: true,
  },
  {
    id: "q54",
    category: "behavior",
    question: "讲一次线上故障或最难的 Bug，你是如何定位和修复的？",
    answer:
      "按“影响与止血 → 证据与定位 → 根因 → 修复 → 防回归”讲。例如重复退款：先暂停自动退款并对账；看 trace 发现超时后检查点恢复触发节点重跑；根因是退款工具没有幂等；修复是幂等键与状态查询，并加恢复测试与监控。强调你从中学到的系统边界。",
    tags: ["故障", "排错"],
    hot: true,
  },
  {
    id: "q55",
    category: "behavior",
    question: "你和同事在技术方案上有分歧时怎么办？",
    answer:
      "先对齐目标与约束，再把分歧写成可验证的假设：成本、延迟、安全或维护性上各自的最坏情况。用小型 spike、数据或威胁样例验证，而不是争“哪个框架更好”。如果仍无法统一，明确决策人、记录取舍和回滚方案，并接受有期限的试验。",
    tags: ["协作", "分歧"],
  },
  {
    id: "q56",
    category: "behavior",
    question: "时间很紧、需求做不完时，你如何砍范围？",
    answer:
      "先保核心用户价值和不可妥协的安全边界，砍掉装饰性功能与低频场景；把风险最高的未知提前做 spike；对剩余范围写清验收与延后项。不会砍掉权限、审计与基本评测来换上线日期；如果业务愿意接受风险，需要显式记录并由负责人签字。",
    tags: ["优先级", "交付"],
  },
  {
    id: "q57",
    category: "behavior",
    question: "讲一次你快速学习新技术并落地的经历。",
    answer:
      "先说清为什么学：要解决什么约束，而不是追新。再讲学习路径：读官方文档与源码、做最小可运行实验、对照已有知识、找反例与边界，最后用一个小交付验证。举例时可以讲从零写 Harness 或接入 MCP，重点是你如何验证理解和控制风险。",
    tags: ["学习"],
  },
  {
    id: "q58",
    category: "behavior",
    question: "讲一次你没有直接权力却推动了别人采纳你的方案。",
    answer:
      "关键是把“我的方案”变成“共同目标下的可验证选择”：先理解对方的约束，用数据或 Demo 降低不确定性，给出小范围试点和退出成本，邀请对方参与评审，最后把结果归功于团队。避免只讲你画了多大的架构图。",
    tags: ["影响力", "协作"],
  },
  {
    id: "q59",
    category: "behavior",
    question: "讲一次你犯的错误，以及你如何修复和防止再犯。",
    answer:
      "选真实、有学习价值但不致命的错误。例：误以为提示词禁止读取就能保护密钥，红队发现路径绕过；立即限制范围、补工具校验与沙箱、通知相关人，并增加越权测试。反思要具体到流程或认知偏差，而不是“我太粗心”。",
    tags: ["反思", "错误"],
  },
  {
    id: "q60",
    category: "behavior",
    question: "需求很模糊时，你如何开始？",
    answer:
      "先把模糊需求变成可验证的问题：用户是谁、成功怎么判断、哪些动作不可逆、数据与权限边界是什么；写出非目标与风险清单；用最小原型或数据样例澄清；阶段性与利益相关方确认。不要用“先做出来看看”掩盖关键权限与验收标准的缺失，也不要在会议室里等完整需求。",
    tags: ["需求", "模糊"],
  },
  {
    id: "q61",
    category: "behavior",
    question: "线上出事故时你的处理原则是什么？",
    answer:
      "先控制影响与保障用户，再定位根因；明确事故指挥与沟通节奏，保留证据与时间线；不要为掩盖问题擅自删除日志或重试高风险动作。修复后做复盘：根因、检测、缓解、长期修复与负责人，补测试与告警，并检查同类系统是否也有相同风险。",
    tags: ["事故响应"],
  },
  {
    id: "q62",
    category: "behavior",
    question: "为什么从原来的方向转向 Agent 全栈/AI 应用架构？",
    answer:
      "把动机讲成“能力与问题匹配”：你已有的后端、前端、分布式或安全经验，正好可以解决 Agent 落地中的状态、工具、权限与可靠性问题；你做过具体项目验证了兴趣与能力。避免只说“AI 是趋势”，也避免贬低原岗位。",
    tags: ["动机"],
  },
  {
    id: "q63",
    category: "behavior",
    question: "如果面试官问了一个你完全不会的技术点，你怎么办？",
    answer:
      "直接承认没在生产里用过，但把已知的相关原理、如何验证、需要查什么说清楚，并给出一个可执行的小实验或排查路径。不要编造 API 或假装确定。面试官在评估你的诚实、推理和学习方式，而不是知识百科。",
    tags: ["未知", "诚实"],
  },
  {
    id: "q64",
    category: "behavior",
    question: "面试最后，你会问面试官什么问题？",
    answer:
      "问能判断岗位成熟度与成功标准的问题：现在 Agent 上线最大的瓶颈是什么；哪些动作必须审批，策略由谁维护；trace 与评测体系现状如何，回归集谁负责；这个岗位半年内最重要的交付是什么；团队如何判断一个 Agent 功能算成功。避免只问薪资或“公司文化怎么样”。",
    tags: ["反问"],
  },
];

export const QUESTION_COUNT = interviewQuestions.length;

export function getQuestionCountByCategory(id: InterviewCategoryId): number {
  return interviewQuestions.filter((question) => question.category === id).length;
}
