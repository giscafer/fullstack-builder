export const SITE = {
  name: "全栈Builder",
  englishName: "FULLSTACK BUILDER",
  tagline: "Agent 工程与架构自测手册",
  description:
    "《全栈Builder》是一本可交互的开源电子书：从 Agent Loop、Tool Calling、LangChain、LangGraph、Deep Agents、Memory 到 MCP、沙箱与权限边界，带你建立从 Agent 全栈开发到 AI 应用架构的完整知识体系，并用自测与交互实验检验掌握程度。",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://fullstack-builder.vercel.app",
  github: "https://github.com/giscafer/fullstack-builder",
  author: "giscafer",
  authorUrl: "https://github.com/giscafer",
  courseUrl:
    "https://www.deeplearning.ai/courses/agent-harness-engineering",
  updated: "2026-12-22",
  version: "1.0",
  ogImage: "/og.png",
} as const;

export const NAV_LINKS = [
  { href: "/#curriculum", label: "目录" },
  { href: "/roadmap", label: "学习路线" },
  { href: "/resources", label: "学习资料" },
  { href: "/self-test", label: "自我测试" },
  { href: "/glossary", label: "术语表" },
] as const;
