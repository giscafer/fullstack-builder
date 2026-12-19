import fs from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import { chapterBySlug, formatChapterNumber } from "@/content/curriculum";
import type { TocItem } from "@/lib/types";

const CHAPTERS_DIR = path.join(process.cwd(), "content", "chapters");

export function getChapterFilePath(slug: string): string | null {
  const chapter = chapterBySlug.get(slug);
  if (!chapter) return null;
  return path.join(
    CHAPTERS_DIR,
    `${formatChapterNumber(chapter.number)}-${slug}.md`,
  );
}

export function stripInlineMarkdown(value: string): string {
  return value
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/<[^>]+>/g, "")
    .replace(/\\([\\`*_{}[\]()#+\-.!])/g, "$1")
    .trim();
}

export function extractToc(markdown: string): TocItem[] {
  const slugger = new GithubSlugger();
  const toc: TocItem[] = [];
  let inFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^(#{2,6})\s+(.+?)\s*#*\s*$/);
    if (!match) continue;
    const depth = match[1].length;
    const text = stripInlineMarkdown(match[2]);
    if (!text) continue;
    const id = slugger.slug(text);
    if (depth === 2 || depth === 3) {
      toc.push({ id, text, depth: depth as 2 | 3 });
    }
  }
  return toc;
}

export function getChapterMarkdown(slug: string): string | null {
  const filePath = getChapterFilePath(slug);
  if (!filePath) return null;
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

export function getChapterWithToc(slug: string): {
  markdown: string;
  toc: TocItem[];
} | null {
  const markdown = getChapterMarkdown(slug);
  if (markdown === null) return null;
  return { markdown, toc: extractToc(markdown) };
}

export function stripMarkdownForSearch(markdown: string): string {
  return markdown
    .replace(/```[\w-]*\n?/g, "\n")
    .replace(/^:::(?:insight|pitfall|interview|note|practice|warning).*$/gm, " ")
    .replace(/^:::\s*$/gm, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
