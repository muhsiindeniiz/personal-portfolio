"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { ReactNode } from "react";
import { proseClassName } from "@/components/PostContent";
import { isSafeHref, type Doc } from "@/lib/blog/content";

/** id of the content error message; the editable area points at it. */
export const CONTENT_ERROR_ID = "post-content-error";

// The editor's schema is limited to what normalizeDoc() and PostContent
// accept; anything else pasted in is dropped by ProseMirror's schema.
export function usePostEditor(initialContent: Doc, onChange: () => void): Editor | null {
  return useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: { languageClassPrefix: null },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          isAllowedUri: (url, ctx) =>
            ctx.defaultValidate(url) &&
            (isSafeHref(url) || isSafeHref(`${ctx.defaultProtocol}://${url}`)),
        },
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: `${proseClassName} min-h-72 px-4 py-4 focus:outline-none`,
        "aria-labelledby": "post-content-label",
        "aria-multiline": "true",
        role: "textbox",
        "aria-describedby": CONTENT_ERROR_ID,
      },
    },
    onUpdate: onChange,
  });
}

/** Turns what the author typed into an href, or null if it's not allowed. */
function toHref(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const withScheme = /^(https?:|mailto:|\/)/i.test(value) ? value : `https://${value}`;
  return isSafeHref(withScheme) ? withScheme : null;
}

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keeps focus (and the selection) in the editor when clicked with a mouse.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="min-w-8 rounded px-2 py-1 font-mono text-xs text-muted-foreground transition-colors hocus:bg-muted hocus:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />;

export default function RichTextEditor({
  editor,
  invalid,
}: {
  editor: Editor | null;
  invalid?: boolean;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e && {
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        strike: e.isActive("strike"),
        code: e.isActive("code"),
        link: e.isActive("link"),
        h2: e.isActive("heading", { level: 2 }),
        h3: e.isActive("heading", { level: 3 }),
        bulletList: e.isActive("bulletList"),
        orderedList: e.isActive("orderedList"),
        blockquote: e.isActive("blockquote"),
        codeBlock: e.isActive("codeBlock"),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      },
  });

  function editLink() {
    if (!editor) return;
    const current = editor.getAttributes("link").href as string | undefined;
    const input = window.prompt("Bağlantı adresi (boş bırakırsan kaldırılır)", current ?? "https://");
    if (input === null) return;

    const chain = editor.chain().focus().extendMarkRange("link");
    if (!input.trim()) {
      chain.unsetLink().run();
      return;
    }
    const href = toHref(input);
    if (!href) {
      window.alert("Yalnızca http(s), mailto veya / ile başlayan site içi adresler kullanılabilir.");
      return;
    }
    chain.setLink({ href }).run();
  }

  const run = (fn: (e: Editor) => void) => () => editor && fn(editor);

  return (
    <div
      aria-invalid={invalid || undefined}
      className="overflow-hidden rounded-md border bg-muted/40 transition-colors focus-within:border-ring focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring aria-invalid:border-destructive"
    >
      <div
        role="toolbar"
        aria-label="Biçimlendirme"
        className="flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5"
      >
        <ToolbarButton label="Kalın" active={state?.bold} onClick={run((e) => e.chain().focus().toggleBold().run())}>
          <strong>B</strong>
        </ToolbarButton>
        <ToolbarButton label="İtalik" active={state?.italic} onClick={run((e) => e.chain().focus().toggleItalic().run())}>
          <em>I</em>
        </ToolbarButton>
        <ToolbarButton label="Üstü çizili" active={state?.strike} onClick={run((e) => e.chain().focus().toggleStrike().run())}>
          <s>S</s>
        </ToolbarButton>
        <ToolbarButton label="Satır içi kod" active={state?.code} onClick={run((e) => e.chain().focus().toggleCode().run())}>
          {"<>"}
        </ToolbarButton>
        <ToolbarButton label="Bağlantı" active={state?.link} onClick={editLink}>
          Link
        </ToolbarButton>
        <Divider />
        <ToolbarButton label="Başlık" active={state?.h2} onClick={run((e) => e.chain().focus().toggleHeading({ level: 2 }).run())}>
          H2
        </ToolbarButton>
        <ToolbarButton label="Alt başlık" active={state?.h3} onClick={run((e) => e.chain().focus().toggleHeading({ level: 3 }).run())}>
          H3
        </ToolbarButton>
        <ToolbarButton label="Madde listesi" active={state?.bulletList} onClick={run((e) => e.chain().focus().toggleBulletList().run())}>
          •
        </ToolbarButton>
        <ToolbarButton label="Numaralı liste" active={state?.orderedList} onClick={run((e) => e.chain().focus().toggleOrderedList().run())}>
          1.
        </ToolbarButton>
        <ToolbarButton label="Alıntı" active={state?.blockquote} onClick={run((e) => e.chain().focus().toggleBlockquote().run())}>
          ❝
        </ToolbarButton>
        <ToolbarButton label="Kod bloğu" active={state?.codeBlock} onClick={run((e) => e.chain().focus().toggleCodeBlock().run())}>
          {"{ }"}
        </ToolbarButton>
        <ToolbarButton label="Ayırıcı çizgi" onClick={run((e) => e.chain().focus().setHorizontalRule().run())}>
          —
        </ToolbarButton>
        <Divider />
        <ToolbarButton label="Geri al" disabled={!state?.canUndo} onClick={run((e) => e.chain().focus().undo().run())}>
          ↺
        </ToolbarButton>
        <ToolbarButton label="Yinele" disabled={!state?.canRedo} onClick={run((e) => e.chain().focus().redo().run())}>
          ↻
        </ToolbarButton>
      </div>

      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div aria-hidden="true" className="min-h-72" />
      )}
    </div>
  );
}
