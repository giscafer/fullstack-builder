import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Code,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import { BOOK_STATS } from "@/content/curriculum";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "关于本书：来源、独立性与工程说明",
  description:
    "《全栈Builder》是一本关于 Agent 工程与架构实践与自测的开源电子书。了解它的课程覆盖范围、资料来源、独立性声明、隐私设计与反馈方式。",
  alternates: { canonical: "/about" },
};

const SOURCE_GROUPS = [
  {
    title: "课程与 Harness",
    links: [
      {
        label: "DeepLearning.AI：Agent Harness Engineering",
        href: "https://www.deeplearning.ai/courses/agent-harness-engineering",
        note: "课程主页。本书第 02 部分对公开视频要点做了系统整理。",
      },
      {
        label: "OpenWorker",
        href: "https://github.com/andrewyng/openworker",
        note: "课程使用的 Harness SDK 与桌面应用开源仓库。",
      },
      {
        label: "OpenWorker Harness SDK",
        href: "https://github.com/andrewyng/openworker/tree/main/harness",
        note: "运行时架构、审批、会话、沙箱与部署文档。",
      },
    ],
  },
  {
    title: "框架与运行时",
    links: [
      {
        label: "LangChain Docs",
        href: "https://docs.langchain.com/oss/python/langchain/overview",
        note: "模型、工具、Agent 与 Middleware。",
      },
      {
        label: "LangGraph Docs",
        href: "https://docs.langchain.com/oss/python/langgraph/overview",
        note: "状态图、持久化、中断、流式与多 Agent。",
      },
      {
        label: "Deep Agents Docs",
        href: "https://docs.langchain.com/oss/python/deepagents/overview",
        note: "规划、子 Agent、文件系统、上下文管理、技能与记忆。",
      },
      {
        label: "Model Context Protocol",
        href: "https://modelcontextprotocol.io",
        note: "MCP 规范、SDK 与安全最佳实践。",
      },
    ],
  },
  {
    title: "记忆与检索",
    links: [
      {
        label: "LangMem",
        href: "https://langchain-ai.github.io/langmem/",
        note: "LangChain 生态的记忆工具与后台记忆管理。",
      },
      {
        label: "Mem0",
        href: "https://docs.mem0.ai/",
        note: "面向 AI 应用的记忆层。",
      },
      {
        label: "Letta",
        href: "https://docs.letta.com/",
        note: "有状态 Agent 与可编辑记忆块。",
      },
      {
        label: "Zep / Graphiti",
        href: "https://github.com/getzep/graphiti",
        note: "面向 Agent 的时序知识图谱。",
      },
    ],
  },
  {
    title: "安全、可靠性与其他",
    links: [
      {
        label: "OWASP Top 10 for LLM Applications",
        href: "https://genai.owasp.org/llm-top-10/",
        note: "LLM 应用风险清单。",
      },
      {
        label: "Simon Willison：The lethal trifecta",
        href: "https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/",
        note: "私有数据、不可信内容与外发能力组合风险。",
      },
      {
        label: "OpenAI Agents SDK",
        href: "https://openai.github.io/openai-agents-python/",
        note: "轻量 Agent 构建组件。",
      },
      {
        label: "Claude Agent SDK",
        href: "https://docs.claude.com/en/api/agent-sdk/overview",
        note: "面向自动化与编码任务的 Agent SDK。",
      },
      {
        label: "OpenTelemetry GenAI Semantic Conventions",
        href: "https://opentelemetry.io/docs/specs/semconv/gen-ai/",
        note: "模型与 Agent 调用追踪的通用语义约定。",
      },
    ],
  },
];

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <section className="page-hero">
          <div className="page-hero-inner">
            <p className="eyebrow">ABOUT THE BOOK</p>
            <h1 className="page-title">
              关于这本
              <br />
              写给 Builder 的书。
            </h1>
            <p className="page-lead">
              《全栈Builder》是一本开源电子书，关注一件事：
              怎样把模型的判断，做成可执行、可验证、可撤回、可运营的系统。
            </p>
            <div className="page-meta-row">
              <span>
                <BookOpen size={15} weight="bold" aria-hidden="true" />
                {BOOK_STATS.parts} 部分 · {BOOK_STATS.chapters} 章
              </span>
              <span>
                <Code size={15} weight="bold" aria-hidden="true" />
                开源在 GitHub
              </span>
              <span>更新于 {SITE.updated}</span>
            </div>
          </div>
        </section>

        <section className="page-body about-layout">
          <article className="about-content">
            <h2>它想解决什么问题</h2>
            <p>
              关于 Agent 的内容已经很多，但多数要么停在 Prompt 技巧，要么直接跳到框架 API。
              这本书试图补上中间那层：为什么需要 Harness、循环的边界在哪里、
              上下文如何管理、工具怎样设计、状态如何恢复、权限放在哪里、如何评测与计算成本。
            </p>
            <p>
              它按“学完能用、工作能做”的标准组织内容，而不是按 API 文档组织。
              每一章尽量回答三件事：解决什么问题、在哪些约束下做何取舍、失败时会发生什么。
            </p>

            <h2>课程覆盖与独立性</h2>
            <p>
              第 02 部分系统覆盖 DeepLearning.AI 的课程
              《Agent Harness Engineering: Build an agent by wrapping an LLM with a harness》
              的公开视频内容，包括 Agentic loop、Harness 范围、文件整理实战、Guardrails、
              Memory 与 Practice Build。
            </p>
            <p>
              课程页的 Review Questions 与 Glossary 需要登录课程后查看。本书中的自测题、
              自我测试与术语表为独立编写的学习材料，不是官方题目或官方答案。
              本书与 DeepLearning.AI 没有隶属、合作或背书关系；课程名称、课程内容与相关商标归其所有者。
            </p>

            <h2>内容什么时候会过时</h2>
            <p>
              框架 API 变化很快，本书会优先解释稳定的机制与边界，再给出示例。
              示例中的模型名、方法签名与包版本以写作时（{SITE.updated}）的公开文档为准，
              运行前请以官方文档与 changelog 为准。
            </p>
            <p>
              如果某一个 API 已经变化，机制部分仍然成立；
              如果某个判断已经过时，欢迎指出并补充新的证据。
            </p>

            <h2>隐私与阅读数据</h2>
            <p>
              本书是静态站点。阅读进度、已读章节、字号偏好与“已掌握”标记只保存在你当前浏览器的
              localStorage 中，不会上传到服务器。本站没有账号系统、广告脚本或第三方统计脚本。
            </p>
            <p>
              搜索在浏览器内完成；搜索索引是构建时生成的静态文件。
              如果你清空浏览器数据，进度会一起清除。
            </p>

            <h2>工程与内容许可</h2>
            <p>
              站点使用 Next.js App Router、React、Tailwind CSS 与自建 Markdown 渲染组件构建，
              源码公开在 GitHub，界面与交互均可审查。
            </p>
            <p>
              除非另有说明，本书正文采用 CC BY-NC-SA 4.0 许可，代码示例采用 MIT 许可。
              引用、转述的课程与第三方文档版权归各自所有者，使用前请遵守其条款。
            </p>

            <h2>反馈与勘误</h2>
            <p>
              发现事实错误、链接失效、代码无法运行或表述不清，欢迎在 GitHub 提 Issue 或 PR。
              反馈时请尽量附上章节、具体段落与依据，这会显著加快修正。
            </p>
            <div className="about-actions">
              <a
                href={`${SITE.github}/issues`}
                target="_blank"
                rel="noreferrer"
                className="button button-primary"
              >
                提 Issue
                <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
              </a>
              <a
                href={SITE.github}
                target="_blank"
                rel="noreferrer"
                className="button button-ghost"
              >
                查看源码
              </a>
            </div>
          </article>

          <aside className="about-sidebar">
            <div className="about-card">
              <p className="mini-label">这本书的底线</p>
              <h3>不把模型当安全边界</h3>
              <p>
                所有权限、审批与隔离都落在代码、策略与执行环境里。模型可以判断，
                但不能决定自己是否越权。
              </p>
            </div>

            <div className="about-card">
              <p className="mini-label">主编与维护</p>
              <h3>{SITE.author}</h3>
              <p>
                可在 GitHub 找到我的其他项目与反馈入口。本书内容与更新记录公开可追溯。
              </p>
              <a href={SITE.authorUrl} target="_blank" rel="noreferrer" className="text-link">
                访问 GitHub 主页
                <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
              </a>
            </div>

            <div className="about-card">
              <p className="mini-label">使用建议</p>
              <ul className="about-checklist">
                <li>
                  <Check size={14} weight="bold" aria-hidden="true" />
                  先选一条路线，不要同时追三条
                </li>
                <li>
                  <Check size={14} weight="bold" aria-hidden="true" />
                  读到安全问题就停下来画威胁模型
                </li>
                <li>
                  <Check size={14} weight="bold" aria-hidden="true" />
                  每个作品都要有可验证的验收标准
                </li>
                <li>
                  <Check size={14} weight="bold" aria-hidden="true" />
                  面试前用自测题练口述，不要默读
                </li>
              </ul>
            </div>

            <div className="about-card">
              <p className="mini-label">扩展阅读</p>
              <h3>学习资料库</h3>
              <p>
                按主题整理的官方文档、源码、课程、论文与社区入口，适合在读书之外继续深挖。
              </p>
              <Link href="/resources" className="text-link">
                浏览全部资料
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <Link href="/#curriculum" className="text-link">
              回到全书目录
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </aside>
        </section>

        <section className="page-body about-sources">
          <div className="page-section-head">
            <p className="mini-label">SOURCES</p>
            <h2>主要资料来源</h2>
            <p>
              本书是学习笔记与原创扩展，不是上述项目的官方文档。
              版本变化时，请优先以来源文档为准。
            </p>
          </div>
          <div className="source-grid">
            {SOURCE_GROUPS.map((group) => (
              <div key={group.title} className="source-group">
                <h3>{group.title}</h3>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} target="_blank" rel="noreferrer">
                        {link.label}
                        <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                      </a>
                      <p>{link.note}</p>
                    </li>
                  ))}
                  {group.title === "安全、可靠性与其他" ? (
                    <li>
                      <span className="source-shield">
                        <ShieldCheck size={15} weight="bold" aria-hidden="true" />
                        安全建议不构成法律或合规意见
                      </span>
                    </li>
                  ) : null}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
