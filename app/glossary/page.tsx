import type { Metadata } from "next";
import { BookOpen, TreeStructure } from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import GlossaryBrowser from "@/components/glossary/GlossaryBrowser";
import { GLOSSARY_CATEGORIES, glossaryTerms } from "@/content/glossary";

export const metadata: Metadata = {
  title: "术语表：Agent Harness、Memory、安全与架构",
  description:
    "《全栈Builder》术语表：覆盖 Agent、Harness、LangGraph、MCP、Memory、RAG、Prompt Injection、沙箱、评测等核心概念，给出工程语境下的定义与对应章节。",
  alternates: { canonical: "/glossary" },
};

export default function GlossaryPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <section className="page-hero">
          <div className="page-hero-inner">
            <p className="eyebrow">GLOSSARY</p>
            <h1 className="page-title">
              把术语说人话，
              <br />
              也说到边界。
            </h1>
            <p className="page-lead">
              概念不是用来显得专业的。一个术语，如果你说不出它解决什么问题、和邻近概念差在哪、
              什么时候会失效，那它就还只是标签。
            </p>
            <div className="page-meta-row">
              <span>
                <BookOpen size={15} weight="bold" aria-hidden="true" />
                {glossaryTerms.length} 个术语
              </span>
              <span>
                <TreeStructure size={15} weight="bold" aria-hidden="true" />
                {GLOSSARY_CATEGORIES.length} 个分类
              </span>
              <span>定义均链接到对应章节</span>
            </div>
          </div>
        </section>

        <section className="page-body">
          <GlossaryBrowser />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
