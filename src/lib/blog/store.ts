// Server-only: reads secrets from the environment. Never import this from a
// client component. Public readers only ever see `status = published` rows;
// everything else must be called after requireAdmin().
import { getSupabaseConfig } from "@/lib/supabase";
import { EMPTY_DOC, normalizeDoc, type Doc } from "./content";
import { isPostStatus, isSlug, type PostInput, type PostStatus } from "./schema";

/** Cache tag for every public blog read; server actions expire it on writes. */
export const BLOG_CACHE_TAG = "blog-posts";
const PUBLIC_REVALIDATE_SECONDS = 300;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isPostId(value: string): boolean {
  return UUID.test(value);
}

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: PostStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PostRecord = PostSummary & { content: Doc };

const SUMMARY_COLUMNS = "id,slug,title,description,status,published_at,created_at,updated_at";
const RECORD_COLUMNS = `${SUMMARY_COLUMNS},content`;

function toSummary(row: unknown): PostSummary | null {
  if (typeof row !== "object" || row === null) return null;
  const r = row as Record<string, unknown>;
  const text = (key: string) => (typeof r[key] === "string" ? (r[key] as string) : null);

  const id = text("id");
  const slug = text("slug");
  const title = text("title");
  const status = text("status");
  const createdAt = text("created_at");
  const updatedAt = text("updated_at");
  if (!id || !slug || !title || !status || !isPostStatus(status) || !createdAt || !updatedAt) {
    return null;
  }

  return {
    id,
    slug,
    title,
    description: text("description") ?? "",
    status,
    publishedAt: text("published_at"),
    createdAt,
    updatedAt,
  };
}

function toRecord(row: unknown): PostRecord | null {
  const summary = toSummary(row);
  if (!summary) return null;
  // Stored content is re-validated on the way out as well as on the way in.
  const content = normalizeDoc((row as Record<string, unknown>).content) ?? EMPTY_DOC;
  return { ...summary, content };
}

type Request = {
  query?: URLSearchParams;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  /** Public reads are cached and tagged; admin reads and writes never are. */
  cached?: boolean;
};

async function request(
  { query, method = "GET", body, headers = {}, cached = false }: Request,
): Promise<Response | null> {
  const config = getSupabaseConfig("blog_posts");
  if (!config) return null;

  try {
    return await fetch(query ? `${config.endpoint}?${query}` : config.endpoint, {
      method,
      headers: {
        ...config.headers,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
      ...(cached
        ? { next: { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [BLOG_CACHE_TAG] } }
        : { cache: "no-store" as const }),
    });
  } catch (error) {
    console.error(
      `[blog] ${method} request failed:`,
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
}

async function readRows<T>(
  req: Request,
  map: (row: unknown) => T | null,
): Promise<T[] | null> {
  const response = await request(req);
  if (!response) return null;
  if (!response.ok) {
    console.error("[blog] read rejected with status", response.status);
    return null;
  }
  const body: unknown = await response.json();
  if (!Array.isArray(body)) return null;
  return body.map(map).filter((row): row is T => row !== null);
}

// ---------------------------------------------------------------------------
// Public reads (published posts only, cached).
// ---------------------------------------------------------------------------

export function listPublishedPosts(): Promise<PostSummary[] | null> {
  const query = new URLSearchParams({
    select: SUMMARY_COLUMNS,
    status: "eq.published",
    order: "published_at.desc",
    limit: "500",
  });
  return readRows({ query, cached: true }, toSummary);
}

export async function getPublishedPost(slug: string): Promise<PostRecord | null | "error"> {
  if (!isSlug(slug)) return null;
  const query = new URLSearchParams({
    select: RECORD_COLUMNS,
    slug: `eq.${slug}`,
    status: "eq.published",
    limit: "1",
  });
  const rows = await readRows({ query, cached: true }, toRecord);
  if (!rows) return "error";
  return rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Admin (callers must have passed requireAdmin()).
// ---------------------------------------------------------------------------

export function listAllPosts(): Promise<PostSummary[] | null> {
  const query = new URLSearchParams({
    select: SUMMARY_COLUMNS,
    order: "created_at.desc",
    limit: "500",
  });
  return readRows({ query }, toSummary);
}

export async function getPost(id: string): Promise<PostRecord | null | "error"> {
  if (!isPostId(id)) return null;
  const query = new URLSearchParams({ select: RECORD_COLUMNS, id: `eq.${id}`, limit: "1" });
  const rows = await readRows({ query }, toRecord);
  if (!rows) return "error";
  return rows[0] ?? null;
}

export type WriteResult =
  | { ok: true; post: PostSummary }
  | { ok: false; reason: "duplicate_slug" | "not_found" | "failed" };

function toColumns(input: PostInput, publishedAt: string | null) {
  return {
    slug: input.slug,
    title: input.title,
    description: input.description,
    content: input.content,
    status: input.status,
    published_at: publishedAt,
  };
}

async function write(req: Request): Promise<WriteResult> {
  const response = await request({ ...req, headers: { Prefer: "return=representation" } });
  if (!response) return { ok: false, reason: "failed" };

  // Unique violation on slug. The body may echo submitted values; not logged.
  if (response.status === 409) return { ok: false, reason: "duplicate_slug" };
  if (!response.ok) {
    console.error(`[blog] ${req.method} rejected with status`, response.status);
    return { ok: false, reason: "failed" };
  }

  const body: unknown = await response.json();
  const post = Array.isArray(body) ? toSummary(body[0]) : null;
  return post ? { ok: true, post } : { ok: false, reason: "not_found" };
}

export function createPost(input: PostInput): Promise<WriteResult> {
  const publishedAt = input.status === "published" ? new Date().toISOString() : null;
  return write({
    method: "POST",
    query: new URLSearchParams({ select: SUMMARY_COLUMNS }),
    body: toColumns(input, publishedAt),
  });
}

/**
 * Publishing keeps the original publication date if the post was published
 * before, so unpublishing and republishing doesn't move it up the list.
 */
export function updatePost(
  id: string,
  input: PostInput,
  previousPublishedAt: string | null,
): Promise<WriteResult> {
  if (!isPostId(id)) return Promise.resolve({ ok: false, reason: "not_found" });
  const publishedAt =
    previousPublishedAt ?? (input.status === "published" ? new Date().toISOString() : null);
  return write({
    method: "PATCH",
    query: new URLSearchParams({ select: SUMMARY_COLUMNS, id: `eq.${id}` }),
    body: toColumns(input, publishedAt),
  });
}

export function deletePost(id: string): Promise<WriteResult> {
  if (!isPostId(id)) return Promise.resolve({ ok: false, reason: "not_found" });
  return write({
    method: "DELETE",
    query: new URLSearchParams({ select: SUMMARY_COLUMNS, id: `eq.${id}` }),
  });
}
