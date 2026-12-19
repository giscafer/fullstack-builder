export type CalloutKind =
  | "insight"
  | "pitfall"
  | "interview"
  | "note"
  | "practice"
  | "warning";

export type ChapterSegment =
  | { type: "markdown"; content: string }
  | {
      type: "callout";
      kind: CalloutKind;
      title: string;
      content: string;
    }
  | { type: "lab"; name: string };

const CALLOUT_OPEN =
  /^:::(insight|pitfall|interview|note|practice|warning)\s*(.*)$/i;
const LAB_LINE = /^<!--\s*lab:([a-z0-9-]+)\s*-->$/i;

function isFence(line: string): boolean {
  return /^```/.test(line.trim());
}

export function parseChapter(source: string): ChapterSegment[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const segments: ChapterSegment[] = [];
  let markdownBuffer: string[] = [];
  let i = 0;

  function flushMarkdown() {
    const content = markdownBuffer.join("\n").trim();
    if (content) segments.push({ type: "markdown", content });
    markdownBuffer = [];
  }

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const fenceOpen =
      markdownBuffer.filter((bufferLine) => isFence(bufferLine)).length % 2 === 1;

    const calloutMatch = line.match(CALLOUT_OPEN);
    const labMatch = line.match(LAB_LINE);

    if (calloutMatch && !fenceOpen) {
      flushMarkdown();
      const kind = calloutMatch[1].toLowerCase() as CalloutKind;
      const title = calloutMatch[2].trim();
      const body: string[] = [];
      i += 1;
      let closed = false;
      while (i < lines.length) {
        if (lines[i].trim() === ":::") {
          closed = true;
          i += 1;
          break;
        }
        body.push(lines[i]);
        i += 1;
      }
      if (!closed) {
        body.push("", "（提示：这个提示块缺少结束的 ::: 标记）");
      }
      segments.push({
        type: "callout",
        kind,
        title,
        content: body.join("\n").trim(),
      });
      continue;
    }

    if (labMatch && !fenceOpen) {
      flushMarkdown();
      segments.push({ type: "lab", name: labMatch[1].toLowerCase() });
      i += 1;
      continue;
    }

    markdownBuffer.push(line);
    i += 1;
  }

  flushMarkdown();
  return segments;
}
