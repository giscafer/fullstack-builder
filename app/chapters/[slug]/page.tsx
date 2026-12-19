import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Clock,
  GitBranch,
} from "@phosphor-icons/react/dist/ssr";
import ChapterShell from "@/components/reader/ChapterShell";
import ChapterBody from "@/components/markdown/ChapterBody";
import ChapterQuiz from "@/components/reader/ChapterQuiz";
import {
  chapterPath,
  chapters,
  formatChapterNumber,
  getAdjacentChapters,
  getChapterWithPart,
} from "@/content/curriculum";
import { getQuiz } from "@/content/quizzes";
import { getChapterWithToc } from "@/lib/chapters";
import type { TocItem } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return chapters.map((chapter) => ({ slug: chapter.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const chapter = getChapterWithPart(slug);
  if (!chapter) return {};
  const url = chapterPath(slug);
  return {
    title: `${formatChapterNumber(chapter.number)} ${chapter.title}`,
    description: chapter.summary,
    keywords: chapter.tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: `${formatChapterNumber(chapter.number)} ${chapter.title}｜全栈Builder`,
      description: chapter.summary,
    },
    twitter: {
      card: "summary_large_image",
      title: `${formatChapterNumber(chapter.number)} ${chapter.title}｜全栈Builder`,
      description: chapter.summary,
    },
  };
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chapter = getChapterWithPart(slug);
  if (!chapter) notFound();

  const content = getChapterWithToc(slug);
  if (!content) notFound();

  const { previous, next } = getAdjacentChapters(slug);
  const quiz = getQuiz(slug);
  const toc: TocItem[] = content.toc;

  return (
    <ChapterShell
      chapter={chapter}
      toc={toc}
      previous={previous}
      next={next}
    >
      <header className="chapter-header">
        <div className="chapter-header-top">
          <span
            className="chapter-part"
            style={{ "--part-color": chapter.part.color } as React.CSSProperties}
          >
            Part {chapter.part.number} · {chapter.part.title}
          </span>
          <span className="chapter-ghost">CH. {formatChapterNumber(chapter.number)}</span>
        </div>
        <h1 className="chapter-title">{chapter.title}</h1>
        <p className="chapter-summary">{chapter.summary}</p>
        <div className="chapter-meta">
          <span className="chapter-meta-item">
            <BookOpen size={14} weight="bold" aria-hidden="true" />
            {chapter.part.subtitle}
          </span>
          <span className="chapter-meta-item">
            <Clock size={14} weight="bold" aria-hidden="true" />
            约 {chapter.minutes} 分钟
          </span>
          <span className="chapter-meta-item">
            <GitBranch size={14} weight="bold" aria-hidden="true" />
            {chapter.level}
          </span>
          <span className="chapter-tags" aria-label="关键词">
            {chapter.tags.map((tag) => (
              <span key={tag} className="chapter-tag">
                {tag}
              </span>
            ))}
          </span>
        </div>
      </header>

      <div className="prose">
        <ChapterBody source={content.markdown} />
      </div>

      {quiz ? (
        <ChapterQuiz
          slug={chapter.slug}
          title="本章自测：检验这些取舍"
          questions={quiz}
        />
      ) : null}
    </ChapterShell>
  );
}
