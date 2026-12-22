Agent 能跑起来，不代表团队能把它做成平台。平台要同时服务多个租户、多个 Agent 版本、多种工具与 MCP Server，还要让每个 Run 可排队、可审批、可恢复、可计费。把这些责任塞进一个 FastAPI 路由里，代码会先于业务失控。

这一章补齐“Agent 平台后端”的工程面：Python 异步服务、PostgreSQL 数据模型、Celery 与 Redis 的任务语义、多租户隔离，以及技能 / 工具 / MCP 的插件化装配。这些内容不在模型里，却决定了 Agent 能不能进入企业环境。

## 平台的三层职责

先把“平台”拆开，不要把所有逻辑写在一个进程：

| 层 | 负责什么 | 典型组件 |
| --- | --- | --- |
| 控制面 | 租户、用户、Agent 版本、工具注册、权限、配额、审计 | FastAPI + PostgreSQL |
| 数据面 | Run、Thread、事件流、检查点、审批、计费与用量 | PostgreSQL + Redis |
| 执行面 | 调用模型、执行工具、运行沙箱、消费队列 | Worker + Agent Runtime |

一个最小但正确的链路：

```text
浏览器 / 桌面端 / OpenAPI 调用方
  -> API Gateway 或 BFF（认证、租户上下文、限流）
  -> 控制面 API（FastAPI）：创建 Run、登记审批、查询状态
  -> Outbox -> 队列（Celery / Redis）
  -> Worker：领取租约、恢复检查点、执行 Agent 循环
  -> PostgreSQL：Run 状态、检查点、事件、审批、审计
  -> Redis Pub/Sub / Streams：把新事件推给 SSE 连接
  -> 可观测性：Trace、指标、成本
```

API 进程只做短事务与鉴权，长任务交给 Worker；Worker 不保存权威状态，随时可以被替换。**PostgreSQL 是状态的真相源，队列只负责“提醒有人来做”。** 这条原则会在后面的幂等、恢复与对账里反复用到。

## FastAPI：异步边界与事务

FastAPI 很容易写出“看起来异步、实际阻塞”的服务。几条纪律：

- 异步路由里不要调用同步数据库驱动、同步 HTTP 客户端或 CPU 密集型解析；要么换异步客户端，要么显式放进线程池。
- 请求级依赖注入负责鉴权、数据库会话与租户上下文；不要用全局变量保存当前用户。
- 用 `lifespan` 管理连接池、Redis、HTTP Client 与后台任务，不要在每个请求里新建连接。
- Pydantic 模型定义 API 契约；领域模型与 ORM 模型不要直接暴露给调用方。
- 写操作必须明确事务边界，失败要回滚；对外接口做幂等。

一个创建 Run 的接口骨架：

```python
from typing import Annotated
from fastapi import APIRouter, Depends, Header, status
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/v1")


@router.post("/runs", status_code=status.HTTP_202_ACCEPTED)
async def create_run(
    body: CreateRunRequest,
    idempotency_key: Annotated[str, Header(alias="Idempotency-Key")],
    principal: Annotated[Principal, Depends(get_principal)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> RunAccepted:
    # 当前用户和租户只来自认证上下文，绝不从 body 里取
    run, created = await run_service.create_or_get(
        session,
        tenant_id=principal.tenant_id,
        user_id=principal.user_id,
        agent_id=body.agent_id,
        input=body.input,
        idempotency_key=idempotency_key,
    )
    # 同一个事务里写 run 与 outbox，避免“数据库成功、队列丢失”
    await audit_service.record(
        session,
        tenant_id=principal.tenant_id,
        actor_id=principal.user_id,
        action="run.created",
        resource_id=run.id,
    )
    await session.commit()
    return RunAccepted(run_id=run.id, status=run.status, created=created)
```

### 不要直接“先写库、再入队”

这是平台后端最常见的双写问题：数据库提交成功，但入队失败，Run 永远卡在 `queued`；或者入队成功，但事务回滚，Worker 领取到一个不存在的 Run。

推荐 **Outbox 模式**：

1. 业务事务里写 `runs`，同时写一条 `outbox` 记录（类型、聚合 ID、载荷、创建时间）。
2. 事务提交后，一个派发器轮询 outbox，把任务发送到队列，成功后标记已发送。
3. 派发失败可以重试；Worker 侧仍然需要幂等，因为队列与派发器都可能重复投递。

```sql
-- 同一个事务内写入
INSERT INTO outbox (id, tenant_id, kind, aggregate_id, payload)
VALUES (:id, :tenant_id, 'run.execute', :run_id, :payload);
```

索赔时用 `SELECT ... FOR UPDATE SKIP LOCKED`，允许多个派发器并行工作而不重复抢占同一条记录。别忘了清理已发送的旧记录，否则 outbox 会变成新的日志表。

## PostgreSQL：Run 是核心聚合

平台的数据模型可以围绕几个聚合设计：

| 表 | 关键字段 | 说明 |
| --- | --- | --- |
| `tenants` / `users` | id、配额、状态 | 租户与成员关系 |
| `agents` / `agent_versions` | agent_id、version、配置快照 | 发布后的 Agent 配置不可原地修改 |
| `plugins` / `plugin_versions` | kind、manifest、签名、状态 | skill / tool / mcp 三类扩展 |
| `threads` | thread_id、tenant_id、user_id | 会话，保存消息元数据 |
| `runs` | run_id、thread_id、status、next_seq、version | 一次执行的状态机 |
| `run_events` | run_id、seq、type、payload、created_at | 可重放的事件流 |
| `checkpoints` | run_id、step、state、version | 执行恢复点 |
| `approvals` | approval_id、run_id、tool_call_id、args_hash、status | 审批与参数绑定 |
| `tool_invocations` | run_id、tool、args_hash、idempotency_key、status | 副作用调用与对账依据 |
| `usage_ledger` | tenant_id、run_id、model、tokens、cost | 成本账本 |

几个关键设计：

- **Run 有版本号**。状态迁移用乐观锁：`UPDATE runs SET status=:next, version=version+1 WHERE id=:id AND version=:expected`。并发审批、取消与 Worker 完成同时发生时，只有一个迁移成功。
- **事件序号每 Run 单调递增**。不要用时间戳排序；时间戳回拨或同毫秒都会破坏重放。`next_seq` 与插入事件在同一事务里完成。
- **Agent 配置快照冻结**。Run 开始时记录 agent 版本、工具版本、MCP Server 版本与技能哈希，重现问题时才能知道当时到底用了什么。
- **索引跟着查询走**：`(tenant_id, status, created_at)` 支持列表与清理；`(run_id, seq)` 唯一约束保证事件不重复。
- **敏感数据分层**。密钥只存引用，实际值放 KMS / Vault / 云密钥服务；日志与事件里只出现引用或脱敏摘要。

## 多租户：默认拒绝，层层兜底

多租户不是给每张表加个 `tenant_id` 就结束。至少做四层：

1. **认证上下文**：网关或认证依赖从令牌解析 `tenant_id`，写进请求上下文。请求体里的 `tenant_id` 一律忽略。
2. **查询约束**：所有仓储方法强制接收租户 ID，组合唯一键和索引都带 `tenant_id`。代码审查把“漏掉租户条件”当作安全缺陷。
3. **数据库兜底**：PostgreSQL 行级安全（RLS）作为第二道边界，即使某条查询漏了条件也不会跨租户。

```sql
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY runs_tenant_isolation ON runs
  USING (tenant_id = current_setting('app.tenant_id')::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);
```

每个事务开始时设置 `SET LOCAL app.tenant_id = ...`，连接归还连接池前重置。表的所有者或带 `BYPASSRLS` 的角色会绕过策略，应用连接要使用受限角色；连接池（如 PgBouncer 事务模式）下的会话变量行为也要测试。

4. **周边资源隔离**：对象存储按租户前缀；队列按租户分片或公平调度；缓存键带租户；导出、日志、指标查询都按租户授权。密钥轮换、删除租户的数据与审计记录也要有流程。

:::pitfall “租户 ID 来自请求参数”
只要有一个接口从 query 或 body 读取 `tenant_id`，越权就只是改一个参数的事。租户与用户身份只能来自已验签的令牌；内部服务之间用短期、范围受限的令牌，并且每个下游接口都重新校验。
:::

## Celery 与 Redis：至少一次投递下的正确性

Celery + Redis 是常见起点，但要理解它的语义：

- 队列通常是 **至少一次投递**。Worker 领取任务后崩溃，任务可能被重新投递。
- 任务参数里只放 ID 与小载荷，大输入从数据库读取，避免消息膨胀。
- 设置 `acks_late=True`、`task_reject_on_worker_lost=True`，配合 Worker 的可见性超时或租赁机制。
- 区分可重试错误（超时、429、5xx）与不可重试错误（参数非法、权限拒绝、内容违规）；重试要退避、要设上限，最后进入死信并告警。
- 用 `run_id` 作为任务幂等键；重复投递时先检查 Run 状态，已经完成或正在被其他 Worker 执行就直接返回。
- Redis 作为 Broker 时要配置持久化与淘汰策略；不要把 Redis 当成唯一的任务状态存储。

一个领取执行租约的 Worker 骨架：

```python
@celery_app.task(
    bind=True,
    acks_late=True,
    reject_on_worker_lost=True,
    max_retries=5,
    autoretry_for=(RetryableError,),
    retry_backoff=True,
    retry_jitter=True,
)
def execute_run(self, run_id: str) -> None:
    lease = lease_store.try_claim(run_id, worker_id=WORKER_ID, ttl_seconds=120)
    if lease is None:
        return  # 已被别的 Worker 领取或已经结束，任务重复投递是正常的
    try:
        while True:
            run = run_store.get(run_id)
            if run.status in TERMINAL_STATES:
                return
            step_result = runtime.step(run_id)  # 读取检查点，执行一步，再写检查点
            if step_result.waits_for_approval:
                run_store.mark_waiting_approval(run_id, step_result.approval)
                return  # 审批通过后由新任务继续，不占用 Worker
            if step_result.done:
                run_store.finish(run_id, step_result.output)
                return
            lease_store.renew(lease)  # 长步骤要续约，不能等 TTL 过期
    finally:
        lease_store.release(lease)
```

租赁机制还可以兜底“Worker 崩溃后 Run 永远 running”的问题：后台巡检扫描租约过期的 Run，确认没有活跃 Worker 后重新入队。巡检只负责重新排队，真正的安全仍来自检查点与工具幂等。

**任务取消**同样要走状态机：先在数据库里写 `cancel_requested`，Worker 在每个步骤边界检查；正在执行的模型请求与工具需要取消令牌；已经发出的副作用调用记录结果，进入对账而不是假装没发生。

## 插件装配：技能、工具与 MCP

Agent 平台要把三类扩展统一管理，但它们的本质不同：

| 类型 | 本质 | 例子 | 主要风险 |
| --- | --- | --- | --- |
| Skill | 提示、流程与资源包 | 退款处理 SOP、报告模板 | 内容误导、版本漂移 |
| Tool | 可执行代码或 HTTP 能力 | 查订单、发邮件、写文件 | 权限、注入、副作用 |
| MCP Server | 外部协议服务 | 数据库、浏览器、知识库 | 供应链、工具投毒、凭证 |

统一的插件清单可以长这样：

```yaml
id: order.refund
version: 2.3.0
kind: tool
entrypoint: "order_tools.refund:refund_order"
schema:
  type: object
  properties:
    order_id: { type: string }
    amount: { type: number, minimum: 0 }
  required: [order_id, amount]
permissions: ["orders:read", "refunds:write"]
secrets: ["payment_api_token"]
network:
  allow: ["payments.internal.example"]
limits:
  timeout_seconds: 20
  max_concurrency: 5
signature: "sha256:..."
```

装配流程要解决的是“**这次 Run 用到的到底是哪些版本**”：

1. **安装时校验**：清单合法性、依赖版本、签名来源、所需的权限声明。
2. **租户授权**：租户管理员启用插件并同意权限；普通 Agent 作者只能从已授权集合里选择。
3. **Agent 发布时冻结**：把解析后的依赖图写入 `agent_versions`，包含每个插件版本与技能哈希。
4. **Run 启动时快照**：如果运行期间插件升级，正在运行的 Run 仍使用快照版本，避免中途行为漂移。
5. **执行时最小化**：给工具进程注入的凭证只覆盖其声明的权限，网络出口按声明限制，超时与并发都有限制。

插件一旦能执行任意代码，就必须被视为不可信代码：隔离进程、限制文件系统与网络、用独立身份运行、禁止读取平台密钥。对于只提供提示的 Skill，也要做来源审核与版本固定，因为它能改变模型的行为，甚至包含隐藏指令。

MCP 的接入需要在平台侧做连接管理：

- **命名空间**：工具名变成 `mcp:<server_id>:<tool>`，避免不同 Server 同名工具冲突。
- **Schema 固定**：缓存并展示工具 Schema；Server 升级后 Schema 变化要重新审批，防止“工具漂移”。
- **连接隔离**：每个租户的 MCP Server 连接与凭证独立，不跨租户复用会话。
- **权限取交集**：用户已有 Scope ∩ Agent 被授予的插件权限 ∩ 租户策略，三者取交集，而不是任一满足。

## 优雅关闭、扩缩容与配额

- API 进程无状态，可水平扩展；Session 与短期缓存放 Redis/PostgreSQL。
- Worker 收到 `SIGTERM` 后停止领取新任务，完成当前步骤或写回检查点再退出；Kubernetes 的 `terminationGracePeriodSeconds` 要大于单步最坏耗时。
- 队列积压看 **排队时间** 而不是只看长度；按租户做公平调度，防止一个大租户占满 Worker。
- 配额至少包括：并发 Run、每分钟创建数、每 Run token/步数上限、每日用量。配额检查在创建 Run 与调用模型前各做一次，横行发生时记得回滚配额。

:::insight 平台化的判断标准
如果新增一个业务 Agent 需要改平台代码，说明平台抽象还不够；如果新增一个工具需要重新部署整个后端，说明插件机制还不够。好的平台让业务团队只写配置与插件，同时把权限、恢复与计费留在一处统一治理。
:::

## 小团队的最小实现

不必一开始就微服务。一个务实的起点：

- 一个 FastAPI 服务（控制面 API）+ 一个 Worker 进程 + PostgreSQL + Redis。
- Run 状态、事件、审批、检查点都在 PostgreSQL；Redis 做队列与通知。
- 先把“幂等创建 Run、Outbox 派发、租约执行、取消、审批恢复”做对，再拆服务。
- 等队列积压或发布频率成为瓶颈，再拆出独立的调度器、事件服务与插件执行器。

## 上线前检查清单

- 所有写接口都支持幂等键，Run 创建、审批决定、取消都能重复调用。
- Outbox 与业务数据同事务；派发器可重试；Worker 对重复投递幂等。
- 租户身份只来自认证上下文；数据库有 RLS 或等价兜底；跨租户测试为零例通过。
- 插件安装、授权、冻结、执行四道关口完整；插件版本快照写入 Run。
- 长任务有租约、心跳、巡检与优雅关闭；取消能传播到模型与工具。
- 配额、用量账本、审计日志与密钥引用齐全，日志中无密钥。

:::practice 给平台补齐“可恢复的 Run”
用 FastAPI + SQLAlchemy + Celery 搭一个最小运行服务：创建 Run 写 outbox，Worker 领取租约并执行三步模拟任务，每步写检查点，支持取消与审批。故意在第二步后杀掉 Worker，验证重启后不会重复执行第一步的副作用。
:::

:::interview 如何设计一个多租户 Agent 平台？
从控制面、数据面、执行面三层回答：FastAPI 负责鉴权、版本、配额与短事务；PostgreSQL 存 Run、事件、检查点、审批与用量；Worker 通过队列执行并可恢复。然后强调四个边界：租户来自令牌、PostgreSQL RLS 兜底、插件权限取交集、凭证不进入模型与插件。最后补上幂等键、outbox、租约与审计，这比罗列框架更能体现平台能力。
:::

## 延伸阅读

- [FastAPI：Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/)
- [SQLAlchemy：asyncio Extension](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)
- [Celery：Task Acknowledgment](https://docs.celeryq.dev/en/stable/userguide/tasks.html#task-acknowledgment)
- [PostgreSQL：Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [Microsoft Azure Architecture Center：Transactional Outbox](https://learn.microsoft.com/en-us/azure/architecture/best-practices/transactional-outbox-pattern)
