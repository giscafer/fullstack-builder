import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Target } from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import RoadmapBoard from "@/components/roadmap/RoadmapBoard";
import { roadmapTracks } from "@/content/roadmap";
import { BOOK_STATS } from "@/content/curriculum";

export const metadata: Metadata = {
  title: "学习路线：14 天冲刺、4 周实战、8 周架构师",
  description:
    "按目标选择《全栈Builder》学习路线：14 天求职冲刺、4 周工程实战、8 周架构师进阶。每条路线都包含章节顺序、阶段交付物与过关检查。",
  alternates: { canonical: "/roadmap" },
};

export default function RoadmapPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <section className="page-hero">
          <div className="page-hero-inner">
            <p className="eyebrow">ROADMAP</p>
            <h1 className="page-title">
              别从第 1 页读到第 {BOOK_STATS.chapters} 页，
              <br />
              除非你时间很充裕。
            </h1>
            <p className="page-lead">
              同一本书，不同目标需要不同读法。先选一条能在两周内交付点东西的路线，
              再把剩下的章节当作长期查阅手册。
            </p>
            <div className="page-meta-row">
              <span>
                <Compass size={15} weight="bold" aria-hidden="true" />
                {roadmapTracks.length} 条路线
              </span>
              <span>
                <Target size={15} weight="bold" aria-hidden="true" />
                每条都有交付物与过关检查
              </span>
              <Link href="/#curriculum" className="text-link">
                查看全部章节
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="page-body">
          <RoadmapBoard />
          <aside className="page-note">
            <h2>怎么用这份路线</h2>
            <p>
              路线是默认建议，不是打卡任务。如果某一章你已经能用自己的话讲清楚，
              就跳过；如果做作品时卡住，就回到对应章节重读。判断标准只有一个：
              你能不能在工作或面试里，说清楚这个取舍。
            </p>
            <p>
              每条路线最后都有交付物。没有交付物的阅读，只会带来“好像懂了”的错觉。
            </p>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
