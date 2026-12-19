"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowCounterClockwise,
  Check,
  Compass,
} from "@phosphor-icons/react";

type Choice = {
  label: string;
  hint: string;
  scores: Partial<Record<ResultId, number>>;
};

type Question = {
  title: string;
  why: string;
  choices: Choice[];
};

type ResultId = "langchain" | "langgraph" | "deepagents" | "custom";

const QUESTIONS: Question[] = [
  {
    title: "你的 Agent 主要解决哪类任务？",
    why: "先看任务的时间跨度和不确定性，而不是先看哪个框架更火。",
    choices: [
      {
        label: "短任务、以工具调用为主",
        hint: "查订单、算价格、总结文档，一两轮就能结束。",
        scores: { langchain: 3, deepagents: 1 },
      },
      {
        label: "长程多步骤，需要自己找路",
        hint: "深度研究、仓库级编码、跨系统信息收集。",
        scores: { deepagents: 3, langgraph: 2 },
      },
      {
        label: "流程大体确定，但需要强控制",
        hint: "审核、退款、工单流转，必须可恢复、可审计。",
        scores: { langgraph: 3, custom: 1 },
      },
    ],
  },
  {
    title: "你愿意把多少控制权交给框架？",
    why: "控制权与开发效率是一对真实取舍，选中间值通常最贵。",
    choices: [
      {
        label: "尽量开箱即用，先跑起来",
        hint: "接受默认的规划、文件系统和上下文管理。",
        scores: { deepagents: 3, langchain: 1 },
      },
      {
        label: "要我定义状态、节点和边",
        hint: "流程是我的领域知识，不希望被黑盒隐藏。",
        scores: { langgraph: 3 },
      },
      {
        label: "循环、审批、协议都要自己说了算",
        hint: "有特殊运行时需求，或需要长期维护自己的 Harness。",
        scores: { custom: 3, langgraph: 1 },
      },
    ],
  },
  {
    title: "它会在哪里执行，失败后要怎么办？",
    why: "执行环境决定权限边界，也决定你是否需要持久化运行时。",
    choices: [
      {
        label: "应用内调用 API，失败可重试",
        hint: "无本地文件或命令，副作用主要是 API 调用。",
        scores: { langchain: 2, deepagents: 1 },
      },
      {
        label: "要读本地文件、跑命令、连工具",
        hint: "文件系统、沙箱、审批和可观测性必须一起考虑。",
        scores: { deepagents: 2, custom: 2, langgraph: 1 },
      },
      {
        label: "长任务不能丢，必须能暂停恢复",
        hint: "中断、人审、检查点、恢复执行是硬需求。",
        scores: { langgraph: 3, custom: 1 },
      },
    ],
  },
];

const RESULTS: Record<
  ResultId,
  {
    name: string;
    kicker: string;
    body: string;
    guard: string;
    href: string;
    hrefLabel: string;
  }
> = {
  langchain: {
    name: "LangChain create_agent",
    kicker: "薄 Harness，快集成",
    body: "以模型和工具为中心，用 Middleware 注入上下文、过滤、审批与重试。它适合流程短、边界清晰、希望快速接入多种模型和工具的应用。",
    guard: "警惕：别把复杂控制流硬塞进 Prompt 或一个不断加 middleware 的 Agent。当你开始需要状态图、恢复点和严格审批，就升级到 LangGraph。",
    href: "/chapters/langchain-1x",
    hrefLabel: "读 LangChain 章节",
  },
  langgraph: {
    name: "LangGraph",
    kicker: "把控制流画出来",
    body: "用 State、Node、Edge 表达流程，在确定性步骤与模型节点之间切换；Checkpointer、interrupt 和 streaming 让长任务可暂停、可恢复、可观测。",
    guard: "警惕：LangGraph 不替你设计 Agent 策略。先写清状态 schema、退出条件和审批点，再决定节点怎么拆。",
    href: "/chapters/langgraph-1x",
    hrefLabel: "读 LangGraph 章节",
  },
  deepagents: {
    name: "Deep Agents",
    kicker: "自带规划与子 Agent 的 Harness",
    body: "建立在 LangChain 与 LangGraph 之上的 opinionated harness：规划、虚拟文件系统、子 Agent、上下文摘要、skills、memory 与 human-in-the-loop 默认可用。",
    guard: "警惕：默认能力不是免费午餐。确认它的文件后端、权限规则、模型与工具选择符合你的安全边界；必要时用 LangGraph 接管自定义节点。",
    href: "/chapters/deep-agents",
    hrefLabel: "读 Deep Agents 章节",
  },
  custom: {
    name: "自研 Harness 或 OpenWorker SDK",
    kicker: "掌控循环与执行边界",
    body: "当你需要特殊的协议、本地运行时、严格沙箱或深厚的技术壁垒时，自研核心循环，或采用 OpenWorker 这类提供 Rust 引擎、审批与持久会话的 Harness SDK。",
    guard: "警惕：自研不是把 invoke 包一层。你至少要补齐流式、取消、重试、幂等、持久化、审批、日志、评测和升级兼容性；先写清哪些能力真的需要自研。",
    href: "/chapters/harness-landscape",
    hrefLabel: "看 Harness 横向对比",
  },
};

const RESULT_ORDER: ResultId[] = ["deepagents", "langgraph", "langchain", "custom"];

export default function FrameworkPicker() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);

  const scores = useMemo(() => {
    const totals: Record<ResultId, number> = {
      langchain: 0,
      langgraph: 0,
      deepagents: 0,
      custom: 0,
    };
    answers.forEach((choiceIndex, questionIndex) => {
      const choice = QUESTIONS[questionIndex]?.choices[choiceIndex];
      if (!choice) return;
      for (const [key, value] of Object.entries(choice.scores)) {
        totals[key as ResultId] += value ?? 0;
      }
    });
    return totals;
  }, [answers]);

  const winner = useMemo<ResultId | null>(() => {
    if (!revealed) return null;
    let best: ResultId = "deepagents";
    let max = -1;
    for (const id of RESULT_ORDER) {
      if (scores[id] > max) {
        max = scores[id];
        best = id;
      }
    }
    return best;
  }, [revealed, scores]);

  function choose(choiceIndex: number) {
    const nextAnswers = [...answers, choiceIndex];
    setAnswers(nextAnswers);
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else setRevealed(true);
  }

  function restart() {
    setStep(0);
    setAnswers([]);
    setRevealed(false);
  }

  const result = winner ? RESULTS[winner] : null;
  const currentQuestion = QUESTIONS[step];

  return (
    <section className="lab-card picker-lab" aria-labelledby="framework-picker-title">
      <header className="lab-head">
        <span className="lab-kicker">
          <Compass size={15} weight="fill" aria-hidden="true" />
          INTERACTIVE LAB 02
        </span>
        <h3 id="framework-picker-title" className="lab-title">
          选型罗盘：三步找到你现在的技术栈
        </h3>
        <p className="lab-lead">
          不是“哪个框架最好”，而是“以你现在的任务、控制需求和运行环境，哪种复杂度最值得”。
        </p>
      </header>

      {result ? (
        <div className="picker-result" role="status">
          <div className="picker-result-top">
            <span className="picker-result-kicker">
              <Check size={15} weight="bold" aria-hidden="true" />
              推荐方向
            </span>
            <h4>{result.name}</h4>
            <p className="picker-result-sub">{result.kicker}</p>
          </div>
          <p className="picker-result-body">{result.body}</p>
          <p className="picker-result-guard">{result.guard}</p>
          <div className="picker-score-row">
            {RESULT_ORDER.map((id) => (
              <div key={id} className={`picker-score ${id === winner ? "is-winner" : ""}`}>
                <span>{RESULTS[id].name}</span>
                <div className="picker-score-track">
                  <span style={{ width: `${Math.min(100, (scores[id] / 9) * 100)}%` }} />
                </div>
                <strong>{scores[id]}</strong>
              </div>
            ))}
          </div>
          <div className="picker-actions">
            <Link href={result.href} className="button button-primary button-small">
              {result.hrefLabel}
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
            <button type="button" className="button button-ghost button-small" onClick={restart}>
              <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
              重新选择
            </button>
          </div>
        </div>
      ) : (
        <div className="picker-question">
          <div className="picker-progress">
            <span>
              问题 {step + 1} / {QUESTIONS.length}
            </span>
            <div className="picker-dots" aria-hidden="true">
              {QUESTIONS.map((_, index) => (
                <span key={index} className={index <= step ? "is-on" : ""} />
              ))}
            </div>
          </div>
          <h4>{currentQuestion.title}</h4>
          <p className="picker-why">{currentQuestion.why}</p>
          <div className="picker-options">
            {currentQuestion.choices.map((choice, index) => (
              <button
                key={choice.label}
                type="button"
                className="picker-option"
                onClick={() => choose(index)}
              >
                <span className="picker-option-letter">
                  {String.fromCharCode(65 + index)}
                </span>
                <span>
                  <strong>{choice.label}</strong>
                  <small>{choice.hint}</small>
                </span>
                <ArrowRight size={17} weight="bold" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
