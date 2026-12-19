import Markdown from "@/components/markdown/Markdown";
import Callout from "@/components/markdown/Callout";
import PermissionLab from "@/components/labs/PermissionLab";
import MemoryLab from "@/components/labs/MemoryLab";
import FrameworkPicker from "@/components/labs/FrameworkPicker";
import { parseChapter } from "@/lib/markdown-split";

function renderLab(name: string) {
  switch (name) {
    case "permission":
      return <PermissionLab />;
    case "memory":
      return <MemoryLab />;
    case "framework-picker":
      return <FrameworkPicker />;
    default:
      return null;
  }
}

export default function ChapterBody({ source }: { source: string }) {
  const segments = parseChapter(source);
  return (
    <>
      {segments.map((segment, index) => {
        if (segment.type === "markdown") {
          return <Markdown key={index} content={segment.content} />;
        }
        if (segment.type === "callout") {
          return (
            <Callout
              key={index}
              kind={segment.kind}
              title={segment.title || undefined}
            >
              <Markdown content={segment.content} />
            </Callout>
          );
        }
        return <div key={index}>{renderLab(segment.name)}</div>;
      })}
    </>
  );
}
