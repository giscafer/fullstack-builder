"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CaretDown,
  CheckCircle,
  Circle,
  Fire,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import {
  INTERVIEW_CATEGORIES,
  interviewQuestions,
  type InterviewCategoryId,
} from "@/content/interview";

const MASTERED_KEY = "fsb-mastered-v1";
type StatusFilter = "all" | "unmastered" | "mastered";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "unmastered", label: "未掌握" },
  { value: "mastered", label: "已掌握" },
];

export default function InterviewBank() {
  const [category, setCategory] = useState<InterviewCategoryId | "all">("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [mastered, setMastered] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(MASTERED_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        setMastered(
          new Set(stored.filter((item): item is string => typeof item === "string")),
        );
      }
    } catch {
      // Ignore invalid local data.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(MASTERED_KEY, JSON.stringify([...mastered]));
    } catch {
      // Storage may be unavailable.
    }
  }, [mastered, ready]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return interviewQuestions.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (status === "mastered" && !mastered.has(item.id)) return false;
      if (status === "unmastered" && mastered.has(item.id)) return false;
      if (!normalized) return true;
      return (
        item.question.toLowerCase().includes(normalized) ||
        item.answer.toLowerCase().includes(normalized) ||
        item.tags.some((tag) => tag.toLowerCase().includes(normalized))
      );
    });
  }, [category, status, query, mastered]);

  const masteredCount = interviewQuestions.filter((q) => mastered.has(q.id)).length;
  const percent = Math.round((masteredCount / interviewQuestions.length) * 100);
  const categoryLabel = Object.fromEntries(
    INTERVIEW_CATEGORIES.map((item) => [item.id, item.label]),
  );

  const allFilteredOpen =
    filtered.length > 0 && filtered.every((item) => openIds.has(item.id));

  function toggleOpen(id: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allFilteredOpen) {
      setOpenIds(new Set());
      return;
    }
    setOpenIds(new Set(filtered.map((item) => item.id)));
  }

  function toggleMastered(id: string) {
    setMastered((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="interview-bank">
      <div className="bank-progress">
        <div className="bank-progress-row">
          <span>
            掌握进度 <strong>{masteredCount}</strong> / {interviewQuestions.length}
          </span>
          <span>{percent}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={interviewQuestions.length}
          aria-valuenow={masteredCount}
          aria-label="面试题掌握进度"
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="bank-toolbar">
        <div className="bank-search">
          <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索题目、答案关键词或标签，例如 interrupt、MCP、幂等"
            aria-label="搜索面试题"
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
        <div className="bank-status" role="group" aria-label="按掌握状态筛选">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={status === option.value ? "is-active" : ""}
              aria-pressed={status === option.value}
              onClick={() => setStatus(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bank-categories" role="group" aria-label="按类别筛选">
        <button
          type="button"
          className={`bank-category-chip ${category === "all" ? "is-active" : ""}`}
          aria-pressed={category === "all"}
          onClick={() => setCategory("all")}
        >
          全部 <span>{interviewQuestions.length}</span>
        </button>
        {INTERVIEW_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`bank-category-chip ${category === item.id ? "is-active" : ""}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.label}{" "}
            <span>
              {interviewQuestions.filter((question) => question.category === item.id).length}
            </span>
          </button>
        ))}
      </div>

      <div className="bank-list-head">
        <p>
          显示 <strong>{filtered.length}</strong> 道题
          {query ? ` · 搜索「${query.trim()}」` : ""}
        </p>
        <button type="button" className="bank-expand-all" onClick={toggleAll}>
          {allFilteredOpen ? "全部收起" : "全部展开"}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bank-empty">
          <MagnifyingGlass size={28} weight="regular" aria-hidden="true" />
          <h2>这个筛选下暂时没有题目</h2>
          <p>试试更短的关键词，或把类别与掌握状态切回“全部”。</p>
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setStatus("all");
            }}
          >
            重置筛选
          </button>
        </div>
      ) : (
        <div className="bank-list">
          {filtered.map((item) => {
            const open = openIds.has(item.id);
            const isMastered = mastered.has(item.id);
            const displayNumber = item.id.replace(/^q/, "");
            return (
              <article
                key={item.id}
                className={`qa-card ${open ? "is-open" : ""} ${isMastered ? "is-mastered" : ""}`}
              >
                <div className="qa-head">
                  <button
                    type="button"
                    className="qa-toggle"
                    onClick={() => toggleOpen(item.id)}
                    aria-expanded={open}
                    aria-controls={`answer-${item.id}`}
                    id={`question-${item.id}`}
                  >
                    <span className="qa-number">Q{displayNumber}</span>
                    <span className="qa-question">
                      <span className="qa-meta">
                        <span>{categoryLabel[item.category]}</span>
                        {item.hot ? (
                          <span className="qa-hot">
                            <Fire size={11} weight="fill" aria-hidden="true" />
                            高频
                          </span>
                        ) : null}
                        <span className="qa-tags">{item.tags.join(" · ")}</span>
                      </span>
                      <strong>{item.question}</strong>
                    </span>
                    <span className="qa-caret" aria-hidden="true">
                      <CaretDown size={16} weight="bold" />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`qa-master ${isMastered ? "is-mastered" : ""}`}
                    onClick={() => toggleMastered(item.id)}
                    aria-pressed={isMastered}
                    aria-label={
                      isMastered
                        ? `把第 ${displayNumber} 题标记为未掌握`
                        : `把第 ${displayNumber} 题标记为已掌握`
                    }
                  >
                    {isMastered ? (
                      <CheckCircle size={17} weight="fill" aria-hidden="true" />
                    ) : (
                      <Circle size={17} weight="bold" aria-hidden="true" />
                    )}
                    <span>{isMastered ? "已掌握" : "标记掌握"}</span>
                  </button>
                </div>
                <div
                  className="qa-answer"
                  id={`answer-${item.id}`}
                  role="region"
                  aria-labelledby={`question-${item.id}`}
                  hidden={!open}
                >
                  <p>
                    <span>答题要点</span>
                    {item.answer}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="bank-footnote">
        题目为本书原创整理，不是官方题库。掌握状态只保存在当前浏览器。建议先口述 2 分钟，再展开对照要点。
        <Link href="/chapters/interview-playbook"> 阅读答题方法</Link>
      </p>
    </div>
  );
}
