桌面端最容易低估的是“交付之后”的工程：本地数据怎么存、断网后怎么同步、装到用户机器上怎么证明没被篡改、升级失败怎么回滚、崩溃了怎么定位。这些工作不在功能清单里，却直接决定客户端能不能长期稳定地运行在用户的 Windows 与 macOS 上。

这一章接续桌面架构，讲本地数据与离线同步，以及打包、签名公证、自动更新、灰度发布与崩溃监控。

## 本地数据分层

先决定每类数据放在哪里，避免把 IndexedDB、SQLite 与云端各存一份互相冲突的真相。

| 数据 | 建议存储 | 原因 |
| --- | --- | --- |
| 账号令牌、刷新令牌、本地 MCP 密钥 | 系统密钥链 / `safeStorage` 加密 | 不落明文，不进 renderer |
| 会话、消息、Run、事件、检查点缓存 | 主进程 SQLite | 事务、查询、迁移、离线可用 |
| 待同步操作（outbox）、同步游标 | SQLite | 与业务数据同事务写入 |
| 界面草稿、滚动位置、临时 UI 状态 | IndexedDB / localStorage | 只属于界面，丢了可重建 |
| 附件、模型缓存、日志大文件 | 文件系统目录，数据库存引用 | 避免把大 BLOB 塞进 SQLite |
| 服务端权威状态 | 云端数据库 | 客户端缓存，不篡改服务端事实 |

核心原则：**本地 SQLite 是客户端缓存与离线队列，不是服务端的替代数据库**。Run 的终态、审批决定、租户权限最终以服务端为准；本地缓存用来即时展示、断网续用与减少等待。

## SQLite：主进程独占写入

本地数据库由主进程（或独立 utility）独占写入，renderer 通过 IPC 读写，避免多进程同时写导致锁竞争与状态分裂。

```ts
import Database from "better-sqlite3";

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("synchronous = NORMAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");
```

关键实践：

- **迁移**：用 `PRAGMA user_version` 或迁移表管理版本；每次启动按顺序事务执行迁移；新版本写入后旧版本客户端读不了时要有明确提示，不要静默损坏数据。
- **事务**：一条用户消息与对应 outbox 记录必须在同一事务里写入；批量写入用事务包裹。
- **索引**：按 `(thread_id, created_at)`、`(status, updated_at)` 建索引；全文搜索可用 FTS5，但注意内容脱敏与重建。
- **生命周期**：设置消息与事件缓存上限，定期清理旧日志；退出前 checkpoint WAL；备份可用 `VACUUM INTO`，恢复前做完整性检查。
- **大对象**：附件、网页快照、模型输出原文放文件系统，用内容哈希或路径引用；数据库只存元数据。

一个最小 schema：

```sql
CREATE TABLE threads (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  title TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE runs (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  status TEXT NOT NULL,
  last_seq INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE outbox (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  sent_at INTEGER
);

CREATE TABLE sync_state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

### 加密存储

- **磁盘加密**：先依赖操作系统全盘加密作为基础，但不要假设每个用户都开启。
- **数据库加密**：敏感场景使用 SQLCipher 等 SQLite 加密实现；密钥不能硬编码，放在系统密钥链，启动时解出并只保留在内存中。
- **字段级加密**：对消息、凭据引用等敏感字段使用成熟的 AEAD 库（如 libsodium / Node crypto 的 AES-256-GCM），配上随机 nonce 与认证标签；不要自己设计加密格式。
- **safeStorage 的边界**：它把字符串交给操作系统密钥服务加密，Electron 文档也提示在 Linux 上可能退化为较弱的后端；使用前检查 `safeStorage.isEncryptionAvailable()`，不可用时提示用户而不是静默降级。它适合加密小段密钥材料，不适合替代数据库加密。
- **密钥轮换与注销**：换机、退出登录、切换租户都要清理本地令牌与解密密钥；按企业策略决定是否保留缓存数据。

## IndexedDB 与渲染进程

Render 进程里的 IndexedDB 适合：

- 未发送的输入草稿、附件缩略图、界面偏好；
- 不需要跨设备一致、可丢弃的缓存；
- Service Worker / 离线壳相关的资源缓存（如使用）。

不适合：长期保存访问令牌、作为会话的唯一存储、与 SQLite 双写同一业务实体。浏览器存储可能被清理、受配额限制，也要处理 `QuotaExceededError` 与版本升级失败。需要持久化时调用 `navigator.storage.persist()`，但不要依赖它一定成功。

## 离线队列与增量同步

桌面端经常在断网、切网、休眠唤醒后继续工作，离线能力要按“本地先行、服务端确认”设计。

### Outbox：先记录意图，再可靠发送

用户在离线时发送消息或提交审批：

1. 在一个 SQLite 事务里写入本地消息（状态 `pending`）和 outbox 记录，带客户端生成的 ID 与幂等键。
2. UI 立即显示乐观状态；发送成功并收到服务端确认后更新为已确认。
3. 同步器按顺序发送 outbox，遇到可重试错误退避（指数退避 + 抖动），不可重试错误标记失败并提示用户。
4. 服务端用幂等键去重；客户端收到重复响应也按业务 ID 合并。

```ts
const sendMessage = db.transaction((input: { threadId: string; text: string }) => {
  const messageId = crypto.randomUUID();
  const now = Date.now();
  db.prepare(
    "INSERT INTO messages (id, thread_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)",
  ).run(messageId, input.threadId, input.text, now);
  db.prepare(
    "INSERT INTO outbox (id, kind, payload, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    crypto.randomUUID(),
    "message.send",
    JSON.stringify({ messageId, threadId: input.threadId, text: input.text }),
    `msg:${messageId}`,
    now,
  );
});
```

### 增量拉取与冲突处理

- **游标拉取**：服务端提供 `GET /sync?cursor=...`，按单调递增的游标或 `(updated_at, id)` 返回增量变更与下一个游标；客户端持久化游标，断点续拉。
- **删除与墓碑**：硬删除会让离线客户端“复活”旧数据，需要墓碑记录或删除日志；同步完成后再按保留策略清理。
- **全量重建**：游标过期或本地版本过旧时要求全量快照，而不是无限补历史；全量重建期间保持本地可读。
- **冲突策略**：会话与 Run 状态以服务端为准；本地草稿、窗口布局以本地为准；对并发编辑的业务字段定义明确规则（如服务端版本号 + 冲突提示），不要静默覆盖。
- **租户与账号隔离**：本地数据库按账号/租户分区（独立文件或强制 `tenant_id` 条件）；切换租户时切换库与游标；退出登录按策略清除敏感缓存与密钥。

## 流式体验在桌面端的落点

接口与 Web 端相同：主进程订阅上游事件流，按游标续传，合并增量后批量转发；renderer 做增量 Markdown、虚拟列表与滚动锚点。桌面端额外需要：

- 关闭窗口后任务继续，系统通知提示“等待审批”或“任务完成”。
- 休眠唤醒后检测长时间断线，优先拉快照再续流。
- 本地先缓存事件，重启后可恢复未读部分；展示“上次同步时间”。
- 审批卡在离线时不能假装已通过，必须明确等待联网确认。

## 打包：从源码到可安装产物

常用工具是 `electron-builder`（也可选 Electron Forge）。打包之前先解决三类问题：

1. **依赖边界**：哪些是运行时依赖、哪些应打进 asar；原生模块（SQLite、加密库）必须针对 Electron 的 Node ABI 重建，不能直接把开发机上的二进制打进安装包。
2. **平台与架构**：macOS 同时发布 Apple Silicon 与 Intel，或使用 universal 包；Windows 提供 x64，按需提供 arm64。不同平台的构建最好在对应系统或 CI runner 上完成。
3. **产物可校验**：构建可复现、记录 commit 与依赖锁文件、生成校验和；签名与公证在流水线中自动完成。

一个简化的 `electron-builder` 配置：

```yaml
appId: com.example.agent-desktop
productName: Agent Desktop
files:
  - dist/**/*
  - package.json
extraResources:
  - from: mcp-servers
    to: mcp-servers
mac:
  category: public.app-category.productivity
  hardenedRuntime: true
  entitlements: build/entitlements.mac.plist
  target:
    - target: dmg
      arch: [arm64, x64]
    - target: zip
      arch: [arm64, x64]
win:
  target:
    - target: nsis
      arch: [x64]
nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
```

具体字段随 electron-builder 版本变化；关键是让签名、公证、更新通道与打包产物在 CI 中一致可重复，而不是在开发者本机手工点出来。

## 代码签名与公证

签名不是“可选项”，它决定系统是否信任你的应用，也是自动更新的安全基础。

### macOS

- 使用 Apple Developer ID Application 证书对应用及内嵌可执行文件签名；开启 Hardened Runtime。
- entitlements 只授予必要能力，例如 JIT 或特定文件访问；不要为了省事关闭库验证。
- 在签名后提交 Apple 公证（notarization），并把公证票据 staple 到应用，离线首次启动也能通过 Gatekeeper。electron-builder 可以通过 `mac.notarize` 或 `afterSign` 钩子配合 `@electron/notarize` 完成。
- 发布前在干净机器上验证：`codesign --verify --deep --strict`、`spctl --assess`、`xcrun stapler validate`。
- 公证凭据与证书只存在 CI 密钥中，设置最小权限与轮换；日志里不要打印凭据。

### Windows

- 对所有可执行文件与安装包做 Authenticode 签名，并使用可信时间戳；EV 证书或 Azure Trusted Signing 能减少 SmartScreen 警告，但声誉仍需要时间积累。
- 签名在打包流水线中完成，而不是开发者本机；升级后也要验证新版本签名有效。
- 未签名的安装包或更新包不应发布；企业分发可结合内部证书与策略。

## 自动更新与灰度发布

自动更新的核心不是“下载新版本”，而是**可验证、可分批、可回滚**。

### 更新流程

1. 应用启动后定时或在用户触发时检查更新清单（当前通道、平台、架构、版本、哈希、签名）。
2. 后台下载到临时目录，校验哈希与签名；失败则删除并上报。
3. 提示用户重启安装，或按策略在退出时安装；不要在任务正在执行、文件正在写入时强制重启，先等待任务到达安全点。
4. 安装后首次启动写入版本信息，上报更新成功/失败；启动失败需要能回到上一个可用版本或提供修复入口。

`electron-updater` 是常见选择，支持多渠道、差分下载与签名校验；灰度则通常由更新服务端按策略决定向哪些客户端返回新版本：

- **分批放量**：内部 → 小比例（如 5%）→ 25% → 50% → 100%，按稳定设备哈希或租户分桶，保证同一设备多次检查结果一致。
- **指标门槛**：崩溃率、更新失败率、任务成功率、启动耗时任一恶化就暂停放量。
- **回滚与开关**：保留上一版本安装包与可回退路径；远程配置提供紧急开关，必要时停止分发并引导用户回退。
- **通道隔离**：stable / beta / internal 各自清单；不允许跨通道任意降级，但保留紧急回退能力。
- **企业租户**：允许租户固定版本、延迟升级或禁止自动更新，满足合规与内网环境。

## 崩溃监控与日志

- **崩溃采集**：使用 Electron `crashReporter` 生成 minidump，配合同步上传符号文件的服务（如 Sentry）定位原生崩溃；macOS 与 Windows 的符号上传要在 CI 中完成，否则拿到的是无法解析的堆栈。
- **未捕获异常**：主进程监听 `uncaughtException`；渲染进程监听 `window.onerror` 与 `unhandledrejection`；子进程退出监听 `child-process-gone`，记录 reason 与 exitCode。
- **指标**：crash-free sessions、启动失败率、更新失败率、首屏时间、断线重连成功率，按版本与平台分组。
- **隐私**：崩溃上报默认脱敏，不采集用户会话内容与文件路径中的敏感信息；明确告知并允许关闭；本地日志滚动保留，带脱敏级别。
- **本地诊断包**：提供“导出诊断信息”功能，只包含版本、日志摘要与最近错误，不打包用户数据库与密钥。

## 发布流水线

一个可靠的桌面发布流程：

```text
提交 -> 单元/集成测试
     -> 构建各平台产物（mac x64/arm64、win x64）
     -> 打包后冒烟测试（安装、启动、登录、发起 Run、断网恢复）
     -> 签名 + 公证 + 校验
     -> 上传制品与更新清单
     -> 内部通道 -> 灰度比例 -> 全量
     -> 指标观察 + 回滚预案
```

桌面 E2E 用 Playwright 的 Electron 支持启动真实应用，覆盖关键路径；打包后的冒烟测试不能省，因为“开发模式能跑、安装后缺原生模块”是最常见的交付事故。

:::practice 完成一次“离线提交后同步”的桌面实验
在本地 SQLite 中实现 outbox：断网时创建一条用户消息并写入 outbox，UI 显示待同步；恢复网络后发送带幂等键的请求，服务端重复响应时客户端不产生重复消息。再模拟一次应用崩溃重启，验证 outbox 仍能继续发送且只发送一次副作用。
:::

:::pitfall 把更新当普通下载
不校验签名、不支持回滚、不在任务执行中等待安全点、灰度只按版本号随机而不是稳定分桶——任何一条都可能让一次错误发布变成全体用户事故。更新系统本身也要有监控和紧急开关。
:::

:::interview 桌面端自动更新如何保证安全与可回滚？
更新包必须由 CI 签名，客户端校验签名与哈希后再安装；更新清单按平台、架构、通道与灰度分桶下发；安装前等待任务到达安全点；对新版本监控崩溃率、更新失败率与启动成功率，恶化时暂停放量、引导回退到上一版本或下架更新。同时保留紧急开关与企业版本锁定策略。
:::

:::interview 桌面本地数据应该怎么存？
主进程 SQLite 存会话、Run、同步队列与游标，IndexedDB 只做界面草稿与可丢弃缓存；令牌放系统密钥链；敏感字段用成熟 AEAD 或 SQLCipher，密钥不落明文。离线写入走 outbox + 幂等键；同步用游标增量拉取，服务端权威、客户端可重建；账号与租户之间隔离数据。
:::

:::practice 打一个带签名的安装包
在 CI 中完成 macOS 构建、签名、公证与 staple，再构建 Windows 安装包并签名；编写冒烟测试验证安装后可启动、能登录、能发起一次 Agent Run 并收到流式事件。故意制造一次更新失败，验证客户端的回退或提示路径。
:::

## 上线前检查清单

- 本地数据库有迁移、备份与清理策略；主进程独占写；敏感字段加密；令牌在系统密钥链。
- 离线 outbox 与幂等键完整，重复发送不产生重复副作用；同步有游标、墓碑与全量重建路径；租户切换隔离数据。
- 安装包经过代码签名与公证；内嵌原生模块 ABI 正确；CI 生成产物可复现、可校验。
- 自动更新校验签名与哈希，支持灰度、暂停与回退；任务执行中更新会等待安全点。
- 崩溃与错误上报完成脱敏，符号文件已上传；关键流程有本地日志与诊断包导出。
- 打包后冒烟测试、断网恢复测试、升级/回退测试全部通过。

## 延伸阅读

- [Electron：Crash Reporter](https://www.electronjs.org/docs/latest/api/crash-reporter)
- [electron-builder：Code Signing](https://www.electron.build/code-signing)
- [Apple：Notarizing macOS software before distribution](https://developer.apple.com/documentation/security/notarizing_macos_software_before_distribution)
- [electron-updater：Auto Update](https://www.electron.build/auto-update)
- [SQLite：Write-Ahead Logging](https://www.sqlite.org/wal.html)
- [MDN：IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
