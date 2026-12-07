import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PostContent from "@/components/PostContent";
import { requireAdmin } from "@/lib/admin/auth";
import { getLikeCount, listComments } from "@/lib/blog/reactions";
import { getPost } from "@/lib/blog/store";
import AdminHeader from "../../AdminHeader";
import { formatDate } from "../../format";
import DeleteCommentButton from "../DeleteCommentButton";
import DeletePostButton from "../DeletePostButton";
import StatusBadge from "../StatusBadge";

export const metadata: Metadata = { title: "Yazı" };

const buttonClass =
  "rounded-md border px-3 py-1.5 text-xs text-muted-foreground transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default async function AdminPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  const { id } = await params;
  // The post and its reactions are loaded in parallel; both validate the id.
  const [post, likes, comments] = await Promise.all([
    getPost(id),
    getLikeCount(id),
    listComments(id, false),
  ]);
  if (post === null) notFound();

  return (
    <>
      <AdminHeader email={session.email} current="posts" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pb-24 pt-10 sm:px-8">
        <Link
          href="/admin/posts"
          className="-ml-2 self-start rounded-md px-2 py-1 text-xs text-muted-foreground/70 transition-colors hocus:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">←</span> Tüm yazılar
        </Link>

        {post === "error" ? (
          <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
            Yazı yüklenemedi. Veritabanı bağlantısını kontrol et.
          </p>
        ) : (
          <article className="flex flex-col gap-8">
            <header className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="text-2xl font-bold tracking-tight break-words">{post.title}</h1>
                <StatusBadge status={post.status} />
              </div>
              {post.description && (
                <p className="text-sm text-muted-foreground">{post.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/admin/posts/${post.id}/edit`} className={buttonClass}>
                  Düzenle
                </Link>
                {post.status === "published" && (
                  <a
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass}
                  >
                    Sitede gör <span aria-hidden="true">↗</span>
                  </a>
                )}
                <DeletePostButton id={post.id} title={post.title} />
              </div>
            </header>

            <dl className="divide-y border-y text-sm">
              {[
                { term: "Adres", detail: <span className="font-mono text-xs">/blog/{post.slug}</span> },
                { term: "Yayın tarihi", detail: post.publishedAt ? formatDate(post.publishedAt) : "—" },
                { term: "Oluşturulma", detail: formatDate(post.createdAt) },
                { term: "Son güncelleme", detail: formatDate(post.updatedAt) },
                { term: "Beğeni", detail: likes ?? "—" },
              ].map((fact) => (
                <div
                  key={fact.term}
                  className="flex flex-col gap-0.5 py-3 xs:flex-row xs:items-baseline xs:justify-between xs:gap-6"
                >
                  <dt className="text-muted-foreground/70">{fact.term}</dt>
                  <dd className="break-all xs:text-right">{fact.detail}</dd>
                </div>
              ))}
            </dl>

            <section aria-label="İçerik önizlemesi" className="max-w-[425px]">
              <PostContent content={post.content} />
            </section>

            <section aria-labelledby="comments-title" className="flex flex-col gap-4">
              <h2 id="comments-title" className="text-lg font-semibold tracking-tight">
                Yorumlar{comments ? ` (${comments.length})` : ""}
              </h2>
              {comments === null ? (
                <p role="alert" className="rounded-md border border-destructive/50 px-4 py-3 text-sm">
                  Yorumlar yüklenemedi. Veritabanı bağlantısını kontrol et.
                </p>
              ) : comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">Henüz yorum yok.</p>
              ) : (
                <ul className="divide-y border-y">
                  {comments.map((comment) => (
                    <li key={comment.id} className="flex flex-col gap-2 py-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <span className="min-w-0 break-words text-sm font-medium">{comment.authorName}</span>
                        <time dateTime={comment.createdAt} className="text-xs text-muted-foreground/70">
                          {formatDate(comment.createdAt)}
                        </time>
                      </div>
                      <p className="whitespace-pre-line break-words text-sm text-muted-foreground">
                        {comment.body}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <DeleteCommentButton commentId={comment.id} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </article>
        )}
      </main>
    </>
  );
}
