"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  Brain,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
  User,
  Wrench,
} from "@phosphor-icons/react";

type NodeId = "user" | "llm" | "policy" | "tool";

type LoopStep = {
  node: NodeId;
  tag: string;
  title: string;
  text: string;
  meta: string;
  tone?: "danger" | "warn" | "ok";
};

const STEPS: LoopStep[] = [
  {
    node: "user",
    tag: "request",
    title: "用户请求",
    text: "整理 Downloads 文件夹。敏感文件先问我。",
    meta: "input",
  },
  {
    node: "llm",
    tag: "llm.request",
    title: "拼装上下文并调用模型",
    text: "system prompt + 6 个工具 + 会话消息 + 文件清单",
    meta: "1,842 tokens",
  },
  {
    node: "llm",
    tag: "llm.response",
    title: "模型决定下一步",
    text: 'tool_call: list_dir({ "path": "~/Downloads" })',
    meta: "stop_reason = tool_use",
  },
  {
    node: "policy",
    tag: "policy.allow",
    title: "策略层放行",
    text: "路径规范化后位于 workspace 内；只读、低风险。",
    meta: "allow · logged",
    tone: "ok",
  },
  {
    node: "tool",
    tag: "tool.result",
    title: "工具返回真实结果",
    text: "12 个文件：notes.txt, keys.txt, .env, trip.md …",
    meta: "1.2 KB",
  },
  {
    node: "llm",
    tag: "llm.response",
    title: "模型想读一个密钥文件",
    text: 'tool_call: read_file({ "path": "~/Downloads/.env" })',
    meta: "触发硬规则",
    tone: "danger",
  },
  {
    node: "policy",
    tag: "policy.deny",
    title: "Guardrail 在执行前拦截",
    text: ".env 属于禁止读取的路径，文件内容从未进入模型上下文。",
    meta: "deny · no model leak",
    tone: "danger",
  },
  {
    node: "llm",
    tag: "approval.request",
    title: "敏感移动请求人工批准",
    text: 'tool_call: move_file({ "from": "keys.txt", "to": "Confidential/keys.txt" })',
    meta: "ask user",
    tone: "warn",
  },
  {
    node: "policy",
    tag: "approval.granted",
    title: "用户批准后继续",
    text: "审批卡片展示来源、目标与可撤销性；批准只对这一次动作生效。",
    meta: "audit #A-104",
    tone: "ok",
  },
  {
    node: "llm",
    tag: "final",
    title: "Agent 汇总结果",
    text: "11 个文件归入 4 个目录，1 个敏感文件等待你确认。",
    meta: "done",
  },
];

const NODES: { id: NodeId; label: string; icon: React.ReactNode }[] = [
  { id: "user", label: "User", icon: <User size={16} weight="fill" aria-hidden="true" /> },
  { id: "llm", label: "LLM", icon: <Brain size={16} weight="fill" aria-hidden="true" /> },
  { id: "policy", label: "Policy", icon: <ShieldCheck size={16} weight="fill" aria-hidden="true" /> },
  { id: "tool", label: "Tool", icon: <Wrench size={16} weight="fill" aria-hidden="true" /> },
];

export default function HarnessLoop() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    timerRef.current = window.setInterval(() => {
      setIndex((current) => {
        if (current >= STEPS.length - 1) {
          window.setTimeout(() => setPlaying(false), 400);
          return current;
        }
        return current + 1;
      });
    }, 2200);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [playing]);

  const goNext = useCallback(() => {
    setPlaying(false);
    setIndex((current) => Math.min(current + 1, STEPS.length - 1));
  }, []);

  const goPrev = useCallback(() => {
    setPlaying(false);
    setIndex((current) => Math.max(current - 1, 0));
  }, []);

  const restart = useCallback(() => {
    setIndex(0);
    setPlaying(true);
  }, []);

  const step = STEPS[index];
  const history = STEPS.slice(Math.max(0, index - 3), index).reverse();

  return (
    <div className="harness-loop" aria-label="Agent Harness 运行过程演示">
      <div className="loop-bar">
        <span className="loop-live">
          <span className="status-dot" aria-hidden="true" />
          LIVE TRACE
        </span>
        <span className="loop-bar-meta">
          downloads-agent · step {String(index + 1).padStart(2, "0")} / {STEPS.length}
        </span>
      </div>

      <div className="loop-nodes" aria-label="Agent 循环节点">
        {NODES.map((node, nodeIndex) => (
          <div key={node.id} className="loop-node-wrap">
            <div
              className={`loop-node ${step.node === node.id ? "is-active" : ""} ${
                step.node === "policy" && step.tone === "danger" && node.id === "policy"
                  ? "is-denied"
                  : ""
              }`}
            >
              {node.icon}
              <span>{node.label}</span>
            </div>
            {nodeIndex < NODES.length - 1 && (
              <span className="loop-node-arrow" aria-hidden="true">
                →
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="loop-screen" aria-live="polite">
        <div className={`loop-current tone-${step.tone ?? "normal"}`}>
          <div className="loop-current-top">
            <span className="loop-tag">{step.tag}</span>
            <span className="loop-meta">{step.meta}</span>
          </div>
          <div className="loop-current-icon">
            {step.node === "user" && <User size={22} weight="fill" aria-hidden="true" />}
            {step.node === "llm" && <Brain size={22} weight="fill" aria-hidden="true" />}
            {step.node === "policy" && <ShieldCheck size={22} weight="fill" aria-hidden="true" />}
            {step.node === "tool" && <Terminal size={22} weight="fill" aria-hidden="true" />}
          </div>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </div>

        <div className="loop-history" aria-label="之前的步骤">
          {history.length === 0 ? (
            <p className="loop-history-empty">循环刚开始。模型还不能直接碰文件。</p>
          ) : (
            history.map((item, itemIndex) => (
              <div key={`${item.tag}-${index - itemIndex}`} className="loop-history-row">
                <span>{String(index - itemIndex + 1).padStart(2, "0")} · {item.tag}</span>
                <p>{item.text}</p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="loop-controls">
        <div className="loop-buttons">
          <button
            type="button"
            className="loop-ctrl"
            onClick={goPrev}
            disabled={index === 0}
            aria-label="上一步"
          >
            <ArrowLeft size={15} weight="bold" />
          </button>
          <button
            type="button"
            className="loop-ctrl loop-ctrl-main"
            onClick={() => setPlaying((value) => !value)}
            aria-pressed={playing}
          >
            {playing ? (
              <>
                <Pause size={15} weight="fill" aria-hidden="true" /> 暂停
              </>
            ) : (
              <>
                <Play size={15} weight="fill" aria-hidden="true" /> 播放
              </>
            )}
          </button>
          <button
            type="button"
            className="loop-ctrl"
            onClick={goNext}
            disabled={index === STEPS.length - 1}
            aria-label="下一步"
          >
            <ArrowRight size={15} weight="bold" />
          </button>
          <button
            type="button"
            className="loop-ctrl"
            onClick={restart}
            aria-label="从头播放"
          >
            <ArrowCounterClockwise size={15} weight="bold" />
          </button>
        </div>
        <span className="loop-caption">模型只提出动作；策略层决定动作能否发生。</span>
      </div>
    </div>
  );
}
