"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "@phosphor-icons/react";
import type { TocItem } from "@/lib/types";

export default function TableOfContents({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) return;
    const headingElements = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (headingElements.length === 0) return;

    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible.set(entry.target.id, entry.isIntersecting);
        }
        const firstVisible = items.find((item) => visible.get(item.id));
        if (firstVisible) {
          setActiveId(firstVisible.id);
          return;
        }
        const current =
          headingElements.find(
            (element) => element.getBoundingClientRect().top > 96,
          ) ?? headingElements[headingElements.length - 1];
        if (current) setActiveId(current.id);
      },
      {
        rootMargin: "-88px 0px -68% 0px",
        threshold: [0, 1],
      },
    );

    headingElements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav className="toc" aria-label="本章目录">
      <p className="toc-label">本章目录</p>
      <ol className="toc-list">
        {items.map((item) => (
          <li key={item.id} className={`toc-item depth-${item.depth}`}>
            <a
              href={`#${item.id}`}
              className={activeId === item.id ? "is-active" : ""}
              aria-current={activeId === item.id ? "location" : undefined}
              onClick={() => setActiveId(item.id)}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
      <a className="toc-back-top" href="#chapter-content">
        <ArrowUp size={12} weight="bold" aria-hidden="true" />
        回到本章开头
      </a>
    </nav>
  );
}

