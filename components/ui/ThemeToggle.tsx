"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useReader } from "@/components/providers/AppProviders";

export default function ThemeToggle({
  className = "",
}: {
  className?: string;
}) {
  const { theme, toggleTheme, hydrated } = useReader();
  const label = theme === "dark" ? "切换到浅色模式" : "切换到深色模式";
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      onClick={toggleTheme}
      aria-label={label}
      title={`${label}（快捷键 T）`}
    >
      {hydrated && theme === "dark" ? (
        <Sun size={19} weight="bold" aria-hidden="true" />
      ) : (
        <Moon size={19} weight="bold" aria-hidden="true" />
      )}
    </button>
  );
}
