import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PostContent from "@/components/PostContent";
import { plantedLabel } from "@/lib/blog/schema";
import { getLikeCount, hasLiked, listComments } from "@/lib/blog/reactions";
import { getPublishedPost } from "@/lib/blog/store";
import { getVisitorId } from "@/lib/blog/visitor";
import styles from "../post.module.css";
import CommentForm from "./CommentForm";
import LikeButton from "./LikeButton";
import MarkAsRead from "./MarkAsRead";
import reactions from "./reactions.module.css";

type Props = { params: Promise<{ slug: string }> };

// Rendered per request because the like button depends on the reader's
// cookie. The post, like count and comments still come from the data cache;
// admin edits and new reactions expire it through their cache tags.

const commentDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "Europe/Istanbul",
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPublishedPost((await params).slug);
  if (!post || post === "error") return {};
  return {
    title: post.title,
    description: post.description || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPublishedPost((await params).slug);
  if (post === null) notFound();
  // Throwing keeps the last good cached version instead of caching an error.
  if (post === "error") throw new Error("Blog post could not be loaded");

  const visitorId = await getVisitorId();
  const [likes, comments, liked] = await Promise.all([
    getLikeCount(post.id),
    listComments(post.id),
    visitorId ? hasLiked(post.id, visitorId) : false,
  ]);

  return (
    <div className={styles.wrapper}>
      <MarkAsRead slug={post.slug} />
      <div className={styles.nav}>
        <Link href="/blog" className={styles.back}>
          Back
        </Link>
      </div>

      <div className={styles.container}>
        <div className={styles.content}>
          <article className={styles.text}>
            <div className={styles.header}>
              <h1>{post.title}</h1>
            </div>

            <PostContent content={post.content} />

            {post.publishedAt && (
              <div className={styles.footer}>
                <p className={styles.date}>Planted {plantedLabel(post.publishedAt)}</p>
              </div>
            )}

            <div className={reactions.bar}>
              <LikeButton slug={post.slug} liked={liked} count={likes ?? 0} />
              <a href="#responses" className={reactions.action} aria-label="Responses">
                <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" className={reactions.bubble}>
                  <path d="M4 5.5h16v10H9.5L5 19.5v-4H4z" />
                </svg>
                <span>{comments?.length ?? 0}</span>
              </a>
            </div>

            <section id="responses" aria-labelledby="responses-title" className={reactions.responses}>
              <h2 id="responses-title" className={reactions.title}>
                Responses{comments && comments.length > 0 ? ` (${comments.length})` : ""}
              </h2>

              <CommentForm slug={post.slug} />

              {comments === null ? (
                <p className={reactions.hint}>Responses couldn&apos;t be loaded right now.</p>
              ) : (
                <ol className={reactions.list}>
                  {comments.map((comment) => (
                    <li key={comment.id} className={reactions.comment}>
                      <p className={reactions.meta}>
                        <span className={reactions.author}>{comment.authorName}</span>
                        <time dateTime={comment.createdAt}>
                          {commentDate.format(new Date(comment.createdAt))}
                        </time>
                      </p>
                      <p className={reactions.body}>{comment.body}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
