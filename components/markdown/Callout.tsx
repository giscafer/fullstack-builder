"use client";

import {
  ChatText,
  Lightbulb,
  Note,
  ShieldWarning,
  Warning,
  Wrench,
} from "@phosphor-icons/react";
import type { CalloutKind } from "@/lib/markdown-split";
import type { ReactNode } from "react";

const CALLOUT_META: Record<
  CalloutKind,
  { label: string; icon: ReactNode; tone: string }
> = {
  insight: {
    label: "关键洞察",
    icon: <Lightbulb size={17} weight="fill" aria-hidden="true" />,
    tone: "insight",
  },
  pitfall: {
    label: "常见坑",
    icon: <Warning size={17} weight="fill" aria-hidden="true" />,
    tone: "pitfall",
  },
  interview: {
    label: "面试视角",
    icon: <ChatText size={17} weight="fill" aria-hidden="true" />,
    tone: "interview",
  },
  note: {
    label: "补充说明",
    icon: <Note size={17} weight="fill" aria-hidden="true" />,
    tone: "note",
  },
  practice: {
    label: "动手练习",
    icon: <Wrench size={17} weight="fill" aria-hidden="true" />,
    tone: "practice",
  },
  warning: {
    label: "安全警告",
    icon: <ShieldWarning size={17} weight="fill" aria-hidden="true" />,
    tone: "warning",
  },
};

export default function Callout({
  kind,
  title,
  children,
}: {
  kind: CalloutKind;
  title?: string;
  children: ReactNode;
}) {
  const meta = CALLOUT_META[kind] ?? CALLOUT_META.note;
  return (
    <aside className={`callout callout-${meta.tone}`} role="note">
      <div className="callout-head">
        <span className="callout-icon">{meta.icon}</span>
        <span className="callout-label">{meta.label}</span>
        {title ? <strong className="callout-title">{title}</strong> : null}
      </div>
      <div className="callout-body">{children}</div>
    </aside>
  );
}
