"use client";

import { useState } from "react";
import {
  Brain,
  Database,
  FileText,
  Graph,
  Stack,
  TreeStructure,
} from "@phosphor-icons/react";

type MemoryOption = {
  id: string;
  label: string;
  icon: React.ReactNode;
  tagline: string;
  stores: string[];
  recall: string;
  strength: string;
  risk: string;
  fit: string;
  example: { query: string; retrieved: string; outcome: string };
};

const OPTIONS: MemoryOption[] = [
  {
    id: "context",
    label: "只靠上下文窗口",
    icon: <Brain size={17} weight="fill" aria-hidden="true" />,
    tagline: "所有记忆都在当前对话的消息列表里。",
    stores: ["系统提示", "历史消息", "本轮工具结果"],
    recall: "模型每次都能看到完整窗口，无需检索。",
    strength: "实现最简单，言行一致，调试直观。",
    risk: "窗口有限；上下文越长越容易注意力稀释；换会话就忘记。",
    fit: "短对话、单任务、一次性的问答或编码任务。",
    example: {
      query: "帮我整理 Downloads",
      retrieved: "当前会话中的全部消息与刚才列出的文件清单",
      outcome: "这一次做对了，但换一个文件夹就要重新说明偏好。",
    },
  },
  {
    id: "file",
    label: "文件记忆",
    icon: <FileText size={17} weight="fill" aria-hidden="true" />,
    tagline: "把稳定偏好写进 Markdown，下一次按需读回。",
    stores: ["MEMORY.md", "用户偏好文件", "项目约定 / AGENTS.md"],
    recall: "启动时或遇到相关决策时读取文件，必要时由模型主动更新。",
    strength: "透明、可审查、可版本管理，适合偏好与规则。",
    risk: "条目膨胀后需要整理；写入冲突与误写要有人工确认。",
    fit: "编码 Agent、个人助手、跨会话的稳定工作习惯。",
    example: {
      query: "整理另一个文件夹",
      retrieved: "MEMORY.md 里的“带孩子的旅行放 Kids/，工作旅行放 Travel/”",
      outcome: "不再重复询问同一个偏好，行为保持一致。",
    },
  },
  {
    id: "vector",
    label: "向量记忆",
    icon: <Database size={17} weight="fill" aria-hidden="true" />,
    tagline: "把经历切片、嵌入，再按语义相似度召回。",
    stores: ["用户事实", "历史对话片段", "文档内容与元数据"],
    recall: "用当前问题做相似度搜索，取 Top-K 片段注入上下文。",
    strength: "适合大规模非结构化内容，模糊查询友好。",
    risk: "相似不等于相关；缺少权限过滤会跨用户召回；写入需要去重。",
    fit: "知识库问答、长期陪伴、跨大量文档的研究助手。",
    example: {
      query: "上次说的亲子旅行偏好是什么？",
      retrieved: "三条相关片段：带娃旅行归 Kids/；喜欢靠窗座位；预算上限 2 万",
      outcome: "能回忆细节，但可能召回过期或互相冲突的偏好。",
    },
  },
  {
    id: "graph",
    label: "知识图谱 / 实体记忆",
    icon: <TreeStructure size={17} weight="fill" aria-hidden="true" />,
    tagline: "把人物、项目、偏好组织成实体与关系。",
    stores: ["实体节点", "关系边", "带时间与来源的事实"],
    recall: "从提到的实体出发做多跳查询，或按关系过滤。",
    strength: "适合稳定关系、多跳推理与冲突治理；可解释性强。",
    risk: "抽取与消歧成本高；错误实体关系会污染后续推理。",
    fit: "CRM、企业助手、复杂项目协作、需要“谁和谁”关系的场景。",
    example: {
      query: "我女儿下次生日是什么时候？",
      retrieved: "实体：女儿 Mina → 生日 5 月 12 日；去年偏好：天文馆",
      outcome: "能直接回答并给出有依据的建议，前提是事实被验证过。",
    },
  },
  {
    id: "layered",
    label: "分层记忆",
    icon: <Stack size={17} weight="fill" aria-hidden="true" />,
    tagline: "按稳定程度分层：工作记忆、情景、语义、程序记忆。",
    stores: ["当前任务状态", "事件摘要", "用户事实", "技能与流程"],
    recall: "先读短期状态，再按任务用检索、文件或图谱补充长期记忆。",
    strength: "能在一致性、成本与可扩展性之间做工程取舍。",
    risk: "组件最多、治理最复杂；需要评测、过期与隐私机制配套。",
    fit: "生产级个人 Agent、企业级助手、需要长期运行的自主系统。",
    example: {
      query: "继续上周那个旅行计划",
      retrieved: "工作记忆恢复未完成步骤；情景记忆找到上次方案；语义记忆带上预算偏好",
      outcome: "既接得上任务，也记得偏好，还能说明每条记忆从哪里来。",
    },
  },
];

export default function MemoryLab() {
  const [active, setActive] = useState("file");
  const option = OPTIONS.find((item) => item.id === active) ?? OPTIONS[0];

  return (
    <section className="lab-card memory-lab" aria-labelledby="memory-lab-title">
      <header className="lab-head">
        <span className="lab-kicker">
          <Database size={15} weight="fill" aria-hidden="true" />
          INTERACTIVE LAB 05
        </span>
        <h3 id="memory-lab-title" className="lab-title">
          Memory Lab：五种记忆方案，同一句追问
        </h3>
        <p className="lab-lead">
          同样是“记住我的偏好”，底层可以完全不同。点选一种架构，看它会存什么、怎么召回，
          以及最容易翻车的地方。
        </p>
      </header>

      <div className="memory-tabs" role="tablist" aria-label="记忆架构">
        {OPTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active === item.id}
            className={active === item.id ? "is-active" : ""}
            onClick={() => setActive(item.id)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      <div className="memory-panel" role="tabpanel">
        <div className="memory-panel-head">
          <span className="memory-panel-icon">{option.icon}</span>
          <div>
            <h4>{option.label}</h4>
            <p>{option.tagline}</p>
          </div>
        </div>

        <div className="memory-grid">
          <div className="memory-cell">
            <span className="memory-cell-label">存什么</span>
            <ul>
              {option.stores.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="memory-cell">
            <span className="memory-cell-label">怎么召回</span>
            <p>{option.recall}</p>
          </div>
          <div className="memory-cell is-good">
            <span className="memory-cell-label">优势</span>
            <p>{option.strength}</p>
          </div>
          <div className="memory-cell is-risk">
            <span className="memory-cell-label">主要风险</span>
            <p>{option.risk}</p>
          </div>
        </div>

        <div className="memory-example">
          <span className="memory-example-label">走一遍</span>
          <ol>
            <li>
              <span>请求</span>
              <p>{option.example.query}</p>
            </li>
            <li>
              <span>召回</span>
              <p>{option.example.retrieved}</p>
            </li>
            <li>
              <span>结果</span>
              <p>{option.example.outcome}</p>
            </li>
          </ol>
        </div>

        <p className="memory-fit">
          <Graph size={16} weight="bold" aria-hidden="true" />
          <strong>适合：</strong>
          {option.fit}
        </p>
      </div>
    </section>
  );
}
