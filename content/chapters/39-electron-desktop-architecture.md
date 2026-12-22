浏览器里的 Agent 可以调云端工具，却很难直接读写用户本地文件、常驻后台、接管系统通知与全局快捷键。Electron 桌面客户端把这些能力装进一个跨 Windows 与 macOS 的应用里，同时也带来了多进程、权限边界、更新与签名等一整套工程问题。

这一章讲桌面端的架构：进程模型、多窗口、IPC 与 BFF、本地能力与本地 MCP、流式交互与模块化。下一章再讲本地数据、离线同步、打包签名与发布。

## 为什么需要桌面端

适合桌面端的场景：

- 需要读写本地文件、Obsidian / Git / 本地数据库等数据源。
- Agent 任务需要长时间在后台运行，关闭窗口不应中断；需要系统通知、托盘与全局快捷键。
- 对隐私敏感，允许本地执行工具，甚至离线使用模型或本地 MCP。
- 需要深度集成操作系统：文件关联、协议回调、菜单栏、剪贴板、拖拽。

不适合的情况：只是把网页套一层壳、没有任何本地能力，却要承担多平台发布与更新成本。此时优先做 Web；桌面端更适合“云控制面 + 本地执行面”的混合架构：

```text
云端平台：账号、租户、Agent 配置、模型网关、审计、计费
   ↑ HTTPS / SSE / WebSocket
桌面客户端：
  Main 进程  —— 窗口、系统能力、BFF、凭证、更新
  Preload    —— 最小化、类型化的桥接 API
  Renderer   —— React 界面
  Utility    —— 本地 Agent 运行时 / MCP / 解析任务
   ↓
本地文件、SQLite、系统通知、快捷键、本地 MCP Server
```

## 先画出进程与权限边界

Electron 的安全模型不是“所有代码都能访问所有能力”。先明确每类代码运行在哪里：

| 进程/上下文 | 运行内容 | 能访问什么 | 安全原则 |
| --- | --- | --- | --- |
| Main | 应用生命周期、窗口、系统 API、BFF | Node.js、文件系统、网络、密钥链 | 最小权限，校验所有输入 |
| Renderer | React UI | 仅 Web API 与 preload 暴露的接口 | `sandbox`、`contextIsolation`、禁用 Node |
| Preload | 桥接脚本 | 受限的 IPC 与 DOM 桥 | 只暴露白名单方法，不暴露 `ipcRenderer` |
| Utility | 本地 Agent、MCP、重任务 | 由主进程授予的资源 | 独立进程，可被杀、可重启 |

推荐的 `BrowserWindow` 安全基线：

```ts
const win = new BrowserWindow({
  webPreferences: {
    preload: path.join(__dirname, "preload.js"),
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
    webSecurity: true,
  },
});

// 禁止渲染进程打开任意窗口；外链走白名单
win.webContents.setWindowOpenHandler(({ url }) => {
  if (isAllowedExternalUrl(url)) void shell.openExternal(url);
  return { action: "deny" };
});

win.webContents.on("will-navigate", (event, url) => {
  if (!isAppUrl(url)) event.preventDefault();
});

// 明确授予权限，不要默认放行全部
session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
  callback(permission === "notifications");
});
```

生产环境还要配置 CSP（禁止 `unsafe-eval`，限制外部脚本来源），通过环境变量或构建时配置区分开发与生产；不要把 `webSecurity` 关掉来解决跨域问题。

## 多窗口：窗口管理器而不是全局变量

桌面应用常见多个窗口：主窗口、快速对话窗口、独立的 Agent 任务窗口、设置或预览窗口。需要一个显式的窗口管理层：

- 记录每个窗口的 ID、类型、关联的 thread/run、打开时间与位置；窗口大小与位置持久化，恢复时校验屏幕范围。
- **单实例锁**：`app.requestSingleInstanceLock()`，第二次启动把参数转交给已有实例并聚焦窗口；处理 `second-instance` 做深链或文件打开。
- **窗口生命周期**：macOS 关闭最后一个窗口不退出应用；Windows/Linux 是否驻留托盘要明确。退出前处理未完成的任务与更新安装。
- **事件路由**：一个 Run 的事件不应广播给所有窗口。主进程根据订阅关系只转发给需要的窗口；窗口关闭时清理订阅。
- **系统入口**：托盘、Dock/任务栏、通知点击、全局快捷键都要指定“打开或聚焦哪个窗口、定位到哪个会话”。
- **避免重复状态**：窗口只是视图，会话与任务状态存主进程的本地存储或云端；不要在两个窗口各自维护冲突的会话状态。

```ts
type WindowKind = "main" | "quick-chat" | "task";

const windows = new Map<number, { kind: WindowKind; runIds: Set<string> }>();

export function openWindow(kind: WindowKind, init?: { runId?: string }) {
  const win = new BrowserWindow({ /* ...安全基线... */ });
  windows.set(win.id, { kind, runIds: new Set(init?.runId ? [init.runId] : []) });
  win.on("closed", () => windows.delete(win.id));
  return win;
}

export function emitRunEvent(runId: string, event: DesktopRunEvent) {
  for (const [id, meta] of windows) {
    if (!meta.runIds.has(runId)) continue;
    BrowserWindow.fromId(id)?.webContents.send("run:event", event);
  }
}
```

## IPC 与 Preload：把能力收窄成 API

IPC 的常见错误是把 `ipcRenderer` 整个暴露给页面，或者提供一个 `invoke(channel, ...args)` 让渲染进程调用任意通道。正确的做法是：**按业务能力设计最小 API，通道名固定，参数和返回值都做运行时校验**。

```ts
// shared/ipc.ts —— 主进程与渲染进程共享的类型
export type DesktopApi = {
  startRun(input: { threadId: string; text: string }): Promise<{ runId: string }>;
  cancelRun(runId: string): Promise<void>;
  approve(runId: string, approvalId: string, decision: "approve" | "reject"): Promise<void>;
  onRunEvent(listener: (event: DesktopRunEvent) => void): () => void;
  pickWorkspace(): Promise<{ rootPath: string } | null>;
};

// preload.ts —— 只暴露白名单能力
contextBridge.exposeInMainWorld("desktop", {
  startRun: (input) => ipcRenderer.invoke("run:start", input),
  cancelRun: (runId) => ipcRenderer.invoke("run:cancel", runId),
  approve: (runId, approvalId, decision) =>
    ipcRenderer.invoke("run:approve", { runId, approvalId, decision }),
  onRunEvent: (listener) => {
    const handler = (_e: unknown, event: DesktopRunEvent) => listener(event);
    ipcRenderer.on("run:event", handler);
    return () => ipcRenderer.removeListener("run:event", handler);
  },
  pickWorkspace: () => ipcRenderer.invoke("workspace:pick"),
} satisfies DesktopApi);
```

主进程处理函数必须：

- 校验消息来源窗口与发送者，必要时只允许主窗口调用敏感操作。
- 用 schema（如 zod）校验参数；不要相信渲染进程传来的路径、金额、角色。
- 返回结构化错误码，而不是把异常堆栈原样抛给页面。
- 长任务通过事件流返回，不阻塞 `invoke`；提供取消与订阅清理。

桌面端的高频流式事件还可以用 `MessageChannelMain` / `MessagePort` 在 utility 与 renderer 之间传输，避免所有事件都经过主进程转发造成瓶颈；权限仍由主进程建立通道并授权。

## BFF 放在哪里

BFF（Backend for Frontend）可以放在桌面主进程、独立 Node 服务或云端网关。桌面端的典型做法是：**主进程承担本地 BFF 职责**：

- 登录：用系统浏览器走 OAuth + PKCE，回调到本地端口或自定义协议；拿到短期访问令牌与刷新令牌。
- 凭证：令牌只存在主进程，优先使用操作系统密钥链（macOS Keychain、Windows Credential Manager，可通过 `safeStorage` + 加密存储实现）；渲染进程永远拿不到刷新令牌。
- 请求：主进程为 API 请求附加认证、租户上下文、客户端版本与 trace 头；对上游 401 统一刷新并重试一次。
- 协议适配：把平台的 SSE/WebSocket 事件转换成本地统一事件，缓存断线期间的事件游标，再把合并后的增量转发给渲染进程。
- 限流与离线：网络不可用时把操作写入本地队列（如待审批、草稿、稍后重试的请求），明确告诉用户哪些操作还没同步，哪些已经生效。

不要把模型供应商密钥或平台管理员密钥放进桌面应用；桌面包里的任何静态密钥都可能被提取。需要直连模型时，使用服务端签发的短期、范围受限的令牌，并接受服务端审计。

## 本地能力：文件、通知、快捷键与 MCP

### 文件访问

文件访问要区分“用户显式选择的授权范围”与“任意路径”：

- 通过系统文件选择器获得路径或目录授权，记录用户同意的工作区根目录。
- 主进程处理路径时先解析 `realpath`，拒绝符号链接逃逸与 `..` 穿越；写操作再校验一次。
- 拖拽文件用 `webUtils.getPathForFile(file)` 获取真实路径（不要依赖已废弃的 `file.path`），仍然要校验范围。
- 文件读取与写入由主进程或 utility 执行，渲染进程只能传工作区内的相对标识符。
- 删除、覆盖、执行类操作需要审批；文件监听（`fs.watch`）要做防抖与大量文件下的资源控制。

### 系统集成

- **通知**：任务完成、等待审批、长任务失败时发系统通知；点击通知聚焦对应窗口与 Run；避免高频轰炸用户。
- **全局快捷键**：注册与注销要成对，检测冲突并向用户说明；只在应用运行时有效，退出清理。
- **托盘/菜单**：提供“打开主窗口”“查看运行中任务”“暂停所有自动批准”等入口；关闭窗口时根据平台决定是否最小化到托盘。
- **协议与文件关联**：处理 `app://` 或自定义协议时校验参数，防止命令注入与任意路径打开；打开外部链接使用 `shell.openExternal` 白名单。
- **电源管理**：长任务运行中可按需阻止系统休眠，任务结束后释放。

### 本地 MCP 与插件

桌面端是本地 MCP Server 最自然的宿主。设计要点：

1. **安装来源可信**：插件有清单、版本、权限声明与签名；列出每个服务器需要的文件、命令与网络权限。
2. **按需启动**：用户选择启用后，由主进程用固定配置启动子进程（例如 MCP stdio），过滤环境变量，限制工作目录与进程数。
3. **工具权限与审批**：工具发现后展示给用户，写操作或敏感读取走审批；本地工具同样受策略引擎约束。
4. **生命周期管理**：退出、崩溃、闲置时回收进程及其子进程树；更新或卸载时清理本地配置与凭证。
5. **隔离**：不可信插件放独立进程，限制文件系统范围；不要把主进程的密钥与网络能力直接暴露给插件。能放进容器/沙箱的代码不要只在主进程里“靠约定”隔离。

```ts
// 启动本地 MCP Server 的示意：固定命令、过滤环境、可终止
import { spawn } from "node:child_process";

export function startLocalMcp(spec: McpServerSpec) {
  if (!spec.allowed) throw new Error("server not allowed");
  const child = spawn(spec.command, spec.args, {
    cwd: spec.cwd,
    env: pickEnv(process.env, ["PATH", "HOME"]),
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
  return {
    child,
    stop: () => child.kill("SIGTERM"),
  };
}
```

## 流式交互与模块化

桌面端的流式渲染逻辑与 Web 控制台一致：事件缓冲、增量 Markdown、长列表虚拟化、断线续传、审批卡与游标去重。桌面端的差别在于：

- 流式事件先到主进程，再按订阅批量转发；**不要每个 token 都发一次 IPC**，按帧或 30–50ms 合并。
- 事件游标与部分消息落本地存储，窗口刷新或应用重启后先显示本地缓存，再从服务端补齐。
- 后台运行时通过托盘/通知展示等待审批与失败状态，不依赖某个窗口一直打开。
- 审批卡要展示本地文件路径、影响范围与系统级风险，必要时唤起系统文件选择或确认框。

一个可维护的桌面工程通常按能力拆包而不是按“页面/组件”拆：

```text
apps/desktop/
  src/main/           窗口、菜单、托盘、IPC、BFF、更新
  src/preload/        最小化桥接 API
  src/renderer/       React 页面与状态
  src/utility/        本地 Agent、MCP 管理、解析任务
  src/shared/         协议类型、IPC 契约、校验 schema
packages/
  agent-protocol/     事件与 DTO
  ui-markdown/        流式 Markdown 渲染
  data-store/         SQLite schema 与迁移
```

规则要写进工程约束：renderer 不能直接依赖 Node 模块；preload 不能导入业务逻辑；main 不能直接依赖具体页面；shared 只放类型与纯函数。IPC 契约带版本号，主进程提供兼容层，防止服务端升级后旧客户端直接崩。

## 崩溃与恢复

- 渲染进程崩溃：监听 `render-process-gone`，记录原因，重建窗口并从本地缓存恢复界面。
- 子进程（utility / MCP）崩溃：记录 `child-process-gone`，按策略重启或提示用户；终止正在执行的 Run 前先写回状态。
- 主进程崩溃：系统可能直接退出应用，因此关键任务状态不能只存在内存里。启动时扫描本地 outbox 与未完成 Run，和服务端对账后续传或标记失败。
- 不要自动重放未知副作用的动作；本地任务同样遵守检查点、幂等与人工确认。

:::pitfall 把密钥、文件系统与网络直接暴露给渲染进程
`nodeIntegration: true` 加上任意 IPC 通道，等于把整个操作系统暴露给一个可能存在 XSS 的网页。渲染进程只应拥有“发起用户意图”的能力，凭证、路径解析、进程管理、更新安装都由主进程或 utility 执行，并且每次调用都做校验与授权。
:::

:::interview 为什么 Electron 要分主进程、渲染进程和 Utility？IPC 怎么安全设计？
主进程负责窗口、系统能力与特权操作；渲染进程运行不可信的前端代码，开启 sandbox 与 contextIsolation；preload 通过 contextBridge 暴露最小 API；Utility 承载本地 Agent、MCP 或重计算，便于崩溃隔离与重启。IPC 安全靠白名单能力、schema 校验、来源校验、返回值与错误脱敏，凭证不离开主进程；流式事件使用批量推送与订阅管理，而不是把 ipcRenderer 交给页面。
:::

:::practice 做一个最小桌面任务通道
搭一个 Electron 应用：主进程提供 `startRun`、`cancelRun`、`onRunEvent` 三个能力；renderer 不能直接访问 Node；utility 模拟一个每秒产出一条事件的 Agent。验证窗口关闭后任务继续、重新打开窗口能恢复部分事件、危险文件操作必须经主进程校验与审批。
:::

## 延伸阅读

- [Electron：Security](https://www.electronjs.org/docs/latest/tutorial/security)
- [Electron：contextBridge](https://www.electronjs.org/docs/latest/api/context-bridge)
- [Electron：utilityProcess](https://www.electronjs.org/docs/latest/api/utility-process)
- [Electron：MessagePorts](https://www.electronjs.org/docs/latest/tutorial/message-ports)
- [Model Context Protocol：Architecture](https://modelcontextprotocol.io/docs/learn/architecture)
