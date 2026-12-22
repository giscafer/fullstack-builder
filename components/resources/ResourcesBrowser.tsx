"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  LinkSimple,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import {
  RESOURCE_CATEGORIES,
  featuredResources,
  learningResources,
  type LearningResource,
  type ResourceCategoryId,
} from "@/content/resources";

const CATEGORY_LABELS = new Map(
  RESOURCE_CATEGORIES.map((category) => [category.id, category.label]),
);

const CATEGORY_COUNTS = new Map(
  RESOURCE_CATEGORIES.map((category) => [
    category.id,
    learningResources.filter((resource) => resource.category === category.id).length,
  ]),
);

function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function ResourcesBrowser() {
  const [category, setCategory] = useState<ResourceCategoryId | "all">("all");
  const [query, setQuery] = useState("");

  const normalizedQuery = normalize(query);

  const filtered = useMemo(() => {
    const tokens = normalizedQuery.split(" ").filter(Boolean);
    return learningResources.filter((resource) => {
      if (category !== "all" && resource.category !== category) return false;
      if (tokens.length === 0) return true;
      const haystack = normalize(
        [
          resource.name,
          resource.description,
          resource.kind,
          resource.tags.join(" "),
          resource.url,
          CATEGORY_LABELS.get(resource.category) ?? "",
        ].join(" "),
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [category, normalizedQuery]);

  const groups = RESOURCE_CATEGORIES.map((item) => ({
    category: item,
    resources: filtered.filter((resource) => resource.category === item.id),
  })).filter((group) => group.resources.length > 0);

  const showPicks = normalizedQuery === "" && category === "all";

  return (
    <div className="resources-browser">
      {showPicks && (
        <section className="resource-picks" aria-labelledby="resource-picks-title">
          <header className="resource-picks-head">
            <div>
              <p className="mini-label">START HERE</p>
              <h2 id="resource-picks-title">先读这九份资料</h2>
            </div>
            <p>
              不知道从哪里开始？先用这些官方文档与指南建立主线，
              其余资源按问题查阅，不必从头读到尾。
            </p>
          </header>
          <div className="resource-picks-grid">
            {featuredResources.map((resource, index) => (
              <a
                key={resource.url}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="resource-pick"
              >
                <span className="resource-pick-top">
                  <span className="resource-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="resource-kind">{resource.kind}</span>
                </span>
                <h3>
                  {resource.name}
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                </h3>
                <p>{resource.description}</p>
                <span className="resource-host">{hostOf(resource.url)}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="glossary-toolbar">
        <div className="bank-search">
          <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索 LangChain、记忆、评测、MCP、Hugging Face…"
            aria-label="搜索学习资料"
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

      <div className="bank-categories" role="group" aria-label="按分类筛选学习资料">
        <button
          type="button"
          className={`bank-category-chip ${category === "all" ? "is-active" : ""}`}
          aria-pressed={category === "all"}
          onClick={() => setCategory("all")}
        >
          全部 <span>{learningResources.length}</span>
        </button>
        {RESOURCE_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`bank-category-chip ${category === item.id ? "is-active" : ""}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.label} <span>{CATEGORY_COUNTS.get(item.id) ?? 0}</span>
          </button>
        ))}
      </div>

      <p className="glossary-count" aria-live="polite">
        共 <strong>{filtered.length}</strong> 个资料
        {normalizedQuery ? ` · 搜索「${query.trim()}」` : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="bank-empty">
          <LinkSimple size={28} weight="regular" aria-hidden="true" />
          <h2>没有找到相关资料</h2>
          <p>换一个更短的关键词，例如 “LangGraph”、“评测” 或 “沙箱”，或切回“全部”。</p>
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
      ) : (
        <div className="resource-groups">
          {groups.map((group) => (
            <section
              key={group.category.id}
              className="resource-group"
              aria-labelledby={`resource-group-${group.category.id}`}
            >
              <header className="resource-group-head">
                <div>
                  <h2 id={`resource-group-${group.category.id}`}>
                    {group.category.label}
                  </h2>
                  <p>{group.category.description}</p>
                </div>
                <span>{group.resources.length} 项</span>
              </header>
              <div className="resource-grid">
                {group.resources.map((resource) => (
                  <ResourceCard key={resource.url} resource={resource} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ResourceCard({ resource }: { resource: LearningResource }) {
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="resource-card"
    >
      <span className="resource-card-top">
        <span className="resource-kind">{resource.kind}</span>
        {resource.featured ? <span className="resource-featured">推荐</span> : null}
      </span>
      <h3>
        {resource.name}
        <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
      </h3>
      <p>{resource.description}</p>
      <span className="resource-card-foot">
        <span className="resource-host">{hostOf(resource.url)}</span>
        <span className="resource-tags">{resource.tags.slice(0, 2).join(" · ")}</span>
      </span>
    </a>
  );
}
