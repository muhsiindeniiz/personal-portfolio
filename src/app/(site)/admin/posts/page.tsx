import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listAllPosts } from "@/lib/blog/store";
import AdminHeader from "../AdminHeader";
import { formatDate } from "../format";
import StatusBadge from "./StatusBadge";

export const metadata: Metadata = { title: "Yazılar" };

export default async function AdminPostsPage() {
  const session = await requireAdmin();
  const posts = await listAllPosts();

  return (
    <>
      <AdminHeader email={session.email} current="posts" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-24 pt-10 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-4">
            <h1 className="text-2xl font-bold tracking-tight">Blog yazıları</h1>
            {posts && <p className="text-sm text-muted-foreground">{posts.length} yazı</p>}
          </div>
          <Link
            href="/admin/posts/new"
            className="shrink-0 rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Yeni yazı
          </Link>
        </div>

        {!posts ? (
          <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
            Yazılar yüklenemedi. Veritabanı bağlantısını kontrol et.
          </p>
        ) : posts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz yazı yok.</p>
        ) : (
          <ul className="divide-y border-y">
            {posts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/admin/posts/${post.id}`}
                  className="group flex flex-col gap-1 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate font-medium group-hover:underline">{post.title}</span>
                      <StatusBadge status={post.status} />
                    </span>
                    <span className="truncate font-mono text-xs text-muted-foreground">
                      /blog/{post.slug}
                    </span>
                  </span>
                  <time
                    dateTime={post.publishedAt ?? post.createdAt}
                    className="shrink-0 text-xs text-muted-foreground/70"
                  >
                    {formatDate(post.publishedAt ?? post.createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
