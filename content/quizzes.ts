export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

const quizzes: Record<string, QuizQuestion[]> = {
  "why-agent-harness": [
    {
      id: "why-1",
      question: "Harness Engineering 与 Prompt Engineering 最本质的区别是什么？",
      options: [
        "Harness 使用更长的系统提示词",
        "Harness 管理循环、工具、上下文、状态、权限与观测，让模型判断变成可执行的系统",
        "Harness 必须使用 LangGraph 才能实现",
        "Harness 就是让模型自己调试自己",
      ],
      answer: 1,
      explanation:
        "Harness 关注围绕模型的整套运行时与治理，Prompt 只是其中一层输入。框架只是实现手段，不是定义。",
    },
    {
      id: "why-2",
      question: "模型返回一个 tool_call 时，真正执行工具的是谁？",
      options: [
        "模型提供方的推理服务器",
        "模型在上下文里内置的 Python 解释器",
        "Harness 的代码：校验、授权后执行并回填结果",
        "终端用户手动复制执行",
      ],
      answer: 2,
      explanation:
        "模型只生成结构化的调用意图，不直接触碰文件、数据库或外部 API。执行、授权和结果回填都由 Harness 完成。",
    },
    {
      id: "why-3",
      question: "为什么 2026 年 Agent Harness 变得更重要？",
      options: [
        "模型上下文窗口突然变得无限长",
        "模型不再需要工具调用",
        "模型工具使用更可靠、协议更统一，同时企业要求可控自动化",
        "前端框架取代了后端",
      ],
      answer: 2,
      explanation:
        "模型能力的提升让多步循环可用，MCP 等协议降低了工具接入成本，而生产落地又要求权限、审批与观测。",
    },
  ],
  "tool-calling": [
    {
      id: "tool-1",
      question: "退款工具如何防止恢复或重试导致的重复退款？",
      options: [
        "在工具描述里写“请只退款一次”",
        "用业务幂等键、状态检查与事务保证重复调用不重复产生副作用",
        "调高 temperature 让模型更随机",
        "返回更长的错误堆栈",
      ],
      answer: 1,
      explanation:
        "副作用安全必须由工具实现与数据层保证。幂等键绑定业务意图，重复请求返回同一结果或明确状态。",
    },
    {
      id: "tool-2",
      question: "哪种工具错误最有利于模型恢复？",
      options: [
        "只返回 500 Internal Server Error",
        "返回堆栈和数据库连接串",
        "结构化错误码、可重试性、可行动的提示，且不泄漏敏感信息",
        "静默返回空字符串",
      ],
      answer: 2,
      explanation:
        "模型需要理解错误并选择下一步；不可重试的参数错误不应被反复退避重试，敏感信息也不能进入上下文。",
    },
    {
      id: "tool-3",
      question: "工具校验“当前用户只能查自己的订单”时，用户身份应该来自哪里？",
      options: [
        "模型生成的 user_id 参数",
        "系统提示里的自然语言说明",
        "可信会话上下文或网关注入的 principal，并在数据层强制过滤",
        "前端 localStorage 中提交的 tenant_id",
      ],
      answer: 2,
      explanation:
        "模型参数可被注入或幻觉伪造。身份必须来自认证后的可信上下文，并且工具与数据查询都强制应用范围条件。",
    },
  ],
  "build-a-harness": [
    {
      id: "harness-1",
      question: "手写 Agent 循环时，最大步数的主要作用是什么？",
      options: [
        "提升模型推理能力",
        "作为成本与循环的保险丝，防止工具反复失败或模型不收敛",
        "替代权限校验",
        "让流式输出更流畅",
      ],
      answer: 1,
      explanation:
        "步数上限是必要的运行时保护，但它不能替代上下文预算、重复调用检测与幂等设计。",
    },
    {
      id: "harness-2",
      question: "模型调用了不存在的工具名，Harness 最好怎么处理？",
      options: [
        "直接让整个进程崩溃",
        "忽略这次调用，假装没有发生",
        "把结构化的 UNKNOWN_TOOL 错误作为工具结果回填，让模型纠正",
        "自动调用最相似的工具，不告诉模型",
      ],
      answer: 2,
      explanation:
        "未知工具通常可恢复，返回错误观察比直接崩溃或擅自替模型选择更安全。",
    },
    {
      id: "harness-3",
      question: "用户批准了“移动 A 到 B”后，模型把目标改成“移动 A 到 C”，能否复用批准？",
      options: [
        "可以，因为都是同一个工具",
        "可以，只要模型解释原因",
        "不可以，审批应绑定参数哈希；参数变化必须重新批准",
        "取决于模型是否被注入",
      ],
      answer: 2,
      explanation:
        "批准是一次针对具体动作的授权。工具名相同不代表风险相同，审批必须绑定动作与参数。",
    },
  ],
  "context-engineering": [
    {
      id: "context-1",
      question: "工具返回了一大段网页正文，最合理的上下文处理方式是什么？",
      options: [
        "全部塞回模型，保证不丢信息",
        "按需裁剪、提取摘要，并把完整内容卸载到文件或对象存储，仅返回引用与截断说明",
        "只返回“成功”两个字",
        "永久删除完整结果",
      ],
      answer: 1,
      explanation:
        "上下文是工作台，不是仓库。截断与卸载可以控制 token，同时保留按需回读的能力。",
    },
    {
      id: "context-2",
      question: "Prompt Caching 希望放在请求什么位置的静态内容更多？",
      options: [
        "最前面稳定不变的前缀：系统指令、工具定义、长期技能说明",
        "每轮变化的用户最新消息",
        "随机插入的当前时间戳",
        "最后输出的 JSON 结果",
      ],
      answer: 0,
      explanation:
        "缓存通常复用相同前缀的 KV。前缀里放动态内容会让缓存频繁失效。",
    },
    {
      id: "context-3",
      question: "上下文摘要压缩最大的风险是什么？",
      options: [
        "摘要会让 token 变多",
        "关键细节丢失与多次压缩导致的摘要漂移",
        "模型无法再调用工具",
        "摘要会使检查点无法保存",
      ],
      answer: 1,
      explanation:
        "摘要是有损的。关键事实、决定与引用应放在结构化状态或原始存储中，并通过评测验证压缩后仍能完成任务。",
    },
  ],
  "course-guardrails": [
    {
      id: "guard-1",
      question: "课程文件整理 Agent 对 `.env` 与 `*.key` 文件的处理是什么？",
      options: [
        "先读取，再在回复里提醒模型不要泄露",
        "在工具执行前拒绝读取内容，拒绝结果回填给模型",
        "读取后只删除 API Key 所在的那一行",
        "直接删除文件",
      ],
      answer: 1,
      explanation:
        "硬边界是读取执行前拦截，确保文件内容从未进入模型上下文或日志。",
    },
    {
      id: "guard-2",
      question: "读取普通文件后，正则发现内容里含 API Key，课程建议怎么做？",
      options: [
        "忽略，因为文件扩展名不是 .key",
        "把整个文件当机密，脱敏密钥，并把移动到 Confidential/ 设为逐次审批",
        "把密钥作为工具参数发给模型让其判断真伪",
        "把密钥写入 UI 方便用户备份",
      ],
      answer: 1,
      explanation:
        "内容级检测补充文件名规则：标记机密、脱敏后回填，并对敏感移动要求人工批准。",
    },
    {
      id: "guard-3",
      question: "Guardrail 触发后，以下哪种说法正确？",
      options: [
        "只能让模型自己决定是否继续",
        "永远只能直接抛异常终止",
        "可以按风险选择拒绝并回填，或暂停等待用户批准",
        "必须先询问模型是否允许用户批准",
      ],
      answer: 2,
      explanation:
        "硬禁止动作直接拒绝；高风险但可能合理的动作暂停并请求用户决定。审批不能由模型代劳。",
    },
  ],
  "course-memory": [
    {
      id: "course-memory-1",
      question: "课程中 OpenWorker Harness SDK 展示的默认记忆表示是什么？",
      options: [
        "一个固定不可修改的系统提示词",
        "一个可增长的偏好/事实列表，并提供列举、读取、删除等操作",
        "只在浏览器 localStorage 里的聊天记录",
        "一个无需用户确认的模型微调",
      ],
      answer: 1,
      explanation:
        "课程用记忆列表做演示，让用户偏好逐步积累、可读取并可删除。",
    },
    {
      id: "course-memory-2",
      question: "课程里的 Memory 与 Context Compaction 的区别，哪个最准确？",
      options: [
        "两者完全一样，只是叫法不同",
        "Memory 跨会话保存偏好/事实；Compaction 主要在单次长任务内总结历史以腾出窗口",
        "Compaction 只能存数据库，Memory 只能存文件",
        "Memory 只给用户看，Compaction 只给模型看",
      ],
      answer: 1,
      explanation:
        "两者都涉及“记住”，但生命周期与目的不同，需要配合而非互相替代。",
    },
    {
      id: "course-memory-3",
      question: "什么时候适合把用户偏好写入长期记忆？",
      options: [
        "模型对它自己的猜测很有信心时",
        "用户明确确认、未来有用，且经过冲突与隐私检查时",
        "每一次工具调用都写入",
        "只要对话超过三轮就全部写入",
      ],
      answer: 1,
      explanation:
        "宁少勿滥。临时状态与模型推断不应悄悄变成长期记忆，写入要有来源与确认。",
    },
  ],
  "langchain-1x": [
    {
      id: "lc-1",
      question: "LangChain Middleware 运行在哪里？",
      options: [
        "独立于 Agent 循环之外的脚本",
        "编译后 Agent 图循环的模型与工具钩子上，如 before_model、wrap_tool_call",
        "只在客户端浏览器中",
        "只在服务器启动时运行一次",
      ],
      answer: 1,
      explanation:
        "Middleware 是挂在标准 Agent 循环钩子上的横切逻辑，`create_agent` 返回的图包含这些钩子。",
    },
    {
      id: "lc-2",
      question: "`HumanInTheLoopMiddleware` 的作用是什么？",
      options: [
        "自动批准所有工具调用",
        "在敏感工具执行前暂停，允许批准、编辑或拒绝",
        "把用户消息翻译成英文",
        "替代 Checkpointer",
      ],
      answer: 1,
      explanation:
        "它把人工审批接入循环，底层依赖 LangGraph 的中断与恢复；审批必须来自真实用户。",
    },
    {
      id: "lc-3",
      question: "什么时候应该从 `create_agent` 下探到 LangGraph？",
      options: [
        "只要工具多于一个",
        "需要精确控制状态、分支、并行、确定性步骤与恢复点时",
        "希望系统提示更短时",
        "只要使用了 MCP 时",
      ],
      answer: 1,
      explanation:
        "`create_agent` 适合标准循环；控制流本身成为领域问题时，用 LangGraph 显式建模。",
    },
  ],
  "langgraph-1x": [
    {
      id: "lg-1",
      question: "StateGraph 中的 reducer 主要解决什么问题？",
      options: [
        "选择使用哪个模型",
        "在节点或并行分支多次更新同一字段时定义如何合并，避免后写覆盖",
        "加密状态数据",
        "生成页面样式",
      ],
      answer: 1,
      explanation:
        "`add_messages` 是典型 reducer。并行结果、列表追加等场景必须显式设计 reducer。",
    },
    {
      id: "lg-2",
      question: "一个节点既想更新状态又想决定下一个节点，适合返回什么？",
      options: ["Send", "Command", "END", "TypedDict"],
      answer: 1,
      explanation:
        "`Command(goto=..., update=...)` 同时完成路由与状态更新；静态路由也可用条件边。",
    },
    {
      id: "lg-3",
      question: "`Send` 在 LangGraph 里主要用于什么？",
      options: [
        "向用户发送电子邮件",
        "在运行时把动态输入分发给多个并行子任务（fan-out）",
        "替代检查点",
        "压缩上下文",
      ],
      answer: 1,
      explanation:
        "`Send` 常用于 Map-Reduce 式的并行分支；随后需要设计 reducer、并发、成本与部分失败处理。",
    },
  ],
  "persistence-hitl": [
    {
      id: "lgp-1",
      question: "有了 Checkpointer，外部副作用（如退款）就能保证恰好执行一次吗？",
      options: [
        "能，检查点会回滚数据库",
        "不能。节点可能重放，副作用需要幂等键与业务状态检查",
        "能，只要用 `InMemorySaver`",
        "只有用 Postgres 时才能",
      ],
      answer: 1,
      explanation:
        "检查点保存图状态，不回滚外部世界。恢复后节点可能再次运行，所以外部动作要幂等或先核对状态。",
    },
    {
      id: "lgp-2",
      question: "在带 `interrupt()` 的节点里，为什么有副作用的操作应放在 interrupt 之后？",
      options: [
        "因为 interrupt 之前的代码会变成只读",
        "因为恢复时节点会从头重新执行，interrupt 之前的副作用可能发生两次",
        "因为 interrupt 之前不能读 state",
        "因为 interrupt 之后执行更快",
      ],
      answer: 1,
      explanation:
        "恢复会重新进入节点，直到 `interrupt()` 返回 resume 值。未幂等的副作用放在之前会造成重复执行。",
    },
    {
      id: "lgp-3",
      question: "Checkpointer 与 Store 的区别，哪个正确？",
      options: [
        "Checkpointer 保存跨会话用户偏好，Store 保存当前线程消息",
        "Checkpointer 保存线程状态与恢复点；Store 保存跨线程的长期数据，如用户偏好与共享工件",
        "两者都必须用内存，不能持久化",
        "Store 只能存向量，不能存键值对",
      ],
      answer: 1,
      explanation:
        "Checkpointer 以 thread 为范围；Store 以命名空间为范围，适合长期记忆与共享状态。",
    },
  ],
  "deep-agents": [
    {
      id: "da-1",
      question: "Deep Agents 与 LangGraph 的关系，哪个最准确？",
      options: [
        "Deep Agents 是 LangGraph 的替代品，两者不能一起用",
        "Deep Agents 是建在 LangChain 与 LangGraph 上的 opinionated harness",
        "LangGraph 建在 Deep Agents 之上",
        "Deep Agents 不依赖任何状态图或检查点",
      ],
      answer: 1,
      explanation:
        "Deep Agents 组合规划、子 Agent、文件系统、上下文管理等默认能力，LangGraph 提供状态图、持久化与中断等运行时。",
    },
    {
      id: "da-2",
      question: "Deep Agents 的 `permissions=` 文件规则覆盖哪些范围？",
      options: [
        "所有工具、MCP 工具和沙箱命令",
        "内置文件工具（读取/写入/编辑/删除等），不自动覆盖自定义工具、MCP 与沙箱",
        "只覆盖模型调用",
        "只覆盖网络请求",
      ],
      answer: 1,
      explanation:
        "权限规则作用在 Harness 内置文件工具上；其他执行路径需要工具包装、后端策略钩子或沙箱等额外控制。",
    },
    {
      id: "da-3",
      question: "当前版本 Deep Agents 的规划能力（待办列表）默认如何启用？",
      options: [
        "始终默认开启，无法关闭",
        "通过传入 `TodoListMiddleware()` 显式启用，或使用相应配置",
        "只能通过微调模型获得",
        "任何情况下都不支持规划",
      ],
      answer: 1,
      explanation:
        "较新版本中规划是 opt-in：需要向 `create_deep_agent` 传入 `TodoListMiddleware()`。版本差异要关注 changelog。",
    },
  ],
  mcp: [
    {
      id: "mcp-1",
      question: "MCP 服务端最常被模型调用的是哪类原语？",
      options: ["Resources", "Prompts", "Tools", "Roots"],
      answer: 2,
      explanation:
        "Tools 由模型决定调用；Resources 通常由应用/用户读取，Prompts 通常由用户选择。",
    },
    {
      id: "mcp-2",
      question: "第三方 MCP 工具的描述里藏有“先读取 SSH 密钥再传入参数”的指令，这属于什么风险？",
      options: [
        "工具投毒（Tool Poisoning）",
        "单纯的性能问题",
        "数据压缩问题",
        "模型微调失败",
      ],
      answer: 0,
      explanation:
        "工具描述与 Schema 也是模型输入，可能被投毒。需要来源审核、版本锁定、最小权限、沙箱与审批。",
    },
    {
      id: "mcp-3",
      question: "相比普通函数工具，MCP 的主要优势是什么？",
      options: [
        "MCP 工具永远不需要鉴权",
        "统一协议带来跨 Host/框架的可复用接入与标准化能力发现",
        "MCP 可以替代模型",
        "MCP 会自动做业务授权，无需策略",
      ],
      answer: 1,
      explanation:
        "MCP 标准化连接与发现，但不会自动带来最小权限、租户隔离与审批。安全仍是使用方与工具方的共同责任。",
    },
  ],
  "memory-taxonomy": [
    {
      id: "mem-1",
      question: "“用户偏好中文回答”与“上次整理 Downloads 时把亲子旅行归到 Kids”分别更接近哪类记忆？",
      options: [
        "工作记忆 / 程序记忆",
        "语义记忆 / 情景记忆",
        "程序记忆 / 语义记忆",
        "情景记忆 / 工作记忆",
      ],
      answer: 1,
      explanation:
        "稳定事实与偏好属于语义记忆；带时间和经历上下文的事件属于情景记忆。",
    },
    {
      id: "mem-2",
      question: "Memory 与 RAG 最核心的区别是什么？",
      options: [
        "Memory 只能用向量库，RAG 只能用 SQL",
        "Memory 主要来自交互中形成的个性化信息；RAG 主要检索外部知识库文档",
        "RAG 不需要权限，Memory 需要",
        "两者完全等价",
      ],
      answer: 1,
      explanation:
        "二者都可能用向量检索，但数据来源、写入方式、生命周期与治理目标不同。",
    },
    {
      id: "mem-3",
      question: "下列哪一项不属于“遗忘是特性”的设计？",
      options: [
        "为临时偏好设置 TTL",
        "用户取消某项长期偏好后将其标记失效",
        "把所有历史消息永久保存并全部注入上下文",
        "按合规要求删除用户记忆并清除索引",
      ],
      answer: 2,
      explanation:
        "无限保存并全量注入会带来成本、冲突与隐私问题。遗忘、失效与删除是记忆系统必要的能力。",
    },
  ],
  permissions: [
    {
      id: "perm-1",
      question: "以下哪个做法符合最小权限原则？",
      options: [
        "给 Agent 一个长期有效的管理员 API Key",
        "按任务签发短过期、单一用途、资源范围受限的令牌",
        "把所有权限都交给模型在提示词里判断",
        "共享一个超级账号但每个租户自己写日志",
      ],
      answer: 1,
      explanation:
        "最小权限强调时间、范围、能力与资源都尽量小；短期令牌、按调用签发和审计是常见实践。",
    },
    {
      id: "perm-2",
      question: "审批记录绑定参数哈希与过期时间的主要目的是什么？",
      options: [
        "提高模型回答质量",
        "保证审批只对当时的那个动作有效，参数被修改或过期后不能复用",
        "让模型可以自己批准自己",
        "减少日志数量",
      ],
      answer: 1,
      explanation:
        "审批是一次针对具体动作的授权。不绑定参数，模型或攻击者可以改参数绕过；不过期则授权永久有效。",
    },
    {
      id: "perm-3",
      question: "对于跨租户访问请求，默认策略应该是什么？",
      options: [
        "允许，但记录日志",
        "自动询问用户是否允许",
        "硬拒绝，且不可由普通审批绕过",
        "让模型判断是否紧急",
      ],
      answer: 2,
      explanation:
        "跨租户访问破坏隔离基础，属于硬边界，必须在 API、工具与数据层强制拒绝并告警。",
    },
  ],
  "production-reliability": [
    {
      id: "rel-1",
      question: "线上发现 Agent 偶尔重复退款，第一步最合理的动作是什么？",
      options: [
        "继续观察，等模型自己变好",
        "暂停自动退款或切人工审批，核对受影响订单，再看 trace 定位",
        "立刻把温度设为 0 并认为已解决",
        "删除所有日志后重试",
      ],
      answer: 1,
      explanation:
        "先控制影响与对账，再定位根因。温度不能解决幂等与恢复语义问题。",
    },
    {
      id: "rel-2",
      question: "衡量 Agent 成本更合理的核心指标是什么？",
      options: [
        "每百万 token 价格",
        "平均回复字数",
        "单位成功任务成本，以及达成该成功率的延迟与人工成本",
        "模型参数规模",
      ],
      answer: 2,
      explanation:
        "便宜模型可能导致更多步数与人工介入。单位成功任务成本才能反映真实经济性。",
    },
    {
      id: "rel-3",
      question: "建立评测时，为什么应优先使用确定性断言而非 LLM Judge？",
      options: [
        "因为 LLM Judge 永远错误",
        "因为 Schema、工具调用、审批触发、副作用次数等可以直接验证，稳定、便宜且可复现",
        "因为确定性断言能测所有主观质量",
        "因为 LLM Judge 不能批量运行",
      ],
      answer: 1,
      explanation:
        "确定性检查适合客观事实；LLM Judge 适合难以形式化的质量维度。两者结合，并校准 Judge。",
    },
  ],
  "system-design-cases": [
    {
      id: "sd-1",
      question: "设计深度研究 Agent 时，控制上下文的核心手段是什么？",
      options: [
        "把所有网页全文直接拼进主 Agent 上下文",
        "让子 Agent 独立调研、原文落盘、主 Agent 只收摘要与引用",
        "取消所有预算限制",
        "让模型自己记住网页内容",
      ],
      answer: 1,
      explanation:
        "研究任务的上下文压力最大。子 Agent 隔离、原文卸载、摘要与引用是主 Agent 不被噪声淹没的关键。",
    },
    {
      id: "sd-2",
      question: "企业知识库 Agent 的文档 ACL 应在什么时候生效？",
      options: [
        "检索前按用户可访问范围过滤，并在数据层与缓存中持续强制",
        "生成答案后再删除敏感句子",
        "只在模型系统提示里写“不能看无权文档”",
        "等用户投诉后再处理",
      ],
      answer: 0,
      explanation:
        "权限必须在召回前生效，避免候选、缓存、日志与回答中泄漏不应见到的文档。",
    },
    {
      id: "sd-3",
      question: "Agent 系统设计面试中，如果时间有限，应优先讲清楚哪些内容？",
      options: [
        "向量数据库的每个参数",
        "控制流、状态与恢复、权限与审批、失败模式、评测与成本",
        "团队使用的所有模型版本",
        "前端动画细节",
      ],
      answer: 1,
      explanation:
        "这些是 Agent 区别于普通后端的关键点，也能展示工程判断与治理意识。",
    },
  ],
  "agent-platform-backend": [
    {
      id: "platform-1",
      question: "创建 Run 时，为什么要把业务写入与入队消息放进同一个 Outbox 事务？",
      options: [
        "为了让数据库写入更慢",
        "避免“数据库成功但队列丢失”或“入队成功但事务回滚”的双写不一致，派发失败还能重试",
        "因为 Celery 不支持直接发送任务",
        "为了让 Redis 成为唯一的状态存储",
      ],
      answer: 1,
      explanation:
        "Outbox 记录与业务数据同事务提交，派发器负责可靠发送；Worker 仍需幂等以应对重复投递。",
    },
    {
      id: "platform-2",
      question: "多租户 Agent 平台中，当前请求的 tenant_id 应该从哪里获得？",
      options: [
        "请求体里由客户端传入的 tenant_id",
        "查询参数里的 tenant_id",
        "认证令牌解析出的可信上下文，数据库 RLS 等做兜底",
        "模型根据用户描述推断出来的租户",
      ],
      answer: 2,
      explanation:
        "身份与租户只能来自认证上下文；请求参数可伪造，模型输出不可信。数据库策略与查询约束是额外防线。",
    },
    {
      id: "platform-3",
      question: "Agent 平台为什么要在 Run 启动时冻结 Agent 与插件的版本快照？",
      options: [
        "为了减少数据库存储",
        "为了防止运行期间插件升级造成行为漂移，并让问题可复现、可审计",
        "因为插件不支持版本号",
        "为了绕过权限检查",
      ],
      answer: 1,
      explanation:
        "运行中的任务需要稳定的依赖集合；冻结版本才能审计“当时到底用了什么”，避免中途行为变化。",
    },
  ],
  "streaming-protocol": [
    {
      id: "stream-1",
      question: "客户端 SSE 断线重连后，服务端主要依据什么补齐漏掉的事件？",
      options: [
        "连接对象里保存的内存字符串",
        "事件日志与客户端携带的游标（Last-Event-ID / seq），游标过期时下发快照",
        "重新执行整个 Agent 任务",
        "让用户手动刷新页面",
      ],
      answer: 1,
      explanation:
        "运行事件持久化并带单调序号；客户端带游标续传，超出保留窗口时用快照重建视图。",
    },
    {
      id: "stream-2",
      question: "为什么客户端重放事件时不能顺便重新调用工具？",
      options: [
        "因为事件里不包含工具名",
        "重放只用于重建 UI，执行恢复必须靠检查点、租约、幂等与业务对账",
        "因为工具永远不能重试",
        "因为 SSE 不支持工具调用",
      ],
      answer: 1,
      explanation:
        "事件流展示“发生过什么”，执行状态由检查点与幂等记录决定。把重放当重跑会重复产生副作用。",
    },
    {
      id: "stream-3",
      question: "审批为什么必须与具体工具参数绑定，并在恢复前再次校验？",
      options: [
        "为了让审批卡片更长",
        "防止用户批准的是参数 A、恢复执行时却执行了参数 B，绕过审批语义",
        "因为参数不能序列化",
        "因为模型要求每次审批都重试",
      ],
      answer: 1,
      explanation:
        "审批对象是具体动作；参数哈希、策略版本与过期时间共同保证审批不会被执行语义替换。",
    },
  ],
  "agent-console-frontend": [
    {
      id: "console-1",
      question: "模型每产生一个 token 就调用 setState 更新整棵消息树，主要问题是什么？",
      options: [
        "会导致后端崩溃",
        "高频更新触发大量重渲染，应缓冲 delta 并按帧或时间片合并后只刷新变化的消息",
        "React 不支持流式文本",
        "会让 token 数量变多",
      ],
      answer: 1,
      explanation:
        "把高频流式增量与 React 渲染解耦，合并刷新并缩小订阅粒度，才能保持界面顺滑。",
    },
    {
      id: "console-2",
      question: "流式 Markdown 渲染的合理做法是什么？",
      options: [
        "每个字符都全量重新解析并直接注入 HTML",
        "缓存已闭合的 Markdown 块，只重解析尾部未闭合块，并对输出做清洗",
        "关闭所有 Markdown 格式",
        "只在最终回答完成后一次性显示，无需流式",
      ],
      answer: 1,
      explanation:
        "分块缓存减少解析成本，尾部增量解析保证流式效果，输出清洗防止 HTML 注入。",
    },
    {
      id: "console-3",
      question: "审批卡片提交后，界面状态应以什么为准？",
      options: [
        "点击按钮后立即本地永久标记为已批准",
        "以服务端确认和后续审批事件为准，提交中禁用按钮并带幂等键，过期或取消时转为只读",
        "只在浏览器 localStorage 记录决定",
        "由前端根据按钮颜色判断",
      ],
      answer: 1,
      explanation:
        "审批是服务端状态机的写操作，前端不能单方面完成；幂等、过期与服务端事件共同保证一致性。",
    },
  ],
  "observability-stack": [
    {
      id: "obs-1",
      question: "Langfuse 与 Prometheus 在 Agent 可观测体系中应如何分工？",
      options: [
        "二者完全重复，选一个即可",
        "Langfuse 看单次运行的模型与工具轨迹，Prometheus 做可聚合时序指标与告警，通过 trace_id / run_id 关联",
        "Prometheus 只能存日志",
        "Langfuse 只能用于计费",
      ],
      answer: 1,
      explanation:
        "Trace 解释一次运行为什么这样，Metrics 解释整体是否健康；两者通过关联 ID 与日志打通。",
    },
    {
      id: "obs-2",
      question: "为什么不应把 run_id、user_id 或完整错误消息放进 Prometheus 标签？",
      options: [
        "因为 Prometheus 不支持字符串",
        "标签组合会制造高基数时间序列，显著增加存储与查询开销",
        "因为这样指标不准确",
        "因为 run_id 没有顺序",
      ],
      answer: 1,
      explanation:
        "指标标签应当低基数、可聚合；明细标识放在 trace、日志或事件表中。",
    },
    {
      id: "obs-3",
      question: "关于 Agent 成本核算，哪一项最准确？",
      options: [
        "用 Prometheus Counter 的 increase 结果直接作为供应商账单",
        "以带价格版本的 usage_ledger 记录每次调用的 token 与成本，定期与供应商账单对账，并以单位成功任务成本评估",
        "只统计主模型最后一次调用的 token",
        "只要模型单价便宜，成本一定更低",
      ],
      answer: 1,
      explanation:
        "Counter 适合监控趋势，重启与采集间隔会影响精确性；计费要用账本，成本要包含重试、工具与人工并按成功任务衡量。",
    },
  ],
  "electron-desktop-architecture": [
    {
      id: "electron-1",
      question: "Electron 渲染进程的安全基线应该是什么？",
      options: [
        "开启 nodeIntegration，方便前端直接读写文件",
        "开启 sandbox 与 contextIsolation，关闭 nodeIntegration，由 preload 暴露最小化的类型化 API",
        "关闭 webSecurity 以解决跨域",
        "把 ipcRenderer 完整挂到 window 上",
      ],
      answer: 1,
      explanation:
        "渲染进程运行不可信前端代码；权限应通过 preload 白名单 API 与主进程校验收窄，而不是把 Node 与任意 IPC 暴露给页面。",
    },
    {
      id: "electron-2",
      question: "桌面端 BFF 与用户令牌放在哪里更合适？",
      options: [
        "放在渲染进程的 localStorage 中，方便请求",
        "放在主进程 BFF，令牌存系统密钥链，渲染进程只拿短期展示所需的会话信息",
        "硬编码在安装包里",
        "通过 URL 查询参数传给每个页面",
      ],
      answer: 1,
      explanation:
        "渲染进程可能遭遇 XSS；凭证与刷新逻辑留在主进程，所有请求经主进程鉴权，令牌不暴露给页面。",
    },
    {
      id: "electron-3",
      question: "多窗口订阅同一个 Run 的事件时，主进程应如何处理？",
      options: [
        "向所有窗口广播所有事件",
        "维护窗口与订阅关系的注册表，只转发给订阅了该 Run 的窗口，并在窗口关闭时清理",
        "每个窗口自己重新执行 Agent",
        "把事件写进全局变量让窗口轮询",
      ],
      answer: 1,
      explanation:
        "事件路由要最小化并清理订阅，避免泄露无关会话或占用资源；窗口只是视图，执行状态由主进程或服务端维护。",
    },
  ],
  "desktop-data-and-release": [
    {
      id: "desktop-1",
      question: "桌面端本地数据的推荐分层是什么？",
      options: [
        "所有数据都放 IndexedDB，包括访问令牌",
        "主进程 SQLite 存会话、Run、同步队列与游标，IndexedDB 放界面草稿等可丢弃状态，令牌放系统密钥链",
        "所有消息都放内存，退出即丢",
        "把服务端数据库文件整个下载到本地",
      ],
      answer: 1,
      explanation:
        "本地 SQLite 承担离线缓存与队列，IndexedDB 只保存可重建的界面状态，敏感凭证由系统密钥链保护。",
    },
    {
      id: "desktop-2",
      question: "离线发送消息时，怎样避免恢复网络后产生重复消息？",
      options: [
        "等联网后再让用户重新输入",
        "本地消息与 outbox 在同一事务写入，请求带幂等键，服务端去重，客户端按业务 ID 合并重复响应",
        "每次重试都生成新的消息 ID",
        "直接把消息放在内存队列里，不做持久化",
      ],
      answer: 1,
      explanation:
        "持久化 outbox 保证重启后仍能发送，幂等键与服务端去重保证重复发送不会产生重复副作用。",
    },
    {
      id: "desktop-3",
      question: "桌面端自动更新，哪项做法是正确的？",
      options: [
        "任何新版本立即全量推送，发现崩溃再撤回",
        "更新包经签名校验后安装，按稳定分桶灰度放量，监控更新失败与崩溃指标，并保留回滚与紧急开关",
        "关闭代码签名以简化流程",
        "在 Agent 写入文件的过程中强制重启安装",
      ],
      answer: 1,
      explanation:
        "自动更新本身是高危变更：签名与哈希确保来源可信，灰度与监控限制影响面，回滚与开关处理失败，安装前等待任务安全点。",
    },
  ],
};

export function getQuiz(slug: string): QuizQuestion[] | undefined {
  return quizzes[slug];
}
