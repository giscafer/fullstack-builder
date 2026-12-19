import fs from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import { chapters, parts } from "../content/curriculum";
import { getChapterMarkdown, stripMarkdownForSearch } from "../lib/chapters";

type SearchDoc = {
  slug: string;
  number: number;
  title: string;
  part: string;
  heading: string;
  headingId: string;
  text: string;
};

type Section = { heading: string; headingId: string; body: string[] };

const CHUNK_SIZE = 760;

function main() {
  const partMap = new Map(parts.map((part) => [part.id, part.title]));
  const docs: SearchDoc[] = [];

  for (const chapter of chapters) {
    const markdown = getChapterMarkdown(chapter.slug);
    if (!markdown) {
      console.warn(`[search-index] missing chapter file: ${chapter.slug}`);
      continue;
    }

    const slugger = new GithubSlugger();
    const sections: Section[] = [];
    let current: Section = {
      heading: chapter.title,
      headingId: "",
      body: [],
    };
    let inFence = false;
    const lines = markdown.split(/\r?\n/);

    for (const line of lines) {
      if (line.trim().startsWith("```")) {
        inFence = !inFence;
        current.body.push("");
        continue;
      }
      if (!inFence) {
        const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
        if (headingMatch) {
          const rawText = headingMatch[2]
            .replace(/`([^`]+)`/g, "$1")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replace(/[*_]/g, "")
            .trim();
          const id = slugger.slug(rawText);
          if (headingMatch[1].length <= 3 && current.body.some((item) => item.trim())) {
            sections.push(current);
          }
          if (headingMatch[1].length <= 3) {
            current = { heading: rawText, headingId: id, body: [] };
            continue;
          }
        }
      }
      current.body.push(line);
    }
    if (current.body.some((item) => item.trim())) sections.push(current);

    for (const section of sections) {
      const clean = stripMarkdownForSearch(section.body.join("\n"));
      if (!clean) continue;
      const chunks: string[] = [];
      for (let offset = 0; offset < clean.length; offset += CHUNK_SIZE) {
        chunks.push(clean.slice(offset, offset + CHUNK_SIZE));
      }
      chunks.forEach((chunk) => {
        docs.push({
          slug: chapter.slug,
          number: chapter.number,
          title: chapter.title,
          part: partMap.get(chapter.partId) ?? "",
          heading: section.heading,
          headingId: section.headingId,
          text: chunk,
        });
      });
    }
  }

  const outputDir = path.join(process.cwd(), "public");
  fs.mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "search-index.json");
  fs.writeFileSync(outputPath, JSON.stringify(docs));
  console.log(
    `[search-index] wrote ${docs.length} chunks to ${path.relative(process.cwd(), outputPath)}`,
  );
}

main();
