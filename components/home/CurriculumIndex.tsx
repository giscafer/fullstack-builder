"use client";

import Link from "next/link";
import { Check, Clock } from "@phosphor-icons/react";
import {
  chapters,
  chapterPath,
  formatChapterNumber,
  parts,
} from "@/content/curriculum";
import { useReader } from "@/components/providers/AppProviders";

export default function CurriculumIndex() {
  const { isComplete, hydrated } = useReader();
  const grouped = parts.map((part) => ({
    part,
    items: chapters.filter((chapter) => chapter.partId === part.id),
  }));

  return (
    <div className="curriculum-index">
      {grouped.map(({ part, items }) => (
        <section
          key={part.id}
          className="part-row"
          style={{ "--part-color": part.color } as React.CSSProperties}
          aria-labelledby={`part-title-${part.id}`}
        >
          <div className="part-meta">
            <span className="part-label">Part {part.number}</span>
            <h3 id={`part-title-${part.id}`}>{part.title}</h3>
            <p className="part-subtitle">{part.subtitle}</p>
            <p className="part-description">{part.description}</p>
            <span className="part-count">
              {items.length} 章 · 约{" "}
              {items.reduce((total, item) => total + item.minutes, 0)} 分钟
            </span>
          </div>

          <ol className="part-chapters">
            {items.map((chapter) => {
              const done = hydrated && isComplete(chapter.slug);
              return (
                <li key={chapter.slug}>
                  <Link href={chapterPath(chapter.slug)} className="part-chapter">
                    <span className="part-chapter-number">
                      {formatChapterNumber(chapter.number)}
                    </span>
                    <span className="part-chapter-body">
                      <strong>{chapter.title}</strong>
                      <small>{chapter.summary}</small>
                    </span>
                    <span className="part-chapter-meta">
                      <span className="part-chapter-tags">
                        {chapter.tags.slice(0, 2).map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </span>
                      <span className="part-chapter-info">
                        <Clock size={12} aria-hidden="true" />
                        {chapter.minutes} 分钟
                      </span>
                    </span>
                    <span
                      className={`part-chapter-done ${done ? "is-done" : ""}`}
                      aria-label={done ? "已读完" : "未读完"}
                    >
                      {done ? <Check size={13} weight="bold" aria-hidden="true" /> : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
