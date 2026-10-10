// Shared between the editor and the server. Post bodies are Tiptap
// (ProseMirror) JSON documents. Everything that leaves the editor or the
// database goes through normalizeDoc(), which rebuilds the tree from a
// whitelist of node types, mark types and attributes, so nothing unexpected
// (event handlers, raw HTML, javascript: links, unknown attrs) can survive.
// Keep this file free of server-only imports.

export type Mark =
  | { type: "bold" | "italic" | "strike" | "underline" | "code" }
  | { type: "link"; attrs: { href: string } };

export type DocNode =
  | { type: "text"; text: string; marks?: Mark[] }
  | { type: "hardBreak" }
  | { type: "horizontalRule" }
  | { type: "heading"; attrs: { level: 2 | 3 }; content?: DocNode[] }
  | { type: "orderedList"; attrs: { start: number }; content?: DocNode[] }
  | {
      type: "paragraph" | "blockquote" | "bulletList" | "listItem" | "codeBlock";
      content?: DocNode[];
    };

export type Doc = { type: "doc"; content: DocNode[] };

export const EMPTY_DOC: Doc = { type: "doc", content: [{ type: "paragraph" }] };

const CONTAINER_TYPES = new Set([
  "paragraph",
  "blockquote",
  "bulletList",
  "listItem",
  "codeBlock",
]);
const SIMPLE_MARKS = new Set(["bold", "italic", "strike", "underline", "code"]);

const MAX_DEPTH = 16;
const MAX_NODES = 10_000;
const MAX_TEXT_LENGTH = 100_000;
const MAX_HREF_LENGTH = 2048;

/**
 * Links may only point to http(s), mailto, or a same-site path. Anything else
 * (javascript:, data:, protocol-relative //host, …) is rejected.
 */
export function isSafeHref(href: string): boolean {
  const value = href.trim();
  if (!value || value.length > MAX_HREF_LENGTH) return false;
  // Control characters and whitespace can be used to smuggle schemes past parsers.
  if (/[\u0000- \u007f-\u009f]/.test(value)) return false;

  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol === "mailto:") return true;
  return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
}

type Budget = { nodes: number; text: number };

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function normalizeMarks(value: unknown): Mark[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 10) return null;

  const marks: Mark[] = [];
  for (const raw of value) {
    const mark = asRecord(raw);
    if (!mark || typeof mark.type !== "string") return null;

    if (SIMPLE_MARKS.has(mark.type)) {
      marks.push({ type: mark.type as "bold" });
    } else if (mark.type === "link") {
      const href = asRecord(mark.attrs)?.href;
      // An unsafe link is dropped rather than rejecting the whole document.
      if (typeof href === "string" && isSafeHref(href)) {
        marks.push({ type: "link", attrs: { href: href.trim() } });
      }
    } else {
      return null;
    }
  }
  return marks;
}

function normalizeChildren(value: unknown, depth: number, budget: Budget): DocNode[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return null;

  const children: DocNode[] = [];
  for (const raw of value) {
    const node = normalizeNode(raw, depth + 1, budget);
    if (node === null) return null;
    if (node !== "skip") children.push(node);
  }
  return children;
}

function normalizeNode(value: unknown, depth: number, budget: Budget): DocNode | "skip" | null {
  if (depth > MAX_DEPTH || ++budget.nodes > MAX_NODES) return null;

  const node = asRecord(value);
  if (!node || typeof node.type !== "string") return null;
  const { type } = node;

  if (type === "text") {
    if (typeof node.text !== "string") return null;
    if (node.text === "") return "skip";
    budget.text += node.text.length;
    if (budget.text > MAX_TEXT_LENGTH) return null;
    const marks = normalizeMarks(node.marks);
    if (!marks) return null;
    return marks.length ? { type, text: node.text, marks } : { type, text: node.text };
  }

  if (type === "hardBreak" || type === "horizontalRule") return { type: type as "hardBreak" };

  const content = normalizeChildren(node.content, depth, budget);
  if (!content) return null;
  const withContent = <T extends object>(base: T) =>
    content.length ? { ...base, content } : base;

  if (type === "heading") {
    const level: 2 | 3 = asRecord(node.attrs)?.level === 3 ? 3 : 2;
    return withContent({ type: "heading" as const, attrs: { level } });
  }

  if (type === "orderedList") {
    const start = asRecord(node.attrs)?.start;
    const safeStart =
      typeof start === "number" && Number.isInteger(start) && start >= 1 && start <= 10_000
        ? start
        : 1;
    return withContent({ type: "orderedList" as const, attrs: { start: safeStart } });
  }

  if (CONTAINER_TYPES.has(type)) {
    return withContent({ type: type as "paragraph" });
  }

  return null;
}

/** Returns a clean copy of a Tiptap document, or null if it is not acceptable. */
export function normalizeDoc(value: unknown): Doc | null {
  const doc = asRecord(value);
  if (!doc || doc.type !== "doc") return null;

  const content = normalizeChildren(doc.content, 0, { nodes: 0, text: 0 });
  if (!content) return null;
  // The editor keeps an empty paragraph after a trailing list or quote.
  const isEmptyParagraph = (node: DocNode) => node.type === "paragraph" && !("content" in node);
  while (content.length && isEmptyParagraph(content[content.length - 1])) content.pop();
  return { type: "doc", content: content.length ? content : EMPTY_DOC.content };
}

/** Plain text of a document, used to check that a post is not empty. */
export function docText(node: Doc | DocNode): string {
  if (node.type === "text") return node.text;
  if (!("content" in node) || !node.content) return "";
  return node.content.map(docText).join(" ");
}
