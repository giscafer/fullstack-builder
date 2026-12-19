"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  Circle,
} from "@phosphor-icons/react";
import ChapterSidebar from "@/components/reader/ChapterSidebar";
import ReaderTopbar from "@/components/reader/ReaderTopbar";
import TableOfContents from "@/components/reader/TableOfContents";
import { useReader } from "@/components/providers/AppProviders";
import {
  chapterPath,
  formatChapterNumber,
  type Chapter,
  type ChapterWithPart,
} from "@/content/curriculum";
import type { TocItem } from "@/lib/types";

type Props = {
  chapter: ChapterWithPart;
  toc: TocItem[];
  previous: Chapter | null;
  next: Chapter | null;
  children: React.ReactNode;
};

export default function ChapterShell({
  chapter,
  toc,
  previous,
  next,
  children,
}: Props) {
  const {
    focusMode,
    markRead,
    isComplete,
    toggleComplete,
    hydrated,
  } = useReader();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const complete = isComplete(chapter.slug);

  useEffect(() => {
    if (!hydrated) return;
    markRead(chapter.slug, chapter.title);
  }, [chapter.slug, chapter.title, hydrated, markRead]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [chapter.slug]);

  return (
    <div
      className={`reader-shell ${focusMode ? "is-focus" : ""} ${
        sidebarOpen ? "sidebar-visible" : ""
      }`}
    >
      <a className="skip-link" href="#chapter-content">
        跳到正文
      </a>
      <ChapterSidebar
        currentSlug={chapter.slug}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="关闭目录"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="reader-canvas">
        <ReaderTopbar onMenu={() => setSidebarOpen(true)} sidebarOpen={sidebarOpen} />

        <div className="reader-grid">
          <main id="chapter-content" className="reader-article" tabIndex={-1}>
            {children}

            <footer className="chapter-end">
              <div className="chapter-complete-panel">
                <div className="chapter-complete-copy">
                  <p className="mini-label">读完了这一章</p>
                  <h2>把理解，变成一个确定的小进度。</h2>
                  <p>
                    标记后会出现在左侧进度里，也会成为你的面试复习清单。
                    进度只保存在当前浏览器。
                  </p>
                </div>
                <button
                  type="button"
                  className={`complete-button ${complete ? "is-done" : ""}`}
                  onClick={() => toggleComplete(chapter.slug)}
                  aria-pressed={complete}
                  disabled={!hydrated}
                >
                  {complete ? (
                    <CheckCircle size={20} weight="fill" aria-hidden="true" />
                  ) : (
                    <Circle size={20} weight="bold" aria-hidden="true" />
                  )}
                  {complete ? "已读，继续保持" : "标记为已读"}
                </button>
              </div>

              <nav className="chapter-pager" aria-label="章节翻页">
                {previous ? (
                  <Link
                    href={chapterPath(previous.slug)}
                    className="pager-card pager-prev"
                  >
                    <span className="pager-direction">
                      <ArrowLeft size={15} weight="bold" aria-hidden="true" />
                      上一章
                    </span>
                    <span className="pager-number">
                      {formatChapterNumber(previous.number)}
                    </span>
                    <strong>{previous.title}</strong>
                  </Link>
                ) : (
                  <Link href="/#curriculum" className="pager-card pager-prev">
                    <span className="pager-direction">
                      <ArrowLeft size={15} weight="bold" aria-hidden="true" />
                      返回
                    </span>
                    <span className="pager-number">00</span>
                    <strong>全书目录</strong>
                  </Link>
                )}
                {next ? (
                  <Link
                    href={chapterPath(next.slug)}
                    className="pager-card pager-next"
                  >
                    <span className="pager-direction">
                      下一章
                      <ArrowRight size={15} weight="bold" aria-hidden="true" />
                    </span>
                    <span className="pager-number">
                      {formatChapterNumber(next.number)}
                    </span>
                    <strong>{next.title}</strong>
                    <span className="pager-next-hint">
                      {next.partId === chapter.partId
                        ? "继续同一部分"
                        : "进入下一部分"}
                    </span>
                  </Link>
                ) : (
                  <Link href="/roadmap" className="pager-card pager-next">
                    <span className="pager-direction">
                      下一步
                      <ArrowRight size={15} weight="bold" aria-hidden="true" />
                    </span>
                    <span className="pager-number">GO</span>
                    <strong>按 30 天计划做完作品集</strong>
                    <span className="pager-next-hint">从读到做</span>
                  </Link>
                )}
              </nav>

              <div className="chapter-end-note">
                <Check size={15} weight="bold" aria-hidden="true" />
                内容基于公开资料整理与原创扩展。发现错误，欢迎在 GitHub 提 Issue。
              </div>
            </footer>
          </main>

          <aside className="reader-toc-wrap" aria-label="章节导航">
            <TableOfContents items={toc} />
            <div className="toc-study-card">
              <div className="toc-study-head">
                <span className="status-dot" aria-hidden="true" />
                <span>{chapter.level} · 约 {chapter.minutes} 分钟</span>
              </div>
              <p>
                读完别急着翻页。试着用一句话向别人解释：
                <strong>{chapter.tags[0]}</strong> 解决了什么问题。
              </p>
              <Link href="/interview">去题库练同类题 <ArrowRight size={13} aria-hidden="true" /></Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
