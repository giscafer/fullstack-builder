# 全栈Builder

**Agent 工程与架构自测手册**，一本可交互的开源电子书。当前为 2026.12 版（更新于 2026-12-22）。

[GitHub 仓库](https://github.com/giscafer/fullstack-builder) · [课程原页](https://www.deeplearning.ai/courses/agent-harness-engineering) · [问题反馈](https://github.com/giscafer/fullstack-builder/issues)

> 线上地址：尚未发布。源码、生产构建与浏览器 QA 已完成；完成下方 Vercel 登录授权后即可上线，并将线上地址补到本行。

![《全栈Builder》封面](public/og.png)

## 这本书是什么

《全栈Builder》关注一个问题：怎样把模型的判断，做成可执行、可验证、可撤回、可运营的系统。

它按“学完能用、工作能做”的标准组织内容，覆盖：

- Agent 开发技术栈：LangChain 1.x、LangGraph 1.x、Deep Agents、OpenWorker、OpenAI Agents SDK、Claude Agent SDK
- DeepLearning.AI 课程《Agent Harness Engineering》的公开视频内容全解
- Agent Memory 分类、生命周期、LangMem、Mem0、Letta、Zep / Graphiti
- 编排、工具调用、本地执行、沙箱、权限边界与审批
- Context Engineering、Agentic RAG、MCP、评测、可观测性与成本
- Agent 平台与桌面客户端：FastAPI / PostgreSQL / Celery、SSE / WebSocket / AG-UI、React 控制台、Langfuse / Prometheus、Electron / 本地 MCP / 离线同步 / 签名与发布
- 系统设计、64 道自我测试题、作品集与 30 天冲刺计划

> 课程名称、视频内容与商标归 DeepLearning.AI 所有。本书是独立学习笔记与原创扩展，与课程方无隶属关系；官方 Review Questions 与 Glossary 需登录课程查看，书中的自测题与解析为独立编写。

## 内容规模

| 内容 | 数量 |
| --- | --- |
| 部分 | 9 个 |
| 章节 | 40 章 |
| 正文字符 | 约 22.1 万字符（含代码） |
| 精读时长 | 602 分钟（按 40 章标注时长汇总） |
| 自我测试题 | 64 道，5 个分类，含答题要点 |
| 章节自测 | 21 章 · 63 道题 |
| 交互 Lab | 3 个：Permission Lab、Memory Lab、选型罗盘 |
| 术语表 | 78 个术语，6 个分类 |
| 学习路线 | 3 条：14 天冲刺、4 周实战、8 周架构师 |
| 学习资料 | 215 个资源，10 个分类，9 份先读推荐 |

## 站点页面

| 路由 | 页面内容 |
| --- | --- |
| `/` | 首页：Agent 循环演示、六个平面、九部分四十章目录、课程、学习路线与自我测试入口 |
| `/chapters/[slug]` | 40 章阅读器：章节侧栏、本章目录、章节自测、上下章导航 |
| `/roadmap` | 三条学习路线：阶段章节、本阶段交付与过关检查 |
| `/resources` | 学习资料库：215 个官方文档、源码、课程、论文与社区资源，按 10 个主题分类并支持搜索 |
| `/self-test` | 64 道自我测试题：五个分类、搜索、筛选与掌握标记 |
| `/glossary` | 78 个术语：六个分类、搜索与章节链接 |
| `/about` | 关于本书：课程覆盖与独立性、资料来源、隐私、许可与反馈 |
| `/sitemap.xml`、`/robots.txt` | 构建时自动生成的站点地图与爬虫规则 |

## 阅读体验

- 书籍式阅读器：章节侧栏、本章目录、阅读进度、已读标记、上次阅读位置、上一章 / 下一章
- 全书全文搜索：`⌘K` / `Ctrl+K` 或 `/` 打开，匹配标题、小节与正文，显示命中片段并定位到小节锚点；支持快捷入口与继续阅读
- 深色 / 浅色主题（`T`）、四档正文字号、专注模式（`F`，仅章节页）
- 章节 Markdown：代码块一键复制、标题锚点、表格横向滚动与 Callout 块
- 交互式 Agent 循环演示与 3 个实验室：Permission Lab（第 28 章）、Memory Lab（第 24 章）、选型罗盘（第 19、31 章）
- 自我测试：按类别 / 掌握状态筛选、搜索、全部展开 / 收起，掌握进度持久化
- 术语表：关键词搜索、分类筛选，术语链接到对应章节
- 学习路线：三条路线切换，展示阶段章节、交付物与过关检查
- 学习资料库：215 个资源按 10 个主题分类，支持关键词搜索、分类筛选与 9 份先读推荐
- 阅读进度、已读章节、上次阅读位置、正文字号、主题与自我测试掌握标记均只保存在浏览器 localStorage，无账号、无统计脚本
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
| 08 产品工程 | FastAPI 平台后端与多租户、SSE / WebSocket 与 AG-UI、React 控制台、Langfuse / Prometheus、Electron 架构与本地数据、签名与自动更新 |

## 学习路线

站点 `/roadmap` 提供三条路线，每条都包含阶段章节、本阶段交付物与过关检查：

| 路线 | 节奏 | 最终交付 |
| --- | --- | --- |
| 01 求职冲刺 | 14 天，每天约 2 小时 | 一个手写 Harness、一份项目 STAR 卡片、两道系统设计口述 |
| 02 工程实战 | 4 周，每周 8–10 小时 | 一个带审批、评测、追踪与成本统计的 Agent 服务，以及一份运行手册 |
| 03 架构师 | 8 周，每周 10 小时以上 | 参考架构图、三个递进作品、技术选型报告与治理规范 |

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
app/
  page.tsx             首页
  chapters/[slug]/     40 章阅读器
  roadmap/             学习路线
  resources/           学习资料库
  self-test/           64 道自我测试题
  glossary/            术语表
  about/               关于本书
content/
  curriculum.ts        章节与部分元数据
  chapters/*.md        40 章正文
  quizzes.ts           21 章 · 63 道章节自测题
  interview.ts         64 道自我测试题库（沿用 interview 命名）
  glossary.ts          78 个术语与 6 个分类
  roadmap.ts           三条学习路线
  resources.ts         215 个学习资料、10 个分类与 9 份先读推荐
components/
  layout/              站点头部与页脚
  home/                首页 Agent 循环与六个平面演示
  reader/              阅读器、侧栏、目录、章节自测
  markdown/            Markdown、代码块、Callout
  labs/                3 个交互实验室
  search/              全文搜索面板
  interview/           自我测试渲染（页面路由为 /self-test）
  glossary/            术语表浏览器
  roadmap/             学习路线面板
  resources/           学习资料浏览器
  ui/                  搜索入口、主题切换
  providers/           主题、字号、搜索与阅读进度状态
lib/
  site.ts              站点名称、描述、导航与默认地址
  chapters.ts          章节读取与目录生成
  markdown-split.ts    Callout / Lab 切分
scripts/
  build-search-index.ts  构建搜索索引
```

新增或修改章节后，更新 `content/curriculum.ts` 中对应条目，并重新构建搜索索引。章节正文支持：

- 标准 Markdown 标题（`##`、`###`）与 GFM 表格、列表、代码块
- Callout 块，支持 `insight`、`pitfall`、`interview`、`note`、`practice`、`warning`，例如：

```markdown
:::insight 标题
提示内容。
:::
```

- 交互 Lab 占位：`<!-- lab:permission -->`（第 28 章）、`<!-- lab:memory -->`（第 24 章）、`<!-- lab:framework-picker -->`（第 19、31 章）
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
- 搜索、主题切换、字号、专注模式、进度持久化、Permission Lab、Memory Lab、选型罗盘、章节自测、自我测试题筛选、术语表、路线切换
- 全部 40 章的目录锚点、Callout 与 Lab 渲染、内部链接可达性
- axe WCAG 2 A/AA 自动检查无 serious / critical 违规
- 21 个章节自测与 64 道自我测试题的交互可用性
- 最终一轮自动化检查：126 项通过、0 项失败；40 章内容与内部链接检查 0 问题

## 许可与声明

- 站点代码采用 [MIT License](LICENSE)。
- 除非另有说明，正文内容采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可。
- 引用的课程、第三方文档、商标与作品归各自所有者；本书与 DeepLearning.AI、LangChain、OpenWorker 等项目无隶属或背书关系。
- 书中的安全、合规与隐私内容为工程建议，不构成法律意见。

## 作者

[giscafer](https://github.com/giscafer)

发现错误或想补充案例，欢迎提 Issue 或 PR。
