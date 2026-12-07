import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getPost } from "@/lib/blog/store";
import AdminHeader from "../../../AdminHeader";
import PostEditor from "../../PostEditor";

export const metadata: Metadata = { title: "Yazıyı düzenle" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  const post = await getPost((await params).id);
  if (post === null) notFound();

  return (
    <>
      <AdminHeader email={session.email} current="posts" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-24 pt-10 sm:px-8">
        <Link
          href={post === "error" ? "/admin/posts" : `/admin/posts/${post.id}`}
          className="-ml-2 self-start rounded-md px-2 py-1 text-xs text-muted-foreground/70 transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">←</span> Vazgeç
        </Link>

        {post === "error" ? (
          <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
            Yazı yüklenemedi. Veritabanı bağlantısını kontrol et.
          </p>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight">Yazıyı düzenle</h1>
            <PostEditor
              mode="edit"
              id={post.id}
              initial={{
                title: post.title,
                slug: post.slug,
                description: post.description,
                status: post.status,
                content: post.content,
              }}
            />
          </>
        )}
      </main>
    </>
  );
}
