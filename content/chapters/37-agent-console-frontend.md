平台后端把 Run、事件和审批暴露出来以后，用户真正接触的是界面：一条正在生成的回答、一个正在查订单的工具调用、一张需要确认的审批卡、一次刷新后还要接着看的任务。Agent 前端不是“把 Markdown 渲染得好看”，而是把不确定的执行过程变成可理解、可操作、可恢复的交互。

这一章聚焦 React + TypeScript 的 Agent 控制台：事件驱动的状态管理、Token 级流式渲染、增量 Markdown、长列表虚拟化、断线重连与审批交互。桌面端会复用这些模式，下一部分再讲 Electron。

## 控制台与聊天页的差别

普通聊天页关心“消息列表 + 输入框”。Agent 控制台还要展示：

- 一次 Run 的生命周期：排队、执行、等待审批、完成、失败、取消。
- 工具调用：调用了哪个工具、参数摘要、结果摘要、耗时、是否被策略拒绝。
- 审批：风险说明、影响范围、过期时间、批准/拒绝/修改参数。
- 调试信息：事件序列、上下文占用、token 与成本、关联的 trace、Agent 版本。
- 管理能力：租户、成员、Agent 配置、插件与 MCP 的启停。

因此最好拆成两个界面而不是揉成一个：面向最终用户的 **Chat 视图**（隐藏调试噪声、突出审批与结果）和面向开发/运营的 **Run 控制台**（时间线、事件、上下文与指标）。它们消费同一份事件协议，只是选择器与呈现不同。

## 状态架构：服务端是真相，客户端是可重建视图

前端不应该是第二个数据库。可靠的做法是：

1. **服务端保存权威状态**：Run、消息、工具调用、审批。
2. **客户端保存可重建投影**：用事件 reducer 把事件折叠成 UI 状态；再加上一份快照（snapshot）作为基线。
3. **顺序与去重**：按 `seq` 处理；发现 `seq` 跳跃就暂停应用并触发补拉或重连；收到 `seq <= lastSeq` 的旧事件直接丢弃。
4. **流式文本放在独立缓冲**：高频 delta 不直接触发整页重渲染，而是合并后刷新消息片段。

用可辨识联合定义事件类型，让 TypeScript 帮你在新增事件时发现遗漏：

```ts
export type RunEvent =
  | { type: "run.started"; seq: number; runId: string; ts: string }
  | { type: "message.delta"; seq: number; messageId: string; text: string }
  | { type: "message.completed"; seq: number; messageId: string; text: string }
  | { type: "tool.started"; seq: number; toolCallId: string; tool: string; argsPreview: unknown }
  | { type: "tool.completed"; seq: number; toolCallId: string; status: "ok" | "error"; summary?: string }
  | { type: "approval.required"; seq: number; approval: Approval }
  | { type: "approval.resolved"; seq: number; approvalId: string; decision: "approved" | "rejected" }
  | { type: "run.finished"; seq: number; status: "succeeded" | "failed" | "cancelled" };

export type RunState = {
  runId: string;
  lastSeq: number;
  status: "idle" | "running" | "waiting_approval" | "done";
  messages: Record<string, MessageView>;
  order: string[];
  tools: Record<string, ToolCallView>;
  approvals: Record<string, Approval>;
};
```

Reducer 保持纯函数：同样的快照与事件序列必须得到同样的视图，这样才好写单元测试、回放与时间旅行调试。网络、计时器、滚动与提示音留在组件或单独的 effect 里。

当事件很多时，避免把整个 `RunState` 放进一个 Context 让所有组件订阅，而是按需选择：消息列表只订阅消息索引，审批面板只订阅待审批项。也可以使用 `useSyncExternalStore` 连接一个外部 store，把高频更新与 React 渲染解耦。

## 流式渲染：让 token 到达时页面仍然顺滑

### 1. 批量刷新，而不是每个 token 一次 setState

模型每秒可能产生几十个 delta。每个 delta 都 `setState` 会让整棵消息树反复渲染。做法是：先把 delta 追加到一个可变缓冲区，用 `requestAnimationFrame` 或 30–50ms 的定时器合并 flush，再触发一次状态更新。

```tsx
function useDeltaBuffer(flushMs = 33) {
  const pending = useRef<Map<string, string>>(new Map());
  const [frame, setFrame] = useState(0);
  const timer = useRef<number | null>(null);

  const push = useCallback((messageId: string, text: string) => {
    const prev = pending.current.get(messageId) ?? "";
    pending.current.set(messageId, prev + text);
    if (timer.current !== null) return;
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setFrame((n) => n + 1); // 只触发一次刷新，组件从 pending 读取
    }, flushMs);
  }, [flushMs]);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  return { pending: pending.current, push, frame };
}
```

更完整的实现会在 flush 时把 pending 合并进 store，再清空缓冲区；渲染组件用 `useSyncExternalStore` 或订阅机制只重渲染正在变化的那条消息。

### 2. 增量 Markdown 解析

流式 Markdown 有两个坑：每来一个字符就全量重解析，以及未闭合的代码块、表格被错误渲染。

实用策略是 **分块解析**：

- 按换行把已经稳定的 Markdown 块（段落、标题、列表、闭合的代码块）缓存成 AST 或渲染结果。
- 只对最后一个不完整的“尾块”重新解析；尾块闭合后再提交进缓存。
- 代码高亮在代码块闭合后执行，避免每个 token 都重新做语法分析。
- 用 `remark-parse`、`markdown-it` 或流式 Markdown 组件都可以，关键是控制解析频率与不可变缓存，而不是选哪个库。

安全上必须做 **输出清洗**：不允许模型输出的原始 HTML 直接注入 DOM。用 `rehype-sanitize` 或等价的 allowlist 清洗，链接协议白名单只允许 `http`、`https`、`mailto` 等，外链加 `rel="noopener noreferrer"`。代码块复制按钮、外链点击都走统一封装。

### 3. 长列表虚拟化

Agent 会话可能包含几十个工具调用、长输出与多轮消息。直接渲染全部 DOM 会越来越卡。常见方案是虚拟列表（`@tanstack/react-virtual`、`react-virtuoso` 等），但要注意 Agent 场景的特殊点：

- **行高可变**：Markdown、代码块、审批卡高度差异很大，需要动态测量与缓存。
- **流式尾部**：正在流式更新的最后一条消息不能被卸载；滚动到底部只在用户本来就在底部时自动跟随。
- **向上分页**：只加载最近 N 条消息，滚动到顶部再拉更早历史；加载时保持滚动锚点，避免页面跳动。
- **稳定 key**：使用服务端消息 ID，不要用数组下标；分页插入旧消息时不会错位。

```tsx
// 简化示意：真实项目建议直接使用成熟的虚拟列表库
const virtualizer = useVirtualizer({
  count: rows.length,
  getScrollElement: () => scrollRef.current,
  estimateSize: () => 96,
});

const isNearBottom = (el: HTMLElement) =>
  el.scrollHeight - el.scrollTop - el.clientHeight < 80;

// 只在用户位于底部时跟随新内容；用户上翻阅读历史时不打扰
useEffect(() => {
  const el = scrollRef.current;
  if (el && isNearBottom(el)) {
    virtualizer.scrollToIndex(rows.length - 1, { align: "end" });
  }
}, [rows.length]);
```

## 断线重连：从游标恢复，而不是从页面状态猜测

浏览器刷新、网络切换、服务端重启都会断开流。客户端需要：

- 记住每个 Run 的 `lastSeq`，重连时放在 `Last-Event-ID` 或查询参数里。
- 重连成功后先补发错过的事件；服务端返回快照时，用快照替换当前状态，再从快照的 `seq` 继续。
- 若长时间没有新事件，做指数退避 + 抖动重连，并在界面上明确显示“正在重连”，而不是假装一切正常。
- 本地先显示用户刚发出的消息（乐观更新）时，用 `client_message_id` 与服务端确认的消息去重合并，避免重复气泡。
- 收到 `run.finished` 或明确错误后停止重连；用户主动关闭页面时取消连接。

一个可用的流消费循环：

```tsx
function useRunEvents(runId: string, initialLastSeq: number) {
  const [state, dispatch] = useReducer(runReducer, initialState);
  const cursor = useRef(initialLastSeq);

  useEffect(() => {
    const controller = new AbortController();
    let retry = 0;

    async function connect() {
      while (!controller.signal.aborted) {
        try {
          const res = await fetch(`/api/runs/${runId}/events`, {
            headers: {
              Accept: "text/event-stream",
              "Last-Event-ID": String(cursor.current),
            },
            signal: controller.signal,
          });
          if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);

          retry = 0;
          await consumeSse(res.body, (event) => {
            if (event.seq <= cursor.current) return; // 去重
            cursor.current = event.seq;
            dispatch({ type: "server.event", event });
          });
        } catch (err) {
          if (controller.signal.aborted) return;
        }
        // 流被关闭或出错：带抖动地重连
        const delay = Math.min(30_000, 500 * 2 ** retry) * (0.5 + Math.random() / 2);
        retry += 1;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    void connect();
    return () => controller.abort();
  }, [runId]);

  return state;
}
```

这里没有使用浏览器 `EventSource`，而是用 `fetch` 读取响应流，因为控制台需要自定义 Header 与更细的连接控制。无论哪种方式，**游标与去重**都在应用层完成。

## 审批与确认卡：把风险讲清楚，再让人决定

审批卡片是 Agent 产品里最重要的交互之一。一张好的审批卡至少包含：

- **动作与对象**：哪个工具、对哪个资源、将要发生什么。
- **参数与差异**：文件移动的源和目标、退款金额与订单、发送邮件的收件人与正文摘要；长内容折叠展示。
- **风险与原因**：为什么触发了审批，是金额阈值、敏感路径还是策略规则。
- **时效与范围**：过期时间、本次批准是否一次性、是否允许修改参数后重新校验。
- **结果反馈**：提交中、已批准、已拒绝、已过期、被取消，以及失败原因。

交互细节：

- 提交按钮点击后立即禁用并展示 pending，避免重复审批；请求带幂等键。
- 审批决定提交到服务端后，以服务端返回和后续 `approval.resolved` 事件为准，不做纯本地状态翻转。
- 如果审批已过期或 Run 已取消，卡片要转为只读并解释原因。
- 高风险操作不要让“批准”成为默认焦点；键盘操作可访问，但要有明确的确认文案。
- 参数被修改时重新做 Schema 校验，并把修改后的参数再展示一次，防止“看到的是 A、执行的是 B”。
- 如果使用 AG-UI 的中断生命周期，审批卡对应一个 interrupt；提交决定会启动新的 Run 并携带 resume，前端按 `runId + interruptId` 做幂等与去重，不能因为重连或重复点击再次提交。

权限控制同样不能只靠前端：按钮隐藏只是体验，真正的授权在服务端与工具层。前端要做的是准确展示“为什么不能操作”，而不是给用户一个点了必然失败的按钮。

:::pitfall 用全局状态放整个会话
把所有消息、事件、流式缓冲都塞进一个全局 Context，会让每次 token 都触发整页重渲染；刷新页面后从内存恢复看似方便，实际上丢了游标与审批状态。正确做法是：状态按 Run 归属、订阅粒度尽量小、持久化服务端游标与关键 UI 偏好，而不是缓存所有临时对象。
:::

## 调试台：让工程师愿意用它

面向开发者的界面不应该只是“消息列表”。有价值的调试功能包括：

- **Run 时间线**：事件按时间排列，展示排队、模型调用、工具调用、审批与重试；支持按类型过滤。
- **事件 JSON 查看**：可复制某个事件、跳转到对应 trace，方便和日志对齐。
- **上下文面板**：系统提示、工具清单、预算占用、压缩次数；不要让敏感内容无权限可见。
- **回放与对比**：用同一输入重跑，比较模型、Prompt 或工具版本的结果。
- **权限与租户视图**：管理员能查看并撤销 Agent 授权、插件与 MCP 的连接，但敏感凭证永不回显。

表格与筛选状态放在 URL query 里，方便分享定位；大数据量分页或游标加载；操作按钮用服务端权限判断，失败时展示结构化错误码。

## 性能与测试

- 用 React DevTools Profiler 检查流式更新时的渲染次数；消息项用 `React.memo` 且 props 稳定。
- 长文本可考虑 `content-visibility: auto` 减少屏外布局，但不要把正在流式输出的节点隐藏。
- 用 Web Worker 做 Markdown 解析或高亮，复杂场景下能避免主线程掉帧。
- 单元测试 reducer：乱序、重复、缺失事件与快照切换都必须有确定结果。
- 集成测试用可控的 mock SSE 服务逐条推送事件，断言 UI 状态；E2E 用 Playwright 模拟断线重连与审批。
- 记录真实用户指标：首 token 时间、流式卡顿/掉帧、重连成功率、审批平均响应时间。

:::interview 如何做到“Token 级流式渲染”又不卡？
先把高频增量与 React 渲染解耦：delta 先进缓冲区，按帧或 30–50ms 合并后更新；只让正在变化的消息重渲染。Markdown 按块缓存 AST，只重解析未闭合的尾块，代码高亮延后到闭合。长列表用虚拟化并处理可变高度与滚动锚点。网络层用游标断线续传，快照与事件合并去重。最后强调安全：Markdown 清洗、审批状态以服务端为准、前端权限不是安全边界。
:::

:::practice 做一个能断线续传的 Run 控制台
用 React + TypeScript 实现一个最小控制台：消费 SSE 事件、渲染消息与工具调用、展示审批卡、支持断线重连。用 mock 服务在事件流中间随机断开，检查最终状态与无断线时一致；再用 Playwright 测试审批的重复点击与过期状态。
:::

## 延伸阅读

- [AG-UI：Client SDK](https://docs.ag-ui.com/sdk/overview)
- [React：useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
- [TanStack Virtual](https://tanstack.com/virtual/latest)
- [MDN：Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [Playwright：Network](https://playwright.dev/docs/network)
