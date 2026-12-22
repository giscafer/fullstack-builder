import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
} from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import HarnessLoop from "@/components/home/HarnessLoop";
import HarnessStack from "@/components/home/HarnessStack";
import CurriculumIndex from "@/components/home/CurriculumIndex";
import { BOOK_STATS } from "@/content/curriculum";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "全栈Builder｜从会调用模型，到能交付 Agent 系统",
  description: SITE.description,
  alternates: { canonical: "/" },
};

const PRINCIPLES = [
  {
    number: "01",
    title: "模型不是产品",
    text: "用户买的是“事情被做完”，不是一次漂亮的回答。任务拆解、工具、状态、审批与恢复，才是产品形态。",
  },
  {
    number: "02",
    title: "能力来自系统",
    text: "同一个模型，换一套上下文、工具与记忆策略，表现会像两个产品。工程的价值，是让能力稳定可重复。",
  },
  {
    number: "03",
    title: "边界定义信任",
    text: "没有权限边界的自动化，进不了真实业务。能读什么、能改什么、何时必须问人，要和能力一起设计。",
  },
];

const COURSE_LESSONS = [
  {
    number: "01",
    title: "Build an Agent by Wrapping an LLM with a Harness",
    detail: "循环、请求、工具调用与最终响应",
    minutes: "8m",
  },
  {
    number: "02",
    title: "Why Agent Harness Engineering",
    detail: "文件整理、编码、客服与领域创意 Agent",
    minutes: "8m",
  },
  {
    number: "03",
    title: "Agent Safety: Implementing Guardrails",
    detail: "执行前拦截、输出前脱敏、敏感动作审批",
    minutes: "8m",
  },
  {
    number: "04",
    title: "Agent Memory",
    detail: "偏好列表、跨会话复用与上下文压缩",
    minutes: "5m",
  },
  {
    number: "05",
    title: "Practice Build with Andrew",
    detail: "三阶段实践：Harness、Guardrails、Memory",
    minutes: "13m",
  },
];

const TRACKS = [
  {
    id: "sprint",
    label: "01 · 求职冲刺",
    title: "14 天，能讲清也能写出来",
    time: "每天 2 小时",
    route: "01–06 → 12–14 → 28 → 32–34",
    outcome: "手写 Harness + 两道系统设计题",
    description: "适合正在面试 Agent 应用开发、AI 全栈工程师，需要快速建立知识骨架和表达素材。",
  },
  {
    id: "builder",
    label: "02 · 工程实战",
    title: "4 周，上线一个内部 Agent 工具",
    time: "每周 8–10 小时",
    route: "03–06 → 09 → 12–19 → 27–30 → 35–40",
    outcome: "带审批、评测与追踪的可用服务",
    description: "适合已经在做 AI 应用，想把 Demo 推到生产，补上持久化、权限、沙箱和可观测性。",
  },
  {
    id: "architect",
    label: "03 · 架构师",
    title: "8 周，主导平台与治理",
    time: "每周 10 小时以上",
    route: "全书精读 + 第 35–40 章 + 三个递进作品 + 选型报告",
    outcome: "参考架构、成本模型与团队规范",
    description: "适合 Tech Lead、AI 应用架构师，需要在模型、框架、平台、安全与团队协作之间做长期取舍。",
  },
];

const SAMPLE_QUESTIONS = [
  {
    question: "Prompt Injection 为什么不能靠系统提示解决？",
    answer:
      "系统提示是模型输入的一部分，不是执行边界。只要不可信内容能进入上下文，模型就可能被诱导绕过指令。真正兜底的是工具权限、策略引擎、审批和执行沙箱：即使模型被说服，也无法读走密钥或把数据发出去。",
  },
  {
    question: "LangGraph 的 interrupt 与一次失败重试有什么区别？",
    answer:
      "重试是重新执行失败的动作，处理的是临时故障。interrupt 是图主动暂停、持久化当前状态，等待外部输入或人工决定后从检查点继续。前者关心可靠性，后者关心人机协作、审批和长流程中的可恢复性。",
  },
  {
    question: "Deep Agents 与 LangGraph 是什么关系？",
    answer:
      "Deep Agents 是构建在 LangChain 与 LangGraph 之上的 opinionated harness，自带规划、子 Agent、虚拟文件系统、上下文管理与记忆。LangGraph 提供状态图和持久化运行时；需要自定义控制流时，可以把 LangGraph 子图接进 Deep Agent，而不是二选一。",
  },
];

export default function HomePage() {
  const totalMinutes = BOOK_STATS.minutes;

  return (
    <>
      <SiteHeader />
      <main className="home-main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span className="status-dot" aria-hidden="true" />
              开源电子书 · 2026.12 版
            </p>
            <h1 id="hero-title" className="hero-title">
              <span className="hero-line">从会调用模型，</span>
              <span className="hero-line">
                到<span className="hero-mark">能交付</span>的系统。
              </span>
            </h1>
            <p className="hero-sub">
              {BOOK_STATS.chapters} 章，打通 Harness、LangGraph、Deep Agents、Memory、权限边界与平台 / 桌面交付。
            </p>
            <div className="hero-ctas">
              <Link
                href="/chapters/why-agent-harness"
                className="button button-primary button-large"
              >
                开始阅读
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </Link>
              <Link href="/roadmap" className="button button-ghost button-large">
                查看学习路线
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <HarnessLoop />
          </div>
        </section>

        <section className="stats-band" aria-label="全书数据">
          <div className="stats-grid">
            <div className="stat-cell">
              <strong>{String(BOOK_STATS.parts).padStart(2, "0")}</strong>
              <span>个部分</span>
            </div>
            <div className="stat-cell">
              <strong>{BOOK_STATS.chapters}</strong>
              <span>章系统内容</span>
            </div>
            <div className="stat-cell">
              <strong>60+</strong>
              <span>道自测题与答题要点</span>
            </div>
            <div className="stat-cell">
              <strong>{totalMinutes}</strong>
              <span>分钟精读</span>
            </div>
          </div>
        </section>

        <section className="section why-section" aria-labelledby="why-title">
          <div className="why-grid">
            <div className="why-left">
              <p className="eyebrow">WHY NOW</p>
              <h2 id="why-title">
                Prompt 是接口，
                <br />
                Harness 是系统。
              </h2>
              <p className="section-lead">
                Agent 的竞争，正在从“谁的提示词更巧”转向“谁能把模型的判断，
                接进真实工具、真实数据和真实权限里”。这也是面试官最想确认的部分。
              </p>
              <Link href="/chapters/why-agent-harness" className="text-link">
                读第 01 章：为什么是现在
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <div className="why-right">
              <figure className="pull-figure">
                <blockquote>
                  “模型负责判断，Harness
                  负责让判断变成可执行、可验证、可撤回的动作。”
                </blockquote>
                <figcaption>本书的核心命题</figcaption>
              </figure>
              <ol className="principle-list">
                {PRINCIPLES.map((principle) => (
                  <li key={principle.number}>
                    <span className="principle-num">{principle.number}</span>
                    <div>
                      <h3>{principle.title}</h3>
                      <p>{principle.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <div className="band">
          <section className="section stack-section" id="stack" aria-labelledby="stack-title">
            <div className="section-heading">
              <h2 id="stack-title">一个 Agent 产品，有六个平面。</h2>
              <p>
                面试里真正拉开差距的，是你能不能说清每一层在解决什么问题、失败时会发生什么、
                以及为什么这里需要工程而不是提示词。
              </p>
            </div>
            <HarnessStack />
          </section>
        </div>

        <section className="section curriculum-section" id="curriculum" aria-labelledby="curriculum-title">
          <div className="section-heading">
            <h2 id="curriculum-title">{BOOK_STATS.parts} 个部分，{BOOK_STATS.chapters} 章，一条完整路径。</h2>
            <p>
              从模型与工具的第一性原理，到课程全解、框架与 Harness，再到记忆、治理、架构面试与平台 / 桌面交付。
              你可以顺序读，也可以按问题跳读。
            </p>
          </div>
          <CurriculumIndex />
        </section>

        <div className="band band-course">
          <section className="section course-section" aria-labelledby="course-title">
            <div className="course-spotlight">
              <div className="course-copy">
                <p className="eyebrow">COURSE COMPANION</p>
                <h2 id="course-title">
                  把 DeepLearning.AI 的 Harness 课程，
                  <br />
                  读成一章不落的中文手册。
                </h2>
                <p className="section-lead">
                  完整覆盖 Andrew Ng 与 Rohit Prasad 的《Agent Harness Engineering》公开视频要点：
                  循环、动机、文件整理实战、Guardrails 与 Memory，再补上工程化与面试追问。
                </p>
                <ul className="course-points">
                  <li>
                    <Check size={15} weight="bold" aria-hidden="true" />
                    五节视频与 Practice Build 的逐步拆解
                  </li>
                  <li>
                    <Check size={15} weight="bold" aria-hidden="true" />
                    每个概念都连接到可复用架构与代码
                  </li>
                  <li>
                    <Check size={15} weight="bold" aria-hidden="true" />
                    独家补充：安全边界、评测、生产化与系统设计
                  </li>
                </ul>
                <div className="course-actions">
                  <Link
                    href="/chapters/course-overview"
                    className="button button-primary"
                  >
                    进入课程全解
                    <ArrowRight size={17} weight="bold" aria-hidden="true" />
                  </Link>
                  <a
                    href={SITE.courseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link"
                  >
                    查看原课程
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </a>
                </div>
                <p className="course-disclaimer">
                  课程内容与商标归 DeepLearning.AI 所有；本书为独立学习笔记与原创扩展，无隶属关系。
                </p>
              </div>

              <div className="course-index" aria-label="课程视频清单">
                <div className="course-index-head">
                  <span className="mini-label">课程公开视频</span>
                  <span>5 lessons · 1 practice build</span>
                </div>
                <ol>
                  {COURSE_LESSONS.map((lesson) => (
                    <li key={lesson.number}>
                      <span className="course-lesson-number">{lesson.number}</span>
                      <span className="course-lesson-body">
                        <strong>{lesson.title}</strong>
                        <small>{lesson.detail}</small>
                      </span>
                      <span className="course-lesson-minutes">{lesson.minutes}</span>
                    </li>
                  ))}
                </ol>
                <div className="course-index-foot">
                  <Minus size={14} weight="bold" aria-hidden="true" />
                  按官方课程页顺序整理 · 含代码示例、自测与术语表
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="section tracks-section" aria-labelledby="tracks-title">
          <div className="section-heading">
            <h2 id="tracks-title">不是读完就会，是做完才算。</h2>
            <p>
              三条路线共用同一套章节，时间、顺序与交付物不同。别同时追三条线，
              先选一条能在两周内交付点东西的。
            </p>
          </div>
          <div className="tracks-list">
            {TRACKS.map((track) => (
              <article key={track.id} className="track-row">
                <div className="track-label">
                  <span>{track.label}</span>
                  <small>{track.time}</small>
                </div>
                <div className="track-main">
                  <h3>{track.title}</h3>
                  <p>{track.description}</p>
                </div>
                <div className="track-detail">
                  <span className="track-detail-label">章节路线</span>
                  <p>{track.route}</p>
                  <span className="track-detail-label">交付物</span>
                  <p>{track.outcome}</p>
                </div>
                <Link href={`/roadmap#${track.id}`} className="track-link">
                  查看安排
                  <ArrowRight size={15} weight="bold" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <div className="band">
          <section className="section interview-section" aria-labelledby="interview-title">
            <div className="interview-grid">
              <div className="interview-copy">
                <h2 id="interview-title">
                  面试官要的，不是你会背概念，
                  <br />
                  而是你会做取舍。
                </h2>
                <p className="section-lead">
                  60 多道题按基础、框架、架构、安全与行为分组，每题都有可直接复述的答案要点。
                  先自己答一遍，再看展开。
                </p>
                <Link href="/self-test" className="button button-primary">
                  进入自我测试
                  <ArrowRight size={17} weight="bold" aria-hidden="true" />
                </Link>
              </div>

              <div className="interview-samples">
                {SAMPLE_QUESTIONS.map((item, index) => (
                  <details key={item.question} className="sample-question">
                    <summary>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      {item.question}
                    </summary>
                    <p>{item.answer}</p>
                  </details>
                ))}
                <p className="interview-hint">
                  更多题目见 <Link href="/self-test">自我测试</Link> 页面，可按主题筛选、逐题标记掌握程度。
                </p>
              </div>
            </div>
          </section>
        </div>

        <section className="section tracks-section" aria-labelledby="library-title">
          <div className="section-heading">
            <h2 id="library-title">读完之后，留下三样东西。</h2>
            <p>
              面试官不会追问你收藏了多少篇文章，但会追问你做过什么、为什么这样做、哪里失败过。
            </p>
          </div>
          <div className="deliverable-grid">
            <article className="deliverable">
              <span className="deliverable-num">A</span>
              <h3>一个手写 Harness</h3>
              <p>不依赖框架实现循环、工具注册、审批中断与上下文预算，证明你理解机制，而不是只会调 API。</p>
              <Link href="/chapters/build-a-harness" className="text-link">
                对应第 05 章 <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </Link>
            </article>
            <article className="deliverable">
              <span className="deliverable-num">B</span>
              <h3>一个生产级 Agent 服务</h3>
              <p>带持久化、流式、human-in-the-loop、重试、幂等、追踪与评测，跑在一个真实场景里。</p>
              <Link href="/chapters/service-and-deploy" className="text-link">
                对应第 16 章 <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </Link>
            </article>
            <article className="deliverable">
              <span className="deliverable-num">C</span>
              <h3>一份安全与选型报告</h3>
              <p>画出威胁模型与权限边界，解释为什么选这套框架、模型和存储，并给出成本与失败恢复方案。</p>
              <Link href="/chapters/reference-architecture" className="text-link">
                对应第 31 章 <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </section>

        <section className="final-cta" aria-labelledby="final-title">
          <div className="final-cta-inner">
            <div>
              <h2 id="final-title">别再收藏第 27 篇 Agent 教程了。</h2>
              <p>
                从第一性原理开始，读完、做完、讲清楚。
                你需要的不是更多信息，而是一张能指导取舍的地图。
              </p>
            </div>
            <div className="final-actions">
              <Link
                href="/chapters/why-agent-harness"
                className="button button-primary button-large"
              >
                开始阅读
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </Link>
              <a
                href={SITE.github}
                target="_blank"
                rel="noreferrer"
                className="button button-ghost button-large"
              >
                查看 GitHub 源码
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
