# 全栈Builder

**Agent 工程与架构面试手册**，一本可交互的开源电子书。

[GitHub 仓库](https://github.com/giscafer/fullstack-builder) · [课程原页](https://www.deeplearning.ai/courses/agent-harness-engineering) · [问题反馈](https://github.com/giscafer/fullstack-builder/issues)

> 线上地址：尚未发布。源码、生产构建与浏览器 QA 已完成；完成下方 Vercel 登录授权后即可上线，并将线上地址补到本行。

![《全栈Builder》封面](public/og.png)

## 这本书是什么

《全栈Builder》关注一个问题：怎样把模型的判断，做成可执行、可验证、可撤回、可运营的系统。

它按“面试能用、工作能做”的标准组织内容，覆盖：

- Agent 开发技术栈：LangChain 1.x、LangGraph 1.x、Deep Agents、OpenWorker、OpenAI Agents SDK、Claude Agent SDK
- DeepLearning.AI 课程《Agent Harness Engineering》的公开视频内容全解
- Agent Memory 分类、生命周期、LangMem、Mem0、Letta、Zep / Graphiti
- 编排、工具调用、本地执行、沙箱、权限边界与审批
- Context Engineering、Agentic RAG、MCP、评测、可观测性与成本
- 系统设计、64 道自我检测题、作品集与 30 天冲刺计划

> 课程名称、视频内容与商标归 DeepLearning.AI 所有。本书是独立学习笔记与原创扩展，与课程方无隶属关系；官方 Review Questions 与 Glossary 需登录课程查看，书中的自测题与解析为独立编写。

## 界面预览

| 首页：Agent 循环演示 | 阅读器：侧栏、正文与本章目录 |
| --- | --- |
| ![首页桌面端](docs/preview/home-desktop.jpg) | ![阅读器桌面端](docs/preview/chapter-desktop.jpg) |
| 深色模式 | 移动端首页 |
| ![深色模式](docs/preview/home-dark.jpg) | ![移动端](docs/preview/home-mobile.jpg) |

## 内容规模

| 内容 | 数量 |
| --- | --- |
| 部分 | 8 个 |
| 章节 | 34 章 |
| 正文字符 | 约 16.8 万字符（含代码） |
| 精读时长 | 约 500 分钟 |
| 自我检测题 | 64 道，含答题要点 |
| 章节自测 | 15 章 · 45 道题 |
| 交互 Lab | 3 个：Permission、Memory、选型罗盘 |
| 术语表 | 58 个术语 |

## 阅读体验

- 书籍式阅读器：章节侧栏、本章目录、阅读进度、完成标记、快捷键
- 全书全文搜索：`⌘K` / `Ctrl+K` 或 `/`，带中文分词片段与结果定位
- 深色 / 浅色主题、四档正文字号、专注模式
- 交互式 Agent 循环演示与实验室，可在页内验证权限、记忆与框架选型
- 自我测试：按类别筛选、搜索、展开答案、掌握进度持久化
- 阅读进度只保存在浏览器 localStorage，无账号、无统计脚本
- 响应式桌面 / 平板 / 手机布局，键盘可操作，WCAG AA 颜色对比度

## 内容结构

| 部分 | 主题 |
| --- | --- |
| 00 导读 | 为什么现在学 Harness；能力地图与学习路线 |
| 01 基座 | LLM 第一性原理、Tool Calling、手写 Harness、Context Engineering |
| 02 课程全解 | DeepLearning.AI Agent Harness Engineering：循环、实战、Guardrails、Memory、扩展项目 |
| 03 框架 | LangChain、LangGraph、持久化与 HITL、多 Agent、服务化 |
| 04 Harness | 六个平面、Deep Agents、Deep Agents 实战、MCP、横评、沙箱 |
| 05 记忆 | Memory 分类学、记忆框架、Agentic RAG、记忆生命周期 |
| 06 治理 | 威胁模型、权限、工具安全、生产可靠性 |
| 07 架构与面试 | 参考架构、系统设计真题、答题方法、作品集与 30 天计划 |

## 技术栈

- Next.js 16 App Router、React 19、TypeScript
- Tailwind CSS v4（`@tailwindcss/turbopack`）配合自定义设计令牌
- self-hosted `next/font`：Noto Serif SC、Space Grotesk、JetBrains Mono
- 自建 Markdown 渲染：`react-markdown`、`remark-gfm`、`rehype-slug`、`rehype-highlight`
- 零后端：全静态生成，搜索索引构建时写入 `public/search-index.json`
- 动效仅用于阅读进度与少量状态反馈，遵循 `prefers-reduced-motion`

## 本地开发

环境要求：Node.js 20.9+、pnpm 9+。

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3000>。

生产构建：

```bash
pnpm build
pnpm start
```

构建前会自动运行 `scripts/build-search-index.ts`，从 `content/chapters/*.md` 生成全书搜索索引。

## 内容维护

```text
content/
  curriculum.ts       章节与部分元数据
  chapters/*.md       34 章正文
  quizzes.ts          章节自测题
  interview.ts        64 道自测题数据
  glossary.ts         术语表
  roadmap.ts          三条学习路线
components/
  reader/             阅读器、侧栏、目录、自测
  markdown/           Markdown、代码块、Callout
  labs/               交互实验室
  home/               首页交互组件
  search/             全文搜索面板
  interview/          自我测试数据与渲染组件（页面路由为 /self-test）
  glossary/           术语表浏览器
scripts/
  build-search-index.ts
```

新增或修改章节后，更新 `content/curriculum.ts` 中对应条目，并重新构建搜索索引。章节正文支持：

- 标准 Markdown 标题（`##`、`###`）与 GFM 表格、列表、代码块
- Callout 块，例如：

```markdown
:::insight 标题
提示内容。
:::
```

- 交互 Lab 占位：`<!-- lab:permission -->`、`<!-- lab:memory -->`、`<!-- lab:framework-picker -->`
- 章节 TOC 与搜索索引均从 Markdown 自动生成

## 部署

项目可直接部署到 Vercel：

1. 将仓库导入 Vercel，Framework Preset 选择 Next.js。
2. Build Command 使用默认的 `pnpm build`，Output 使用 Next.js 默认输出。
3. 可选环境变量 `NEXT_PUBLIC_SITE_URL` 指定线上域名，用于 canonical、Open Graph 与 sitemap。
4. 部署后把线上地址补充到本 README 顶部，并按需更新 `lib/site.ts` 中的默认地址。

或使用 CLI（首次需先执行 `vercel login`）：

```bash
pnpm dlx vercel
pnpm dlx vercel --prod
```

> 当前仓库尚未绑定线上域名；`https://fullstack-builder.vercel.app` 是预留的默认地址，首次部署后可将其替换为实际地址。

## 质量验证

交付前使用 Playwright + axe-core 在本机生产构建上验证：

- 桌面 1440px、移动 390px、窄屏 320px，浅色与深色主题
- 无横向滚动、主导航单行、首屏标题与 CTA 可见
- 搜索、主题切换、字号、专注模式、进度持久化、审批 Lab、Memory Lab、选型罗盘、章节自测、自测题筛选、术语表、路线切换
- 全部 34 章的目录锚点、Callout 与 Lab 渲染、内部链接可达性
- axe WCAG 2 A/AA 自动检查无 serious / critical 违规
- 15 个目录内章节自测与 64 道自测题的交互可用性
- 最终一轮自动化检查：125 项通过、0 项失败；34 章内容与内部链接检查 0 问题

## 许可与声明

- 站点代码采用 [MIT License](LICENSE)。
- 除非另有说明，正文内容采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可。
- 引用的课程、第三方文档、商标与作品归各自所有者；本书与 DeepLearning.AI、LangChain、OpenWorker 等项目无隶属或背书关系。
- 书中的安全、合规与隐私内容为工程建议，不构成法律意见。

## 作者

[giscafer](https://github.com/giscafer)

发现错误或想补充案例，欢迎提 Issue 或 PR。
