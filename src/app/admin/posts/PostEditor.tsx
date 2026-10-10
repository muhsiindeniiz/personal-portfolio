"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { EMPTY_DOC, type Doc } from "@/lib/blog/content";
import {
  DESCRIPTION_MAX,
  POST_STATUSES,
  SLUG_MAX,
  TITLE_MAX,
  slugify,
  validatePost,
  type PostFieldErrors,
  type PostStatus,
} from "@/lib/blog/schema";
import { createPostAction, updatePostAction, type SaveResult } from "./actions";
import RichTextEditor, { CONTENT_ERROR_ID, usePostEditor } from "./RichTextEditor";

const inputClass =
  "w-full rounded-md border bg-muted/40 px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground/50 transition-colors focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive sm:text-sm";

export type PostEditorValues = {
  title: string;
  slug: string;
  description: string;
  status: PostStatus;
  content: Doc;
};

type Props =
  | { mode: "create"; initial?: undefined }
  | { mode: "edit"; id: string; initial: PostEditorValues };

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export default function PostEditor(props: Props) {
  const initial = props.initial;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  // New posts follow the title until the slug is edited by hand; existing
  // posts keep their URL unless it's changed on purpose.
  const [slugTouched, setSlugTouched] = useState(props.mode === "edit");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<PostStatus>(initial?.status ?? "draft");
  const [errors, setErrors] = useState<PostFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dirty = useRef(false);

  const markDirty = () => {
    dirty.current = true;
  };
  /** An edited field's error is stale until the next submit re-checks it. */
  const touch = (field: keyof PostFieldErrors) => {
    dirty.current = true;
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };
  const editor = usePostEditor(initial?.content ?? EMPTY_DOC, () => touch("content"));

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || isPending) return;

    const values = { title, slug, description, status, content: editor.getJSON() };
    const validation = validatePost(values);
    if (!validation.ok) {
      setErrors(validation.errors);
      setFormError("Kaydetmeden önce işaretli alanları düzelt.");
      return;
    }

    setErrors({});
    setFormError(null);
    startTransition(async () => {
      dirty.current = false;
      // On success the action redirects, so a result only comes back on failure.
      const result: SaveResult =
        props.mode === "create"
          ? await createPostAction(validation.data)
          : await updatePostAction(props.id, validation.data);
      dirty.current = true;
      if (result.status === "invalid") {
        setErrors(result.errors);
        setFormError("Kaydetmeden önce işaretli alanları düzelt.");
      } else {
        setFormError(result.message);
      }
    });
  }

  const describedBy = (id: string, error?: string, hint?: boolean) =>
    error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isPending} className="flex flex-col gap-6">
      <Field id="post-title" label="Başlık" error={errors.title}>
        <input
          id="post-title"
          value={title}
          onChange={(e) => {
            touch("title");
            setTitle(e.target.value);
            if (!slugTouched) {
              touch("slug");
              setSlug(slugify(e.target.value));
            }
          }}
          maxLength={TITLE_MAX}
          required
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describedBy("post-title", errors.title)}
          className={inputClass}
        />
      </Field>

      <Field
        id="post-slug"
        label="Adres"
        error={errors.slug}
        hint={
          <>
            /blog/<span className="text-foreground">{slug || "…"}</span>
          </>
        }
      >
        <input
          id="post-slug"
          value={slug}
          onChange={(e) => {
            touch("slug");
            setSlugTouched(true);
            setSlug(e.target.value.toLowerCase());
          }}
          maxLength={SLUG_MAX}
          required
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={errors.slug ? true : undefined}
          aria-describedby={describedBy("post-slug", errors.slug, true)}
          className={`${inputClass} font-mono`}
        />
      </Field>

      <Field
        id="post-description"
        label="Kısa açıklama"
        error={errors.description}
        hint={`Blog listesinde başlığın yanında görünür. ${description.length}/${DESCRIPTION_MAX}`}
      >
        <input
          id="post-description"
          value={description}
          onChange={(e) => {
            touch("description");
            setDescription(e.target.value);
          }}
          maxLength={DESCRIPTION_MAX}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={describedBy("post-description", errors.description, true)}
          className={inputClass}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <span id="post-content-label" className="text-sm font-medium">
          İçerik
        </span>
        <RichTextEditor editor={editor} invalid={Boolean(errors.content)} />
        {errors.content && (
          <p id={CONTENT_ERROR_ID} className="text-sm text-destructive">
            {errors.content}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Durum</legend>
        <div className="inline-flex self-start rounded-md border p-0.5">
          {POST_STATUSES.map((option) => (
            <label
              key={option.value}
              className="cursor-pointer rounded px-3 py-1.5 text-xs text-muted-foreground transition-colors has-checked:bg-muted has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="status"
                value={option.value}
                checked={status === option.value}
                onChange={() => {
                  touch("status");
                  setStatus(option.value);
                }}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {status === "published"
            ? "Kaydedince yazı /blog sayfasında herkese görünür."
            : "Taslaklar yalnızca bu panelde görünür."}
        </p>
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending || !editor}
        className="inline-flex items-center justify-center self-start rounded-md bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Kaydediliyor…" : props.mode === "create" ? "Yazıyı oluştur" : "Değişiklikleri kaydet"}
      </button>
    </form>
  );
}
