"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  GithubLogo,
  List,
  X,
} from "@phosphor-icons/react";
import { NAV_LINKS, SITE } from "@/lib/site";
import SearchTrigger from "@/components/ui/SearchTrigger";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand" aria-label="全栈Builder 首页">
          <span className="brand-mark">FSB</span>
          <span className="site-brand-text">
            <strong>全栈Builder</strong>
            <small>Agent 工程与架构自测手册</small>
          </span>
        </Link>

        <nav className="site-nav" aria-label="主导航">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                pathname === link.href.split("#")[0] && link.href !== "/#curriculum"
                  ? "is-active"
                  : ""
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="site-actions">
          <SearchTrigger />
          <ThemeToggle />
          <Link
            href={SITE.github}
            target="_blank"
            rel="noreferrer"
            className="icon-button site-github"
            aria-label="在 GitHub 查看源码"
            title="GitHub 源码"
          >
            <GithubLogo size={19} weight="bold" aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="icon-button site-menu-button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            aria-expanded={menuOpen}
            aria-controls="mobile-site-nav"
          >
            {menuOpen ? (
              <X size={20} weight="bold" />
            ) : (
              <List size={20} weight="bold" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-site-nav" className="mobile-site-nav" aria-label="移动端导航">
          {NAV_LINKS.map((link, index) => (
            <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {link.label}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          ))}
          <Link href="/about" onClick={() => setMenuOpen(false)}>
            <span>{String(NAV_LINKS.length + 1).padStart(2, "0")}</span>
            关于本书
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </nav>
      )}
    </header>
  );
}
