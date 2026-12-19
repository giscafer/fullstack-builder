import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import CodeBlock from "@/components/markdown/CodeBlock";

const components: Components = {
  pre({ children }) {
    return <CodeBlock>{children}</CodeBlock>;
  },
  h2({ id, children }) {
    return (
      <h2 id={id} className="md-h2">
        <span>{children}</span>
        {id ? (
          <a href={`#${id}`} className="heading-anchor" aria-label="复制本节链接">
            #
          </a>
        ) : null}
      </h2>
    );
  },
  h3({ id, children }) {
    return (
      <h3 id={id} className="md-h3">
        <span>{children}</span>
        {id ? (
          <a href={`#${id}`} className="heading-anchor" aria-label="复制本节链接">
            #
          </a>
        ) : null}
      </h3>
    );
  },
  a({ href, children }) {
    const external = Boolean(href && /^https?:\/\//.test(href));
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </a>
    );
  },
  table({ children }) {
    return (
      <div className="table-scroll" tabIndex={0}>
        <table>{children}</table>
      </div>
    );
  },
};

export default function Markdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[
        rehypeSlug,
        [rehypeHighlight, { detect: false, ignoreMissing: true }],
      ]}
      components={components}
    >
      {content}
    </ReactMarkdown>
  );
}
