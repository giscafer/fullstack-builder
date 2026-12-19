"use client";

import { Children, isValidElement, useEffect, useRef, useState } from "react";
import { Check, Copy, TerminalWindow } from "@phosphor-icons/react";

const LANGUAGE_LABELS: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TSX",
  typescript: "TypeScript",
  js: "JavaScript",
  jsx: "JSX",
  javascript: "JavaScript",
  mjs: "JavaScript",
  py: "Python",
  python: "Python",
  bash: "Shell",
  sh: "Shell",
  zsh: "Shell",
  shell: "Shell",
  json: "JSON",
  yaml: "YAML",
  yml: "YAML",
  sql: "SQL",
  md: "Markdown",
  markdown: "Markdown",
  http: "HTTP",
  rust: "Rust",
  go: "Go",
  java: "Java",
  text: "纯文本",
  txt: "纯文本",
  toml: "TOML",
  xml: "XML",
  html: "HTML",
  css: "CSS",
  diff: "Diff",
  mermaid: "Mermaid",
};

function getLanguage(children: React.ReactNode): string {
  const child = Children.toArray(children)[0];
  if (!isValidElement<{ className?: string }>(child)) return "text";
  const className = child.props.className ?? "";
  const match = className.match(/language-([\w-]+)/);
  if (!match) return "text";
  return match[1].toLowerCase();
}

export default function CodeBlock({ children }: { children: React.ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const timerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);
  const language = getLanguage(children);
  const label = LANGUAGE_LABELS[language] ?? language.toUpperCase();

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function copyCode() {
    const text = preRef.current?.innerText ?? "";
    let success = false;
    try {
      await navigator.clipboard.writeText(text);
      success = true;
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        success = document.execCommand("copy");
      } catch {
        success = false;
      }
      document.body.removeChild(textarea);
    }
    if (!success) return;
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="code-block" data-language={language}>
      <div className="code-head">
        <span className="code-lang">
          <TerminalWindow size={14} weight="bold" aria-hidden="true" />
          {label}
        </span>
        <button
          type="button"
          className="code-copy"
          onClick={copyCode}
          aria-label={copied ? "已复制代码" : "复制代码"}
        >
          {copied ? (
            <>
              <Check size={14} weight="bold" aria-hidden="true" />
              已复制
            </>
          ) : (
            <>
              <Copy size={14} weight="bold" aria-hidden="true" />
              复制
            </>
          )}
        </button>
      </div>
      <pre ref={preRef} tabIndex={0}>
        {children}
      </pre>
    </div>
  );
}
