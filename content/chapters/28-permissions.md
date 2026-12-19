权限做对，Agent 才可能进入真实业务。但“权限”常被简化成在工具里写一个 `if user.role == "admin"`，这远远不够。生产系统需要回答：谁在什么上下文下，对哪个资源，以什么方式，可以执行哪个动作，以及这个决定如何被记录和审计。

## 先分清身份与授权

- **认证（AuthN）**：你是谁？通过登录、OAuth、mTLS、服务身份确认。
- **授权（AuthZ）**：你能做什么？根据主体属性、资源属性、动作与上下文做决定。
- **代理与委托**：Agent 是代表用户、代表系统，还是代表某个服务？三种身份权限不同，不能混用。

一个常见的错误，是 Agent 使用一个“超级服务账号”访问所有数据，然后把用户身份塞进模型提示里，让模型自己判断该看谁的订单。正确做法是：**运行时的可信上下文持有身份，工具与数据层强制按该身份过滤。**

```text
principal = {
  user_id: "u_42",
  tenant_id: "t_7",
  scopes: ["orders:read", "refund:request"],
  roles: ["support_agent"],
  delegating_user: "u_42",
  session_id: "sess_9",
  expires_at: "..."
}
```

这个 principal 由认证与网关生成，不经过模型，也不能被模型修改。

## 四类权限模型

| 模型 | 依据 | 优点 | 局限 | 例子 |
| --- | --- | --- | --- | --- |
| RBAC | 角色 | 简单、易理解 | 细粒度不足，角色爆炸 | 管理员、客服、只读 |
| ABAC | 属性（主体、资源、环境） | 灵活，可表达条件 | 策略设计复杂，需测试 | 只能退本部门订单，金额小于 500 |
| ReBAC | 主体与资源关系 | 适合共享、协作、层级 | 需要关系存储与一致性 | 用户是项目成员，可读项目文件 |
| 能力/委托 | 短期、范围受限的令牌 | 可撤销、最小权限 | 需要签发与验证体系 | 只允许调用某订单的一次退款 |

企业系统往往组合使用：RBAC 给基础角色，ABAC 加条件，ReBAC 管理共享资源，short-lived capabilities 约束单次执行。

## 策略引擎与执行点

概念上有两个角色：

- **PDP（Policy Decision Point）**：根据策略与上下文返回 allow / deny / ask。
- **PEP（Policy Enforcement Point）**：在真正执行前强制拦截。

Agent 系统里，PEP 可以在三个位置：

1. Harness 的 `before_tool` 或 Middleware 中，拦截工具调用。
2. 工具与 API 网关中，做资源级校验。
3. 数据层或沙箱中，作为最后一道强制边界。

只有 PDP 没有 PEP，是“建议”；只在 Prompt 里写策略，是“愿望”。面试里要能指出每类动作的 PEP 在哪里。

## 策略即代码

策略应该像代码一样版本化、测试、审查与部署。一个简化的决策函数：

```ts
type Risk = "low" | "medium" | "high" | "critical";
type Decision = "allow" | "ask" | "deny";

type ActionContext = {
  principal: {
    userId: string;
    tenantId: string;
    scopes: string[];
    roles: string[];
  };
  tool: string;
  args: Record<string, unknown>;
  resource?: { type: string; id: string; ownerTenantId?: string };
  risk: Risk;
  reversible: boolean;
  environment: "dev" | "staging" | "prod";
};

export function authorize(action: ActionContext): Decision {
  const { principal, resource } = action;

  // 1. 跨租户访问永远拒绝
  if (resource?.ownerTenantId && resource.ownerTenantId !== principal.tenantId) {
    return "deny";
  }

  // 2. 工具级 scope
  const requiredScope = `${action.tool}:execute`;
  if (!principal.scopes.includes(requiredScope) && !principal.roles.includes("admin")) {
    return "deny";
  }

  // 3. 不可逆 / 高风险动作永远需要人批准
  if (action.risk === "critical" || !action.reversible) {
    return "ask";
  }

  // 4. 中风险动作在自动模式下按环境与额度决定
  if (action.risk === "high") {
    return "ask";
  }

  // 5. 可逆的中风险动作，根据策略自动放行
  if (action.risk === "medium" && action.environment === "prod") {
    return action.tool === "write_file" ? "ask" : "allow";
  }

  return "allow";
}
```

真实策略会比这复杂得多，但结构应该相似：先做硬拒绝，再按风险、可逆性、环境与权限决定。策略测试要覆盖跨租户、缺失 scope、角色提升、资源归属、过期令牌、审批绕过等用例。

## 风险分级与审批分层

不是所有动作都值得打扰用户。过度审批会让用户疲劳，最终一键“全部允许”，安全反而下降。

一个常见的分级：

| 级别 | 例子 | 默认处理 | 需要展示 |
| --- | --- | --- | --- |
| 只读、可公开 | 查公开文档 | 自动允许 + 日志 | 数据来源 |
| 只读、私有 | 查本人订单 | 自动允许 + 审计 | 资源范围 |
| 可逆写入 | 改标题、保存草稿 | 低风险自动，中风险询问 | 变更内容与撤销 |
| 不可逆或高影响 | 退款、发邮件、删除 | 逐次审批 | 参数、影响、是否包含敏感数据 |
| 硬红线 | 读取密钥、跨租户、提权到管理员 | 永远拒绝/升级 | 拒绝原因与申诉渠道 |

审批模式也可以升级：

- **逐次审批**：默认，最安全，但打扰。
- **会话授权**：用户允许本次任务内的某类只读操作，过期失效。
- **standing rule**：用户明确配置的持久规则，例如“移动机密文件到 Confidential 前始终问我”。
- **自动模式 + 审查者**：低风险自动放行，高风险或审查者不确定的动作升级给人。注意审查者模型也只是概率判断，不能代替硬规则。

课程里的 Guardrails 体现了这一思路：`.env` 读取是硬拒绝，机密移动是逐次审批。不是所有风险都走同一通道。

## 令牌与委托

Agent 调用工具时，最好使用短期、范围受限的令牌，而不是长期共享密钥。

```text
用户会话 token
  -> 网关换取 delegation token（只含本次任务所需 scope，5 分钟过期）
  -> 工具使用 delegation token 调用下游 API
  -> 下游校验 token、主体、租户与资源归属
```

要点：

- **scope 最小化**：一个任务只需要 `orders:read` 与 `refund:create`，不需要全量 `orders:*`。
- **资源级限制**：能退这一单，不代表能退所有单；在业务层校验资源归属。
- **短过期与可撤销**：任务结束或用户退出后尽快失效。
- **受众限制**：令牌只能用于指定服务，不能被拿去调用其他 API。
- **不要在模型上下文里传递令牌**：令牌由工具执行层获取。
- **第三方 MCP 工具**：避免给它通用用户令牌；使用代理、按调用签发最小权限凭证。

## 策略不能替代数据层隔离

案例：一个客服 Agent 通过工具查询订单，策略层校验了 `order_id` 属于当前用户。但如果工具实现只是执行 `SELECT * FROM orders WHERE id = ?`，没有带 `tenant_id` 和 `user_id`，仍可能因为逻辑错误或越权参数泄漏。纵深防御要求：

- 工具层的查询本身带用户/租户条件。
- 数据库权限按服务与租户限制。
- 返回结果做字段级裁剪，不把内部备注、其他用户信息、支付密钥返回。
- 缓存、日志、错误信息同样遵守隔离。

“授权检查”要在每个访问路径上重复，而不是只在入口做一次。

## 审批的工程语义

审批不是弹窗那么简单。一个可靠的审批系统需要：

- **绑定动作**：审批记录包含工具名、参数哈希、主体、资源与过期时间。
- **不可伪造**：审批来自真实用户会话，API 鉴权确认该用户有权批准；模型不能生成审批结果。
- **一次性**：批准只对这次调用有效；参数变化需要重新批准。
- **幂等**：重复提交同一审批不会多次执行，返回相同结果。
- **可撤销/超时**：超时自动拒绝或取消任务；用户可撤销尚未执行的批准。
- **与执行隔离**：审批服务不能直接执行工具；执行由受控 Worker 在检查后完成。
- **审计**：记录谁批准、何时、看到什么信息、最终执行结果。

一个实用的审计事件：

```json
{
  "event": "approval.granted",
  "approval_id": "apr_104",
  "run_id": "run_55",
  "principal": { "user_id": "u_42", "tenant_id": "t_7" },
  "tool": "move_file",
  "args_hash": "sha256:7d3a...",
  "policy": "confidential_move",
  "risk": "high",
  "decided_at": "2026-12-19T14:32:00+08:00",
  "expires_at": "2026-12-19T14:37:00+08:00"
}
```

## Permission Lab：同一调用，三种命运

<!-- lab:permission -->

## 常见反模式

- **把 `user_id` 作为模型参数传给工具**：模型可以伪造，应该从可信上下文获取。
- **在系统提示里写“不能访问其他租户”**：不构成边界。
- **用长期共享 API Key 作为所有用户的工具凭证**：无法归属、无法撤销、泄漏面巨大。
- **审批只问“是否允许”，不展示参数**：用户无法做出知情决定。
- **一个审批永久放行同类操作**：一次同意被扩大成永久授权。
- **审批权限与执行权限不分离**：被攻破的审批页面可直接触发工具。
- **只检查入口权限**：数据查询、缓存、文件工具和异步任务仍可能越权。
- **对高风险动作使用模型自动审批**：模型的判断不是用户的授权。

:::interview “如何为 Agent 设计一个审批系统？”
从风险分级开始：硬拒绝、逐次审批、会话授权、自动放行。然后讲审批对象：绑定工具、参数、资源、主体、过期时间与参数哈希；审批来自真实用户且一次性；执行前再次校验；重复提交幂等；撤销与超时；最后是审计与用户界面。补充：审批不替代沙箱与最小权限，它只是治理层的一环。
:::

## 延伸阅读

- [OWASP：Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [Open Policy Agent](https://www.openpolicyagent.org/docs/latest/)
- [OpenWorker：Approvals 与 sessions](https://github.com/andrewyng/openworker/blob/main/docs/harness/guides/sessions.md)
- [Deep Agents：Filesystem permissions](https://docs.langchain.com/oss/python/deepagents/permissions)
