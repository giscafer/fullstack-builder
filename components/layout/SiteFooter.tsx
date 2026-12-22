import Link from "next/link";
import { SITE } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <Link href="/" className="site-brand">
            <span className="brand-mark">FSB</span>
            <span className="site-brand-text">
              <strong>全栈Builder</strong>
              <small>Agent 工程与架构自测手册</small>
            </span>
          </Link>
          <p>
            一本写给 Builder 的开源电子书。把模型外面的工程系统讲清楚，
            也把面试里真正拉开差距的取舍讲清楚。
          </p>
        </div>

        <div className="footer-col">
          <p className="footer-label">阅读</p>
          <Link href="/chapters/why-agent-harness">从第 01 章开始</Link>
          <Link href="/#curriculum">全书目录</Link>
          <Link href="/roadmap">学习路线</Link>
          <Link href="/resources">学习资料</Link>
        </div>

        <div className="footer-col">
          <p className="footer-label">练习</p>
          <Link href="/self-test">自我测试</Link>
          <Link href="/glossary">术语表</Link>
          <Link href="/about">关于本书</Link>
        </div>

        <div className="footer-col">
          <p className="footer-label">项目</p>
          <a href={SITE.github} target="_blank" rel="noreferrer">
            GitHub 源码
          </a>
          <a href={SITE.courseUrl} target="_blank" rel="noreferrer">
            原课程页面
          </a>
          <a href={`${SITE.github}/issues`} target="_blank" rel="noreferrer">
            反馈与勘误
          </a>
        </div>

        <div className="footer-col">
          <p className="footer-label">友链</p>
          <a href="https://study.giscafer.com/" target="_blank" rel="noopener noreferrer">
            见微学堂
          </a>
        </div>
      </div>

      <div className="site-footer-bottom">
        <span>© 2026 全栈Builder · 由 giscafer 维护</span>
        <span>
          课程与商标归各自所有者；本书为独立学习笔记与原创扩展，与 DeepLearning.AI 无隶属关系。
        </span>
      </div>
    </footer>
  );
}
