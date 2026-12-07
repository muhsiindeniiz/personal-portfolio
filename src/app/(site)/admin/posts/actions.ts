"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteComment, reactionsTag } from "@/lib/blog/reactions";
import { validatePost, type PostFieldErrors } from "@/lib/blog/schema";
import {
  BLOG_CACHE_TAG,
  createPost,
  deletePost as removePost,
  getPost,
  updatePost,
  type WriteResult,
} from "@/lib/blog/store";

export type SaveResult =
  | { status: "invalid"; errors: PostFieldErrors }
  | { status: "error"; message: string };

const GENERIC_ERROR = "Yazı kaydedilemedi. Veritabanı bağlantısını kontrol edip tekrar dene.";

/** Expires every cached public blog page that might show the changed posts. */
function refreshBlog(...slugs: string[]): void {
  updateTag(BLOG_CACHE_TAG);
  revalidatePath("/blog");
  for (const slug of slugs) revalidatePath(`/blog/${slug}`);
}

function failure(result: Extract<WriteResult, { ok: false }>): SaveResult {
  if (result.reason === "duplicate_slug") {
    return { status: "invalid", errors: { slug: "Bu adres başka bir yazıda kullanılıyor." } };
  }
  if (result.reason === "not_found") {
    return { status: "error", message: "Yazı bulunamadı. Başka bir sekmede silinmiş olabilir." };
  }
  return { status: "error", message: GENERIC_ERROR };
}

export async function createPostAction(input: unknown): Promise<SaveResult> {
  await requireAdmin();

  const validation = validatePost(input);
  if (!validation.ok) return { status: "invalid", errors: validation.errors };

  const result = await createPost(validation.data);
  if (!result.ok) return failure(result);

  refreshBlog(result.post.slug);
  redirect(`/admin/posts/${result.post.id}`);
}

export async function updatePostAction(id: string, input: unknown): Promise<SaveResult> {
  await requireAdmin();

  const validation = validatePost(input);
  if (!validation.ok) return { status: "invalid", errors: validation.errors };

  const existing = await getPost(id);
  if (existing === "error") return { status: "error", message: GENERIC_ERROR };
  if (!existing) return failure({ ok: false, reason: "not_found" });

  const result = await updatePost(id, validation.data, existing.publishedAt);
  if (!result.ok) return failure(result);

  refreshBlog(existing.slug, result.post.slug);
  redirect(`/admin/posts/${id}`);
}

export async function deletePostAction(id: string): Promise<{ error: string } | void> {
  await requireAdmin();

  const result = await removePost(id);
  if (!result.ok) {
    return { error: result.reason === "not_found" ? "Yazı zaten silinmiş." : GENERIC_ERROR };
  }

  refreshBlog(result.post.slug);
  redirect("/admin/posts");
}

export async function deleteCommentAction(commentId: string): Promise<{ error: string } | void> {
  await requireAdmin();

  const deletedFrom = await deleteComment(commentId);
  if (!deletedFrom) return { error: "Yorum silinemedi. Zaten silinmiş olabilir." };

  updateTag(reactionsTag(deletedFrom));
  revalidatePath(`/admin/posts/${deletedFrom}`);
}
