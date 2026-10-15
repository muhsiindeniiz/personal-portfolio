// Server-only: reads secrets from the environment. Never import this from a
// client component. Likes and comments on blog posts; callers resolve the
// post themselves (published-only for readers, requireAdmin() for the admin).
import { getSupabaseConfig } from "@/lib/supabase";
import type { CommentInput } from "./comment-schema";
import { isPostId as isUuid } from "./store";

const PUBLIC_REVALIDATE_SECONDS = 300;

/** Cache tag for one post's like count and comments; actions expire it on writes. */
export function reactionsTag(postId: string): string {
  return `blog-reactions-${postId}`;
}

export type Comment = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
};

type Request = {
  table: "blog_post_likes" | "blog_post_like_counts" | "blog_post_comments";
  query: URLSearchParams;
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  /** Cached under the post's reactions tag; per-visitor reads and writes never are. */
  cacheTag?: string;
};

async function request(
  { table, query, method = "GET", body, headers = {}, cacheTag }: Request,
): Promise<Response | null> {
  const config = getSupabaseConfig(table);
  if (!config) return null;

  try {
    const response = await fetch(`${config.endpoint}?${query}`, {
      method,
      headers: {
        ...config.headers,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
      ...(cacheTag
        ? { next: { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [cacheTag] } }
        : { cache: "no-store" as const }),
    });
    // Bodies may echo submitted values (comment text); only the status is logged.
    if (!response.ok) console.error(`[blog] ${method} ${table} rejected with status`, response.status);
    return response;
  } catch (error) {
    console.error(
      `[blog] ${method} ${table} failed:`,
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
}

async function readJson(req: Request): Promise<unknown[] | null> {
  const response = await request(req);
  if (!response?.ok) return null;
  const body: unknown = await response.json();
  return Array.isArray(body) ? body : null;
}

// ---------------------------------------------------------------------------
// Likes
// ---------------------------------------------------------------------------

export async function getLikeCount(postId: string): Promise<number | null> {
  if (!isUuid(postId)) return null;
  const rows = await readJson({
    table: "blog_post_like_counts",
    query: new URLSearchParams({ select: "likes", post_id: `eq.${postId}` }),
    cacheTag: reactionsTag(postId),
  });
  if (!rows) return null;
  const likes = (rows[0] as { likes?: unknown } | undefined)?.likes;
  return typeof likes === "number" ? likes : 0;
}

export async function hasLiked(postId: string, visitorId: string): Promise<boolean> {
  if (!isUuid(postId) || !isUuid(visitorId)) return false;
  const rows = await readJson({
    table: "blog_post_likes",
    query: new URLSearchParams({
      select: "post_id",
      post_id: `eq.${postId}`,
      visitor_id: `eq.${visitorId}`,
      limit: "1",
    }),
  });
  return (rows?.length ?? 0) > 0;
}

/** Idempotent: liking twice keeps one row (primary key), unliking twice is a no-op. */
export async function setLike(postId: string, visitorId: string, liked: boolean): Promise<boolean> {
  if (!isUuid(postId) || !isUuid(visitorId)) return false;
  const response = liked
    ? await request({
        table: "blog_post_likes",
        method: "POST",
        query: new URLSearchParams({ on_conflict: "post_id,visitor_id" }),
        body: { post_id: postId, visitor_id: visitorId },
        headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      })
    : await request({
        table: "blog_post_likes",
        method: "DELETE",
        query: new URLSearchParams({ post_id: `eq.${postId}`, visitor_id: `eq.${visitorId}` }),
        headers: { Prefer: "return=minimal" },
      });
  return response?.ok ?? false;
}

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

function toComment(row: unknown): Comment | null {
  if (typeof row !== "object" || row === null) return null;
  const r = row as Record<string, unknown>;
  if (
    typeof r.id !== "string" ||
    typeof r.author_name !== "string" ||
    typeof r.body !== "string" ||
    typeof r.created_at !== "string"
  ) {
    return null;
  }
  return { id: r.id, authorName: r.author_name, body: r.body, createdAt: r.created_at };
}

/** Oldest first, like a conversation. `cached` is for public pages only. */
export async function listComments(postId: string, cached = true): Promise<Comment[] | null> {
  if (!isUuid(postId)) return null;
  const rows = await readJson({
    table: "blog_post_comments",
    query: new URLSearchParams({
      select: "id,author_name,body,created_at",
      post_id: `eq.${postId}`,
      order: "created_at.asc",
      limit: "500",
    }),
    cacheTag: cached ? reactionsTag(postId) : undefined,
  });
  return rows ? rows.map(toComment).filter((c): c is Comment => c !== null) : null;
}

export async function addComment(
  postId: string,
  visitorId: string,
  input: CommentInput,
): Promise<boolean> {
  if (!isUuid(postId) || !isUuid(visitorId)) return false;
  const response = await request({
    table: "blog_post_comments",
    method: "POST",
    query: new URLSearchParams(),
    body: { post_id: postId, visitor_id: visitorId, author_name: input.authorName, body: input.body },
    headers: { Prefer: "return=minimal" },
  });
  return response?.ok ?? false;
}

/** Admin only. Returns the comment's post id so the caller can expire its cache. */
export async function deleteComment(id: string): Promise<string | null> {
  if (!isUuid(id)) return null;
  const rows = await readJson({
    table: "blog_post_comments",
    method: "DELETE",
    query: new URLSearchParams({ select: "post_id", id: `eq.${id}` }),
    headers: { Prefer: "return=representation" },
  });
  const postId = (rows?.[0] as { post_id?: unknown } | undefined)?.post_id;
  return typeof postId === "string" ? postId : null;
}
