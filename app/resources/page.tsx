import type { Metadata } from "next";
import {
  Books,
  SquaresFour,
  Star,
} from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import ResourcesBrowser from "@/components/resources/ResourcesBrowser";
import { RESOURCE_STATS } from "@/content/resources";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "学习资料库：Agent 开发与 AI 工程资源导航",
  description:
    "《全栈Builder》学习资料库：精选 LangChain、LangGraph、Deep Agents、Langfuse、Hugging Face、MCP、RAG、评测、安全与全栈工程等官方文档、源码、课程与论文，按主题分类并支持搜索。",
  alternates: { canonical: "/resources" },
};

export default function ResourcesPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <section className="page-hero">
          <div className="page-hero-inner">
            <p className="eyebrow">RESOURCES</p>
            <h1 className="page-title">
              把官方文档，
              <br />
              放在伸手可及的地方。
            </h1>
            <p className="page-lead">
              从 LangChain、LangGraph、Deep Agents 到 Langfuse、Hugging Face、
              MCP、评测与安全，这里按学习路径整理了 {RESOURCE_STATS.total} 个一手资料：
              官方文档、开源仓库、课程、论文与社区精选。需要时按主题查找，不必在收藏夹里翻找。
            </p>
            <div className="page-meta-row">
              <span>
                <Books size={15} weight="bold" aria-hidden="true" />
                <strong>{RESOURCE_STATS.total}</strong> 个精选资料
              </span>
              <span>
                <SquaresFour size={15} weight="bold" aria-hidden="true" />
                <strong>{RESOURCE_STATS.categories}</strong> 个主题分类
              </span>
              <span>
                <Star size={15} weight="bold" aria-hidden="true" />
                <strong>{RESOURCE_STATS.featured}</strong> 份先读推荐
              </span>
              <span>更新于 {SITE.updated}</span>
            </div>
          </div>
        </section>

        <section className="page-body">
          <ResourcesBrowser />
          <aside className="page-note">
            <h2>怎么用这份资料库</h2>
            <p>
              这里优先收录官方文档、源码仓库与可验证的一手资料，其次才是教程和社区内容。
              阅读时先看官方文档建立主线，再用课程和文章补齐直觉，最后回到源码确认细节。
            </p>
            <p>
              框架与模型服务变化很快，链接对应的页面结构和版本会更新。
              如果发现失效链接、分类不合适或值得补充的资料，欢迎在 GitHub 提 Issue 或 PR。
            </p>
            <p>
              资料只是入口，不是学习成果。读完后回到对应章节，把概念放进自己的作品或口述里，
              才算真正掌握。
            </p>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
