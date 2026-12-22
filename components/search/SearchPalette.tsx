"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  CircleNotch,
  FileText,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import { useReader } from "@/components/providers/AppProviders";
import { chapterPath } from "@/content/curriculum";

type SearchDoc = {
  slug: string;
  number: number;
  title: string;
  part: string;
  heading: string;
  headingId: string;
  text: string;
};

const QUICK_LINKS = [
  { href: "/chapters/why-agent-harness", label: "开始阅读", hint: "从第 01 章进入全书" },
  { href: "/roadmap", label: "学习路线", hint: "三条路线与时间安排" },
  { href: "/resources", label: "学习资料", hint: "官方文档、源码与课程导航" },
  { href: "/self-test", label: "自我测试", hint: "按主题刷题与自检" },
  { href: "/glossary", label: "术语表", hint: "快速查概念" },
  { href: "/about", label: "关于本书", hint: "来源、更新与版权" },
];

const SUGGESTIONS = ["interrupt", "MCP", "权限边界", "Memory", "Deep Agents", "Prompt Injection"];

function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getExcerpt(text: string, query: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!query) return clean.slice(0, 130);
  const index = normalize(clean).indexOf(normalize(query));
  if (index < 0) return clean.slice(0, 130);
  const start = Math.max(0, index - 46);
  const end = Math.min(clean.length, index + query.length + 84);
  return `${start > 0 ? "…" : ""}${clean.slice(start, end)}${end < clean.length ? "…" : ""}`;
}

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const cleaned = terms.filter(Boolean).map(escapeRegex);
  if (cleaned.length === 0) return <>{text}</>;
  const regex = new RegExp(`(${cleaned.join("|")})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, index) =>
        cleaned.some((term) => new RegExp(`^${term}$`, "i").test(part)) ? (
          <mark key={`${part}-${index}`}>{part}</mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

export default function SearchPalette() {
  const router = useRouter();
  const { searchOpen, closeSearch, lastRead } = useReader();
  const [index, setIndex] = useState<SearchDoc[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    setQuery("");
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    if (index === null && !loading) {
      setLoading(true);
      setFailed(false);
      fetch("/search-index.json")
        .then((response) => {
          if (!response.ok) throw new Error("Search index unavailable");
          return response.json() as Promise<SearchDoc[]>;
        })
        .then((docs) => setIndex(docs))
        .catch(() => setFailed(true))
        .finally(() => setLoading(false));
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
    };
    // The index is intentionally loaded only once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchOpen]);

  const normalizedQuery = normalize(query);
  const terms = normalizedQuery.split(" ").filter(Boolean);

  const results = useMemo(() => {
    if (!index || terms.length === 0) return [];
    const scored = index
      .map((doc) => {
        const title = normalize(doc.title);
        const heading = normalize(doc.heading);
        const text = normalize(doc.text);
        const haystack = `${title} ${heading} ${text}`;
        if (!terms.every((term) => haystack.includes(term))) return null;
        let score = 0;
        for (const term of terms) {
          if (title.includes(term)) score += 14;
          if (heading.includes(term)) score += 9;
          const occurrences = text.split(term).length - 1;
          score += Math.min(occurrences, 6) * 2;
        }
        return { doc, score };
      })
      .filter((item): item is { doc: SearchDoc; score: number } => item !== null)
      .sort((a, b) => b.score - a.score);

    const seen = new Set<string>();
    const unique: SearchDoc[] = [];
    for (const { doc } of scored) {
      const key = `${doc.slug}#${doc.headingId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(doc);
      if (unique.length >= 10) break;
    }
    return unique;
  }, [index, terms]);

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery]);

  if (!searchOpen) return null;

  const resultsCount = terms.length > 0 ? results.length : 0;

  function go(href: string) {
    closeSearch();
    router.push(href);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      closeSearch();
      return;
    }
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % results.length);
      return;
    }
    if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + results.length) % results.length);
      return;
    }
    if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      const doc = results[activeIndex];
      go(`${chapterPath(doc.slug)}${doc.headingId ? `#${doc.headingId}` : ""}`);
    }
  }

  return (
    <div
      className="search-layer"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeSearch();
      }}
    >
      <section
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="搜索全书"
      >
        <div className="search-input-row">
          <MagnifyingGlass size={22} weight="bold" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索全书：interrupt、MCP、权限边界、Memory…"
            aria-label="搜索关键词"
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="button"
            className="icon-button search-close"
            onClick={closeSearch}
            aria-label="关闭搜索"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <div className="search-body">
          {normalizedQuery === "" ? (
            <div className="search-empty-state">
              {lastRead && (
                <div className="search-group">
                  <p className="search-group-label">继续阅读</p>
                  <button
                    type="button"
                    className="search-continue"
                    onClick={() => go(chapterPath(lastRead.slug))}
                  >
                    <BookOpen size={18} aria-hidden="true" />
                    <span>
                      <strong>{lastRead.title}</strong>
                      <small>回到上次停下的位置</small>
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
              <div className="search-group">
                <p className="search-group-label">试试这些关键词</p>
                <div className="search-chips">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="search-chip"
                      onClick={() => setQuery(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
              <div className="search-group">
                <p className="search-group-label">快捷入口</p>
                <div className="search-quick-grid">
                  {QUICK_LINKS.map((link) => (
                    <button
                      key={link.href}
                      type="button"
                      className="search-quick-link"
                      onClick={() => go(link.href)}
                    >
                      <span>{link.label}</span>
                      <small>{link.hint}</small>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="search-loading" role="status">
              <CircleNotch size={22} className="spin" aria-hidden="true" />
              <span>正在翻开索引…</span>
            </div>
          ) : failed ? (
            <div className="search-loading" role="alert">
              <span>索引没有加载成功，请刷新页面再试。</span>
            </div>
          ) : resultsCount === 0 ? (
            <div className="search-no-result">
              <p>
                没有找到与「<strong>{query.trim()}</strong>」相关的内容。
              </p>
              <small>试试更短的关键词，例如 “tool”、“RAG”、“审批”。</small>
            </div>
          ) : (
            <>
              <p className="search-result-count">
                找到 {resultsCount} 个相关段落
              </p>
              <ul className="search-results" role="listbox" aria-label="搜索结果">
                {results.map((doc, index) => (
                  <li key={`${doc.slug}-${doc.headingId}-${index}`}>
                    <button
                      type="button"
                      className={`search-result ${index === activeIndex ? "is-active" : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() =>
                        go(
                          `${chapterPath(doc.slug)}${doc.headingId ? `#${doc.headingId}` : ""}`,
                        )
                      }
                      role="option"
                      aria-selected={index === activeIndex}
                    >
                      <span className="search-result-meta">
                        <span>
                          第 {String(doc.number).padStart(2, "0")} 章 · {doc.title}
                        </span>
                        <span className="search-result-heading">
                          <FileText size={13} aria-hidden="true" />
                          {doc.heading}
                        </span>
                      </span>
                      <span className="search-result-excerpt">
                        <Highlight text={getExcerpt(doc.text, query)} terms={terms} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <footer className="search-footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> 选择
          </span>
          <span>
            <kbd>↵</kbd> 打开
          </span>
          <span>
            <kbd>esc</kbd> 关闭
          </span>
          <span className="search-footer-brand">全栈Builder · 全文索引</span>
        </footer>
      </section>
    </div>
  );
}
