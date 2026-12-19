"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react";
import {
  GLOSSARY_CATEGORIES,
  glossaryTerms,
  type GlossaryCategoryId,
} from "@/content/glossary";

export default function GlossaryBrowser() {
  const [category, setCategory] = useState<GlossaryCategoryId | "all">("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return glossaryTerms.filter((term) => {
      if (category !== "all" && term.category !== category) return false;
      if (!normalized) return true;
      return (
        term.term.toLowerCase().includes(normalized) ||
        (term.english ?? "").toLowerCase().includes(normalized) ||
        term.definition.toLowerCase().includes(normalized)
      );
    });
  }, [category, query]);

  const groups = GLOSSARY_CATEGORIES.map((item) => ({
    category: item,
    terms: filtered.filter((term) => term.category === item.id),
  })).filter((group) => group.terms.length > 0);

  const sortedTerms = [...filtered].sort((a, b) =>
    a.term.localeCompare(b.term, "zh-Hans-CN"),
  );

  return (
    <div className="glossary-browser">
      <div className="glossary-toolbar">
        <div className="bank-search">
          <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索术语或英文，例如 gVisor、SSRF、interrupt"
            aria-label="搜索术语"
          />
          {query && (
            <button
              type="button"
              className="bank-search-clear"
              onClick={() => setQuery("")}
              aria-label="清空搜索"
            >
              <X size={15} weight="bold" />
            </button>
          )}
        </div>
      </div>

      <div className="bank-categories" role="group" aria-label="按类别筛选术语">
        <button
          type="button"
          className={`bank-category-chip ${category === "all" ? "is-active" : ""}`}
          aria-pressed={category === "all"}
          onClick={() => setCategory("all")}
        >
          全部 <span>{glossaryTerms.length}</span>
        </button>
        {GLOSSARY_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`bank-category-chip ${category === item.id ? "is-active" : ""}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.label}{" "}
            <span>{glossaryTerms.filter((term) => term.category === item.id).length}</span>
          </button>
        ))}
      </div>

      <p className="glossary-count">
        共 <strong>{filtered.length}</strong> 个术语
        {query ? ` · 搜索「${query.trim()}」` : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="bank-empty">
          <MagickIcon />
          <h2>没有找到这个术语</h2>
          <p>换一个更短的关键词，或切回“全部”。</p>
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            重置筛选
          </button>
        </div>
      ) : category === "all" ? (
        <div className="glossary-groups">
          {groups.map((group) => (
            <section
              key={group.category.id}
              className="glossary-group"
              aria-labelledby={`glossary-${group.category.id}`}
            >
              <header className="glossary-group-head">
                <div>
                  <h2 id={`glossary-${group.category.id}`}>{group.category.label}</h2>
                  <p>{group.category.description}</p>
                </div>
                <span>{group.terms.length} 项</span>
              </header>
              <div className="glossary-grid">
                {group.terms.map((term) => (
                  <GlossaryCard key={term.term} term={term} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="glossary-grid glossary-grid-single">
          {sortedTerms.map((term) => (
            <GlossaryCard key={term.term} term={term} />
          ))}
        </div>
      )}
    </div>
  );
}

function GlossaryCard({ term }: { term: (typeof glossaryTerms)[number] }) {
  return (
    <article className="glossary-card" id={`term-${encodeURIComponent(term.term)}`}>
      <header>
        <h3>{term.term}</h3>
        {term.english ? <span>{term.english}</span> : null}
      </header>
      <p>{term.definition}</p>
      {term.chapter ? (
        <Link href={term.chapter}>
          对应章节 <ArrowRight size={13} weight="bold" aria-hidden="true" />
        </Link>
      ) : null}
    </article>
  );
}

function MagickIcon() {
  return <MagnifyingGlass size={28} weight="regular" aria-hidden="true" />;
}
