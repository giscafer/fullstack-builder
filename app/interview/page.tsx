import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChatsCircle, Fire } from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import InterviewBank from "@/components/interview/InterviewBank";
import { INTERVIEW_CATEGORIES, interviewQuestions } from "@/content/interview";

export const metadata: Metadata = {
  title: "面试题库：64 道 Agent 工程题，练取舍而不是背答案",
  description:
    "64 道 Agent 全栈与 AI 应用架构面试题，覆盖基础原理、框架与运行时、架构与工程、安全与治理、行为与项目。每题包含可复述的答题要点，支持按类别筛选、搜索与掌握标记。",
  alternates: { canonical: "/interview" },
};

export default function InterviewPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <section className="page-hero">
          <div className="page-hero-inner">
            <p className="eyebrow">INTERVIEW BANK</p>
            <h1 className="page-title">
              {interviewQuestions.length} 道题，
              <br />
              不背答案，练取舍。
            </h1>
            <p className="page-lead">
              每个问题都来自真实的工程边界：模型、工具、状态、权限、评测。
              先别看答案，用 2 分钟口述你的版本，再展开对照要点。
            </p>
            <div className="page-meta-row">
              {INTERVIEW_CATEGORIES.map((category) => (
                <span key={category.id}>
                  {category.label}{" "}
                  <strong>
                    {interviewQuestions.filter((question) => question.category === category.id).length}
                  </strong>
                </span>
              ))}
              <Link href="/chapters/interview-playbook" className="text-link">
                先看答题方法
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="page-body">
          <div className="interview-tips">
            <div>
              <Fire size={19} weight="fill" aria-hidden="true" />
              <p>
                <strong>高频题</strong>带“高频”标记，优先练到能画图、能举反例、能说取舍。
                行为题没有标准答案，用你自己的真实项目替换示例。
              </p>
            </div>
            <div>
              <ChatsCircle size={19} weight="fill" aria-hidden="true" />
              <p>
                “标记掌握”只是你的复习进度，保存在当前浏览器，不会上传。
                建议每道题至少隔一天再答一次，避免短期记忆造成的假熟练。
              </p>
            </div>
          </div>
          <InterviewBank />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
