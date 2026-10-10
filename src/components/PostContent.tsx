import type { ReactNode } from "react";
import { normalizeDoc, type DocNode, type Mark } from "@/lib/blog/content";
import styles from "./PostContent.module.css";

// Renders a Tiptap document as React elements. No HTML string is ever
// injected: React escapes all text, and the document is re-normalized here so
// only whitelisted nodes, marks and safe link targets reach the page.

function applyMark(mark: Mark, child: ReactNode, key: number): ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong key={key}>{child}</strong>;
    case "italic":
      return <em key={key}>{child}</em>;
    case "strike":
      return <s key={key}>{child}</s>;
    case "underline":
      return <u key={key}>{child}</u>;
    case "code":
      return <code key={key}>{child}</code>;
    case "link": {
      const external = !mark.attrs.href.startsWith("/");
      return (
        <a
          key={key}
          href={mark.attrs.href}
          {...(external && { target: "_blank", rel: "noopener noreferrer nofollow" })}
        >
          {child}
        </a>
      );
    }
  }
}

function renderNode(node: DocNode, key: number): ReactNode {
  if (node.type === "text") {
    return (node.marks ?? []).reduceRight<ReactNode>(
      (child, mark) => applyMark(mark, child, key),
      node.text,
    );
  }
  if (node.type === "hardBreak") return <br key={key} />;
  if (node.type === "horizontalRule") return <hr key={key} />;

  const children = node.content?.map(renderNode);
  switch (node.type) {
    case "paragraph":
      return <p key={key}>{children}</p>;
    case "heading":
      return node.attrs.level === 3 ? <h3 key={key}>{children}</h3> : <h2 key={key}>{children}</h2>;
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    case "orderedList":
      return (
        <ol key={key} start={node.attrs.start}>
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "codeBlock":
      return (
        <pre key={key}>
          <code>{children}</code>
        </pre>
      );
  }
}

export default function PostContent({ content }: { content: unknown }) {
  const doc = normalizeDoc(content);
  if (!doc) return null;
  return <div className={styles.prose}>{doc.content.map(renderNode)}</div>;
}

export const proseClassName = styles.prose;
