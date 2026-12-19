架构师面试里最常见的题目是：“给你一个企业，设计一个 Agent 平台。”这类问题没有标准图，但有清晰的评价维度：你是否能从业务价值出发，是否能分清数据面与控制面，是否能处理权限、恢复、观测与成本，是否能给出分阶段演进而不是一步到位。

这一章给出一个可复用的参考架构与演进路线。

## 先定边界：控制面与数据面

- **数据面（Data Plane）**：真正处理用户请求、运行 Agent、调用模型与工具、读写数据。
- **控制面（Control Plane）**：配置、身份、策略、模型路由、Agent 定义、工具注册、评测与配额。它不直接执行任务，但决定数据面如何执行。

小型系统可以先合并；企业平台应当把两者分开，因为它们的变更频率、安全要求和扩缩容特性完全不同。

## 参考架构

```text
┌──────────────────────────── 控制面 ────────────────────────────┐
│  IdP/SSO │ Agent Registry │ Tool Registry │ Policy Store       │
│  Model Catalog/Router │ Prompt/Skill/Version │ Eval & Datasets │
│  Quota/Tenant Admin   │ Secrets/KMS      │ Audit/Retention    │
└────────────────────────────────────────────────────────────────┘
                              │ 配置/策略/配额
┌──────────────────────────── 数据面 ────────────────────────────┐
│ Client / BFF / Web / IDE / Slack                               │
│        │ HTTPS + SSE / WebSocket                              │
│   API Gateway：认证、租户、限流、幂等、审计入口                  │
│        │                                                      │
│   Run Orchestrator：run 状态机、队列、取消、恢复、审批路由       │
│        │                       │                              │
│   Agent Workers           Approval Service                     │
│   - 循环与上下文          - 待办、超时、撤销                    │
│   - 模型调用              - 事件通知                            │
│   - 工具调用                                                   │
│        │                                                      │
│   Model Gateway          Tool Gateway         Sandbox Pool     │
│   - 路由/重试/限流        - 策略/审批/审计      - 容器/microVM   │
│   - 密钥/缓存/成本        - DLP/参数校验        - 文件/执行      │
│        │                       │                              │
│   云/本地模型            MCP / 内部 API       工作区/制品存储    │
│                                                               │
│ 状态与数据：Postgres 检查点/Store │ 对象存储 │ 向量库 │ 事件总线   │
│ 观测：OpenTelemetry → Trace/Metrics/Logs → 评测与告警           │
└───────────────────────────────────────────────────────────────┘
```

这张图不必全部自己建。很多组件可以先用 SaaS，再按合规与规模迁移。

## 每个组件的职责

### API Gateway / BFF

- 认证、租户解析、限流、请求校验、幂等键。
- 只做短请求；创建 run 后交给 Orchestrator。
- 审批接口与流式订阅都要做资源级授权，不能只依赖 `run_id`。
- 将用户身份与授权范围以签名上下文传给内部服务。

### Run Orchestrator

- 管理 run 状态机：queued、running、waiting_approval、cancelling、cancelled、completed、failed。
- 幂等创建、入队、取消传播、超时、恢复扫描。
- 不执行模型或工具；它的状态与 Agent 检查点分离。
- 事件持久化与 SSE/WS 分发。

### Agent Workers

- 承载 LangGraph/Deep Agents/自研循环。
- 根据 run 与 thread 加载检查点、执行节点或 Agent。
- 调用 Model Gateway 与 Tool Gateway，不直接持有模型密钥或业务 API 凭证。
- 无状态可扩缩容；可被中断后由检查点恢复。

### Model Gateway

- 统一模型提供方接口，处理认证、路由、重试、限流、成本核算与 Prompt Caching。
- 密钥托管，不把原始密钥给 Worker 或沙箱。
- 按租户、Agent 版本与场景记录用量与延迟。
- 降级路由要带质量评测，不能自动把关键任务切到能力不足的模型。

### Tool Gateway

- 集中执行工具策略、审批校验、参数校验、DLP、请求转发与审计。
- 把工具从“Worker 可任意调用的函数”变成有边界的服务。
- 可对接 MCP Server Registry、内部 API 与沙箱代理。
- 对高风险工具逐次校验审批票据与参数哈希。

### Sandbox Pool

- 为代码执行、文件操作与不可信任务提供隔离执行环境。
- 预热容器/microVM 降低延迟；控制池大小与租户配额。
- 任务结束销毁或重置，不让状态跨租户泄漏。
- 不在沙箱里注入长期凭证。

### 状态与数据

| 存储 | 存什么 | 关键要求 |
| --- | --- | --- |
| Postgres | run、审批、检查点、Store、策略元数据 | 事务、备份、租户隔离、PITR |
| 对象存储 | 工件、网页快照、报告、上传文件 | 加密、生命周期、签名 URL |
| 向量库/搜索 | 知识库与记忆索引 | 元数据过滤、ACL、重建与版本 |
| 事件总线/队列 | 任务投递、事件分发 | 至少一次语义、死信、幂等消费 |
| KMS/密钥管理 | 模型与工具密钥 | 轮换、访问审计、最小权限 |

### 观测与评测

- 所有组件使用统一 trace context，接到 OTel 或 LangSmith。
- 指标与日志按租户、Agent 版本、模型与工具聚合。
- 评测离线跑回归，线上做抽样与用户反馈，再反哺回归集。
- 成本按 run 归属到租户与场景，形成单位成功任务成本。

## 分阶段演进

不要第一天就建完整平台。

| 阶段 | 适用规模 | 架构 | 关键补齐 |
| --- | --- | --- | --- |
| P0 单体 Agent 应用 | 1 个团队、1 到 3 个场景 | 一个服务 + SQLite/Postgres + 一个 Worker | 循环、工具、审批、trace、基础评测 |
| P1 服务化 | 多个场景、需要队列与恢复 | API/Worker 分离、队列、Postgres 检查点、事件流 | 幂等、取消、预算、错误处理、回归集 |
| P2 平台化 | 多团队复用 | Model/Tool Gateway、Registry、Sandbox Pool、策略中心 | 租户、配额、版本、审计、成本核算 |
| P3 企业治理 | 多租户、合规、跨地域 | 控制面/数据面分离、多区域、策略即代码、审批中心 | 数据驻留、保留策略、DPIA、供应商风险、灾备 |

很多团队应该停在 P1，先把三个场景真正跑稳。过早建设 P2 的代价是复杂度吞掉迭代速度。

## 选型：每个组件都可以替换

对每个组件问三个问题：

1. 这是我们的差异化能力吗？是则自建或深度定制，否则优先成熟方案。
2. 失败时会怎样？核心路径（权限、幂等、恢复、审计）应尽量自控。
3. 退出成本是什么？数据与协议是否可导出，接口是否开放？

选型罗盘可以帮助你判断从哪个阶段开始：

<!-- lab:framework-picker -->

## 多租户设计

多租户是架构题里的常客。至少决定下面几件事：

- **身份与隔离**：租户 ID 是否进入每个表、每个索引、每个缓存 key、每个队列消息与每个 trace？
- **凭证**：每个租户的模型/工具凭证是独立还是共享？共享账号如何归属与限流？
- **数据**：逻辑隔离（行级 tenant_id）还是物理隔离（独立库/桶）？取决于合规与规模。
- **检索**：向量检索必须带租户过滤，缓存键和 embedding 也不得跨租户复用。
- **审批**：审批人必须是该租户内有权用户，不能给其他租户的审批票据执行。
- **配额**：模型 token、工具调用、沙箱时长、并发 run 分别限额与告警。
- **审计与删除**：租户数据导出、删除、保留策略与法律保留（legal hold）。

## 可靠性设计

- 队列至少一次，所有副作用工具幂等。
- Run 与 thread 状态分开；同一线程同一时刻只允许一个 run（或定义冲突策略）。
- 审批服务独立，有超时、撤销、幂等与重启恢复。
- 检查点存储定期备份与恢复演练。
- Worker 启动扫描未完成 run；不确定外部动作先对账。
- 依赖故障有熔断与降级；高风险动作没有“自动重试”。
- 取消传播到模型请求、工具执行与沙箱。

## 组织分工

架构不只是技术。一个可运营的平台需要明确所有权：

- **平台团队**：Harness 运行时、Gateway、Sandbox Pool、Queue、观测与发布工具。
- **产品/场景团队**：Prompt/Skills、工具实现、业务权限与评测集、用户体验。
- **安全与合规**：策略框架、审批红线、红队、数据分级、审计与事件响应。
- **数据/知识团队**：文档管道、ACL 同步、质量评测与更新。

没有清晰所有权，工具与记忆会变成“大家都在写，没人能负责”的黑箱。

:::interview “设计一个企业 Agent 平台，你会先画什么？”
先画控制面与数据面，再画一条从 API Gateway → Run Orchestrator → Agent Worker → Model Gateway/Tool Gateway → Sandbox 的主链路，以及状态、观测与审批三条支撑线。然后说明阶段演进：第一版单体服务，第二版服务化，第三版平台化。最后讲三个横切关注点：多租户隔离、幂等恢复、成本与评测。这样的回答既完整又有取舍。
:::

## 常见反模式

- 一开始就上微服务与消息总线，结果 Demo 也跑不顺。
- 把业务工具直接写进 Worker，绕过 Tool Gateway 与策略。
- 模型密钥下发到每个 Worker 或沙箱。
- 控制面与数据面共用一套数据库账号。
- 有 trace 但没有评测；有评测但样本不代表真实任务。
- 多租户用“约定”隔离，没有强制 tenant_id 条件。
- 为每个租户复制整套平台，运维成本爆炸。
- 没有退出策略，关键状态无法导出。

## 延伸阅读

- [LangChain：Going to production](https://docs.langchain.com/oss/python/langchain/going-to-production)
- [OpenWorker：Web deployment](https://github.com/andrewyng/openworker/blob/main/docs/harness/guides/server.md)
- [Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- [Microsoft：Azure Well-Architected Framework](https://learn.microsoft.com/en-us/azure/well-architected/)
