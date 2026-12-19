"use client";

import Link from "next/link";
import {
  CaretDown,
  Check,
  Circle,
  X,
} from "@phosphor-icons/react";
import {
  chapterPath,
  formatChapterNumber,
  parts,
  chapters,
} from "@/content/curriculum";
import { useReader } from "@/components/providers/AppProviders";
import { useEffect, useMemo, useRef, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";

export default function ChapterSidebar({
  currentSlug,
  open,
  onClose,
}: {
  currentSlug: string;
  open: boolean;
  onClose: () => void;
}) {
  const {
    completed,
    isComplete,
    totalChapters,
    lastRead,
    openSearch,
  } = useReader();
  const currentChapter = chapters.find((chapter) => chapter.slug === currentSlug);
  const [openParts, setOpenParts] = useState<Set<string>>(
    () => new Set([currentChapter?.partId ?? "orientation"]),
  );
  const activeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (currentChapter) {
      setOpenParts((current) => {
        if (current.has(currentChapter.partId)) return current;
        const next = new Set(current);
        next.add(currentChapter.partId);
        return next;
      });
    }
  }, [currentChapter]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      activeRef.current?.scrollIntoView({ block: "nearest" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, currentSlug]);

  const grouped = useMemo(
    () =>
      parts.map((part) => ({
        part,
        items: chapters.filter((chapter) => chapter.partId === part.id),
      })),
    [],
  );

  const progress = (completed.length / totalChapters) * 100;

  function togglePart(partId: string) {
    setOpenParts((current) => {
      const next = new Set(current);
      if (next.has(partId)) next.delete(partId);
      else next.add(partId);
      return next;
    });
  }

  return (
    <aside
      id="chapter-sidebar"
      className={`chapter-sidebar ${open ? "is-open" : ""}`}
      aria-label="全书目录"
    >
      <div className="sidebar-head">
        <Link href="/" className="sidebar-brand" onClick={onClose}>
          <span className="brand-mark">FSB</span>
          <span>
            <strong>全栈Builder</strong>
            <small>Agent 工程与架构自测手册</small>
          </span>
        </Link>
        <button
          type="button"
          className="icon-button sidebar-close"
          onClick={onClose}
          aria-label="收起源目录"
        >
          <X size={20} weight="bold" />
        </button>
      </div>

      <div className="sidebar-progress">
        <div className="sidebar-progress-row">
          <span>学习进度</span>
          <strong>
            {completed.length}
            <span> / {totalChapters} 章</span>
          </strong>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={totalChapters}
          aria-valuenow={completed.length}
          aria-label="已读完章节数"
        >
          <span style={{ width: `${Math.max(progress, completed.length ? 2 : 0)}%` }} />
        </div>
        <p className="sidebar-progress-note">
          {lastRead ? `上次读到：${lastRead.title}` : "从任意一章开始，进度只保存在你的浏览器里。"}
        </p>
      </div>

      <nav className="sidebar-nav">
        <ol className="sidebar-parts">
          {grouped.map(({ part, items }) => {
            const isOpen = openParts.has(part.id);
            const doneCount = items.filter((item) => isComplete(item.slug)).length;
            const isCurrentPart = part.id === currentChapter?.partId;
            return (
              <li key={part.id} className={isCurrentPart ? "is-current-part" : ""}>
                <button
                  type="button"
                  className="sidebar-part-toggle"
                  onClick={() => togglePart(part.id)}
                  aria-expanded={isOpen}
                  aria-controls={`part-${part.id}`}
                >
                  <span className="sidebar-part-number">{part.number}</span>
                  <span className="sidebar-part-title">
                    <strong>{part.title}</strong>
                    <small>{part.subtitle}</small>
                  </span>
                  <span className="sidebar-part-count" aria-label={`${doneCount}/${items.length} 章已读`}>
                    {doneCount > 0 ? `${doneCount}/` : ""}
                    {items.length}
                  </span>
                  <span className={`sidebar-caret ${isOpen ? "is-open" : ""}`} aria-hidden="true">
                    <CaretDown size={12} weight="bold" />
                  </span>
                </button>
                {isOpen && (
                  <ol id={`part-${part.id}`} className="sidebar-chapters">
                    {items.map((chapter) => {
                      const active = chapter.slug === currentSlug;
                      const done = isComplete(chapter.slug);
                      return (
                        <li key={chapter.slug}>
                          <Link
                            ref={active ? activeRef : undefined}
                            href={chapterPath(chapter.slug)}
                            className={`sidebar-chapter-link ${active ? "is-active" : ""}`}
                            aria-current={active ? "page" : undefined}
                            onClick={onClose}
                          >
                            <span className="sidebar-chapter-number">
                              {formatChapterNumber(chapter.number)}
                            </span>
                            <span className="sidebar-chapter-title">{chapter.title}</span>
                            <span
                              className={`sidebar-check ${done ? "is-done" : ""}`}
                              aria-label={done ? "已读完" : "未读完"}
                            >
                              {done ? (
                                <Check size={12} weight="bold" aria-hidden="true" />
                              ) : (
                                <Circle size={9} weight="regular" aria-hidden="true" />
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="sidebar-foot">
        <button type="button" className="sidebar-search" onClick={openSearch}>
          <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
          <span>搜索全书内容</span>
          <kbd>⌘K</kbd>
        </button>
        <div className="sidebar-foot-links">
          <Link href="/about" onClick={onClose}>
            关于本书
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/self-test" onClick={onClose}>
            自我测试
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/glossary" onClick={onClose}>
            术语表
          </Link>
        </div>
      </div>
    </aside>
  );
}
