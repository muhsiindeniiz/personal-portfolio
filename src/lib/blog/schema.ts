// Shared between the admin editor and the server actions, so both sides
// enforce exactly the same rules. Keep this file free of server-only imports.
import { docText, normalizeDoc, type Doc } from "./content";

export const POST_STATUSES = [
  { value: "draft", label: "Taslak" },
  { value: "published", label: "Yayında" },
] as const;

export type PostStatus = (typeof POST_STATUSES)[number]["value"];

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 200;
export const SLUG_MAX = 80;
/** Upper bound on the serialized document (characters), under the server action body limit. */
export const CONTENT_MAX_CHARS = 500_000;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isSlug(value: string): boolean {
  return value.length <= SLUG_MAX && SLUG.test(value);
}

const TURKISH: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u",
  Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u",
};

/** "Bitmemiş İşler" → "bitmemis-isler" */
export function slugify(value: string): string {
  return value
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (char) => TURKISH[char])
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/g, "");
}

export function isPostStatus(value: string): value is PostStatus {
  return POST_STATUSES.some((option) => option.value === value);
}

export type PostFormValues = {
  title: string;
  slug: string;
  description: string;
  status: string;
  content: unknown;
};

export type PostField = keyof PostFormValues;

/** Validated, normalized post ready to be stored. */
export type PostInput = {
  title: string;
  slug: string;
  description: string;
  status: PostStatus;
  content: Doc;
};

export type PostFieldErrors = Partial<Record<PostField, string>>;

export type PostValidationResult =
  | { ok: true; data: PostInput }
  | { ok: false; errors: PostFieldErrors };

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value : "";
}

/** Validates untrusted input. Text values are trimmed before checks. */
export function validatePost(input: unknown): PostValidationResult {
  const source =
    typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const errors: PostFieldErrors = {};

  const title = readString(source, "title").trim();
  if (!title) errors.title = "Başlık zorunludur.";
  else if (title.length > TITLE_MAX) errors.title = `En fazla ${TITLE_MAX} karakter yazabilirsin.`;

  const slug = readString(source, "slug").trim();
  if (!slug) errors.slug = "Adres zorunludur.";
  else if (!isSlug(slug))
    errors.slug = "Yalnızca küçük harf, rakam ve tire kullanabilirsin (ör. bitmemis-isler).";

  const description = readString(source, "description").trim();
  if (description.length > DESCRIPTION_MAX)
    errors.description = `En fazla ${DESCRIPTION_MAX} karakter yazabilirsin.`;

  const status = readString(source, "status");
  if (!isPostStatus(status)) errors.status = "Durum seçmelisin.";

  let content: Doc | null = null;
  let serialized = "";
  try {
    serialized = JSON.stringify(source.content) ?? "";
  } catch {
    // Circular or otherwise unserializable input.
  }
  if (!serialized || serialized.length > CONTENT_MAX_CHARS) {
    errors.content = "İçerik çok uzun ya da okunamadı.";
  } else {
    content = normalizeDoc(source.content);
    if (!content) errors.content = "İçerik desteklenmeyen öğeler içeriyor.";
    else if (!docText(content).trim()) errors.content = "İçerik boş olamaz.";
  }

  if (Object.keys(errors).length > 0 || !content || !isPostStatus(status)) {
    return { ok: false, errors };
  }

  return { ok: true, data: { title, slug, description, status, content } };
}

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
  timeZone: "Europe/Istanbul",
});

/** "2025-05-31T…" → "May '25", matching the original blog footer. */
export function plantedLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = monthFormatter.formatToParts(date);
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  return `${month} '${year}`;
}
