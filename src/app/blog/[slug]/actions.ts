"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { validateComment } from "@/lib/blog/comment-schema";
import { addComment, reactionsTag, setLike } from "@/lib/blog/reactions";
import { getPublishedPost } from "@/lib/blog/store";
import { ensureVisitorId } from "@/lib/blog/visitor";
import { clientIpFrom, createRateLimiter } from "@/lib/rate-limit";

// Anyone can call these, so every input is re-checked and only published
// posts accept reactions.
const isLikeLimited = createRateLimiter({ windowMs: 60 * 1000, max: 30 });
const isCommentLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

async function publishedPostId(slug: unknown): Promise<string | null> {
  if (typeof slug !== "string") return null;
  const post = await getPublishedPost(slug);
  return post && post !== "error" ? post.id : null;
}

/** Sets (not toggles) the like, so double clicks and retries can't flip it back. */
export async function setLikeAction(slug: string, liked: boolean): Promise<void> {
  if (typeof liked !== "boolean") return;
  if (isLikeLimited(clientIpFrom(await headers()))) return;

  const postId = await publishedPostId(slug);
  if (!postId) return;

  const visitorId = await ensureVisitorId();
  if (await setLike(postId, visitorId, liked)) updateTag(reactionsTag(postId));
}

export type CommentState = {
  status: "idle" | "ok" | "error";
  message: string | null;
  /** Echoed back so the form keeps what was typed (React resets it after submit). */
  name: string;
  body: string;
};

export async function addCommentAction(
  slug: string,
  _prev: CommentState,
  formData: FormData,
): Promise<CommentState> {
  const rawName = formData.get("name");
  const rawBody = formData.get("body");
  const name = typeof rawName === "string" ? rawName.slice(0, 200) : "";
  const body = typeof rawBody === "string" ? rawBody.slice(0, 5000) : "";
  const fail = (message: string): CommentState => ({ status: "error", message, name, body });

  // Hidden field only bots fill in. Pretend it worked so they don't adapt.
  if (formData.get("website")) return { status: "ok", message: null, name, body: "" };

  if (isCommentLimited(clientIpFrom(await headers()))) {
    return fail("Too many responses in a short time. Please try again in a few minutes.");
  }

  const validation = validateComment(name, body);
  if (!validation.ok) return fail(validation.error);

  const postId = await publishedPostId(slug);
  if (!postId) return fail("This post is no longer accepting responses.");

  const visitorId = await ensureVisitorId();
  if (!(await addComment(postId, visitorId, validation.data))) {
    return fail("Your response couldn't be saved. Please try again.");
  }

  updateTag(reactionsTag(postId));
  return { status: "ok", message: null, name: validation.data.authorName, body: "" };
}
