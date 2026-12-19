"use client";

import { useState } from "react";
import {
  Brain,
  ChatsCircle,
  FlowArrow,
  HardDrives,
  ShieldCheck,
  Wrench,
} from "@phosphor-icons/react";

type Layer = {
  id: string;
  index: string;
  name: string;
  short: string;
  icon: React.ReactNode;
  problem: string;
  questions: string[];
  tech: string[];
  line: string;
};

const LAYERS: Layer[] = [
  {
    id: "experience",
    index: "01",
    name: "体验层",
    short: "用户如何看见与打断 Agent",
    icon: <ChatsCircle size={18} weight="fill" aria-hidden="true" />,
    problem:
      "Agent 不是一次接口返回，而是一段会持续若干秒到若干小时的过程。用户需要看见进展、理解等待、在关键处做决定。",
    questions: ["流式输出显示什么？", "审批卡片展示哪些信息？", "失败时用户如何恢复或重试？"],
    tech: ["Streaming UI", "Approval Cards", "Trace Viewer", "Human-in-the-loop"],
    line: "阅读体验决定用户敢不敢把任务交给它。",
  },
  {
    id: "control",
    index: "02",
    name: "控制层",
    short: "Agent 循环与任务编排",
    icon: <FlowArrow size={18} weight="fill" aria-hidden="true" />,
    problem:
      "控制层决定下一步由模型自由选择，还是由状态机约束。它管理循环退出、工具调用、规划、子 Agent 委派与中断恢复。",
    questions: ["循环何时结束？", "哪些步骤必须确定性执行？", "失败后从哪里恢复？"],
    tech: ["Agent Loop", "LangGraph", "Planner", "Supervisor / Subagents"],
    line: "Harness 的本体，是把“想”与“做”分开调度。",
  },
  {
    id: "context",
    index: "03",
    name: "上下文层",
    short: "模型此刻能看到什么",
    icon: <Brain size={18} weight="fill" aria-hidden="true" />,
    problem:
      "上下文窗口是新的内存层级。系统提示、工具结果、记忆召回、技能说明与历史摘要都要占用预算，而且会互相稀释。",
    questions: ["哪些信息值得进入窗口？", "何时压缩、卸载或缓存？", "记忆如何跨会话更新？"],
    tech: ["Context Budget", "Compaction", "Memory", "Skills", "Agentic RAG"],
    line: "好的上下文不是更多，而是此刻刚好够用。",
  },
  {
    id: "tools",
    index: "04",
    name: "工具层",
    short: "Agent 如何影响外部世界",
    icon: <Wrench size={18} weight="fill" aria-hidden="true" />,
    problem:
      "工具是 Agent 的手脚，也是最主要的攻击面。Schema、幂等、错误语义、权限粒度与工具描述都影响可靠性。",
    questions: ["参数能否被严格校验？", "重复调用会不会重复扣款？", "出错时模型能理解并纠正吗？"],
    tech: ["Tool Calling", "MCP", "OpenAPI", "Structured Output", "Idempotency"],
    line: "工具设计是 Agent 的 API 设计。",
  },
  {
    id: "execution",
    index: "05",
    name: "执行层",
    short: "代码在哪里运行、能碰到什么",
    icon: <HardDrives size={18} weight="fill" aria-hidden="true" />,
    problem:
      "读写文件、执行命令、访问网络不能只靠 Prompt 自律。执行环境决定了一次错误或注入攻击的爆炸半径。",
    questions: ["文件系统边界在哪？", "命令在容器还是宿主机执行？", "网络与凭证如何隔离？"],
    tech: ["Sandbox", "Container", "microVM", "Filesystem Backends", "Egress Proxy"],
    line: "权限校验决定能不能做，沙箱决定做错后有多严重。",
  },
  {
    id: "governance",
    index: "06",
    name: "治理层",
    short: "身份、策略、审计与评测",
    icon: <ShieldCheck size={18} weight="fill" aria-hidden="true" />,
    problem:
      "生产级 Agent 必须回答：谁授权、做了什么、为什么这样做、花了多少钱、效果有没有退化。治理层让这些答案可被查询与追责。",
    questions: ["动作以谁的身份执行？", "哪些红线永远不可自动通过？", "如何知道这周比上周更差？"],
    tech: ["Policy Engine", "Approval Tiers", "Audit Log", "Evals", "OpenTelemetry"],
    line: "安全不是一个功能，而是一组持续运行的约束。",
  },
];

export default function HarnessStack() {
  const [activeId, setActiveId] = useState("control");
  const active = LAYERS.find((layer) => layer.id === activeId) ?? LAYERS[1];

  return (
    <div className="harness-stack">
      <div className="stack-tabs" role="tablist" aria-label="Harness 的六个平面">
        {LAYERS.map((layer) => (
          <button
            key={layer.id}
            type="button"
            role="tab"
            id={`stack-tab-${layer.id}`}
            aria-selected={active.id === layer.id}
            aria-controls={`stack-panel-${layer.id}`}
            className={`stack-tab ${active.id === layer.id ? "is-active" : ""}`}
            onClick={() => setActiveId(layer.id)}
          >
            <span className="stack-tab-index">{layer.index}</span>
            <span className="stack-tab-icon">{layer.icon}</span>
            <span className="stack-tab-name">{layer.name}</span>
            <span className="stack-tab-short">{layer.short}</span>
          </button>
        ))}
      </div>

      <div
        className="stack-panel"
        role="tabpanel"
        id={`stack-panel-${active.id}`}
        aria-labelledby={`stack-tab-${active.id}`}
      >
        <div className="stack-panel-head">
          <span className="stack-panel-number">{active.index}</span>
          <div>
            <p className="stack-panel-kicker">{active.name}</p>
            <h3>{active.short}</h3>
          </div>
        </div>
        <p className="stack-panel-problem">{active.problem}</p>
        <div className="stack-panel-grid">
          <div>
            <span className="mini-label">设计时要回答</span>
            <ul>
              {active.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </div>
          <div>
            <span className="mini-label">常见技术</span>
            <div className="stack-tech">
              {active.tech.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
        </div>
        <p className="stack-panel-line">{active.line}</p>
      </div>
    </div>
  );
}
