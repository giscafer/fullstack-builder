"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  GithubLogo,
  List,
  SidebarSimple,
  TextAa,
} from "@phosphor-icons/react";
import { useReader } from "@/components/providers/AppProviders";
import SearchTrigger from "@/components/ui/SearchTrigger";
import ThemeToggle from "@/components/ui/ThemeToggle";
import ReadingProgress from "@/components/reader/ReadingProgress";
import { SITE } from "@/lib/site";

const FONT_SIZES = [
  { value: "sm", label: "小" },
  { value: "md", label: "标准" },
  { value: "lg", label: "大" },
  { value: "xl", label: "特大" },
] as const;

export default function ReaderTopbar({
  onMenu,
  sidebarOpen,
}: {
  onMenu: () => void;
  sidebarOpen: boolean;
}) {
  const {
    focusMode,
    toggleFocusMode,
    fontSize,
    setFontSize,
    totalChapters,
    completed,
  } = useReader();
  const [isMac, setIsMac] = useState(true);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent));
  }, []);

  return (
    <header className="reader-topbar">
      <div className="reader-topbar-inner">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-button topbar-menu"
            onClick={onMenu}
            aria-label="打开全书目录"
            aria-controls="chapter-sidebar"
            aria-expanded={sidebarOpen}
          >
            <List size={20} weight="bold" />
          </button>
          <Link href="/" className="topbar-brand">
            <span className="brand-mark">FSB</span>
            <span>全栈Builder</span>
          </Link>
          <span className="topbar-crumb-sep" aria-hidden="true">
            /
          </span>
          <span className="topbar-crumb-hint">开源电子书</span>
        </div>

        <div className="topbar-right">
          <SearchTrigger />
          <ThemeToggle />
          <details className="reader-settings">
            <summary
              className="icon-button"
              aria-label="阅读设置"
              title="阅读设置"
            >
              <TextAa size={20} weight="bold" aria-hidden="true" />
            </summary>
            <div className="reader-settings-pop">
              <div className="settings-head">
                <span>阅读设置</span>
                <small>
                  {completed.length}/{totalChapters} 章已读
                </small>
              </div>
              <p className="settings-label">正文字号</p>
              <div className="font-size-grid" role="group" aria-label="正文字号">
                {FONT_SIZES.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    className={fontSize === size.value ? "is-active" : ""}
                    onClick={() => setFontSize(size.value)}
                    aria-pressed={fontSize === size.value}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
              <div className="settings-rule" />
              <button
                type="button"
                className="settings-row"
                onClick={toggleFocusMode}
                aria-pressed={focusMode}
              >
                <span>
                  <SidebarSimple size={17} weight="bold" aria-hidden="true" />
                  专注模式
                </span>
                <span className={`toggle-pill ${focusMode ? "is-on" : ""}`}>
                  <span />
                </span>
              </button>
              <div className="settings-shortcuts">
                <span>
                  <kbd>F</kbd> 专注
                </span>
                <span>
                  <kbd>T</kbd> 主题
                </span>
                <span>
                  <kbd>{isMac ? "⌘" : "Ctrl"}</kbd>
                  <kbd>K</kbd> 搜索
                </span>
              </div>
            </div>
          </details>
          <Link
            href={SITE.github}
            target="_blank"
            rel="noreferrer"
            className="icon-button topbar-github"
            aria-label="在 GitHub 查看源码"
            title="GitHub 源码"
          >
            <GithubLogo size={19} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <ReadingProgress />
    </header>
  );
}

