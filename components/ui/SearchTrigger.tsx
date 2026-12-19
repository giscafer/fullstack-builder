"use client";

import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { useReader } from "@/components/providers/AppProviders";

export default function SearchTrigger({
  variant = "compact",
  className = "",
}: {
  variant?: "compact" | "wide";
  className?: string;
}) {
  const { openSearch } = useReader();
  return (
    <button
      type="button"
      className={
        variant === "wide"
          ? `search-trigger-wide ${className}`
          : `topbar-search ${className}`
      }
      onClick={openSearch}
      aria-label="搜索全书内容"
    >
      <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
      {variant === "wide" ? (
        <>
          <span>搜索全书</span>
          <kbd>⌘K</kbd>
        </>
      ) : (
        <>
          <span>搜索</span>
          <kbd>⌘K</kbd>
        </>
      )}
    </button>
  );
}
