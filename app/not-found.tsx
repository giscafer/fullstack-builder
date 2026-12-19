import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass } from "@phosphor-icons/react/dist/ssr";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="not-found">
        <div className="not-found-inner">
          <p className="eyebrow">404 · LOST IN CONTEXT</p>
          <h1>
            这个页面，
            <br />
            不在这本书里。
          </h1>
          <p>
            可能是链接旧了，也可能这个章节还没写。别在大厅里打转，回到地图上找路。
          </p>
          <div className="not-found-actions">
            <Link href="/" className="button button-primary">
              <ArrowLeft size={17} weight="bold" aria-hidden="true" />
              回到首页
            </Link>
            <Link href="/#curriculum" className="button button-ghost">
              查看全书目录
              <ArrowRight size={17} weight="bold" aria-hidden="true" />
            </Link>
          </div>
          <div className="not-found-links">
            <span>
              <Compass size={14} weight="bold" aria-hidden="true" />
              或者从这些入口开始
            </span>
            <Link href="/roadmap">学习路线</Link>
            <Link href="/interview">面试题库</Link>
            <Link href="/glossary">术语表</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
