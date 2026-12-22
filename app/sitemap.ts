import type { MetadataRoute } from "next";
import { chapters, chapterPath } from "@/content/curriculum";
import { SITE } from "@/lib/site";

const baseUrl = SITE.url.replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(SITE.updated);
  return [
    { url: `${baseUrl}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/roadmap`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/resources`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/self-test`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/glossary`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/about`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    ...chapters.map((chapter) => ({
      url: `${baseUrl}${chapterPath(chapter.slug)}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
