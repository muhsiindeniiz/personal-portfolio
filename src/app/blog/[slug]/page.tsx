import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PostContent from "@/components/PostContent";
import { plantedLabel } from "@/lib/blog/schema";
import { getPublishedPost } from "@/lib/blog/store";
import styles from "../post.module.css";
import MarkAsRead from "./MarkAsRead";
import PostReactions, { ReactionsFallback } from "./PostReactions";

type Props = { params: Promise<{ slug: string }> };

// Rendered per request because the like button depends on the reader's
// cookie. The post comes from the data cache and shows right away; likes and
// responses stream in after it (see PostReactions).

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

            <Suspense fallback={<ReactionsFallback />}>
              <PostReactions postId={post.id} slug={post.slug} />
            </Suspense>
          </article>
        </div>
      </div>
    </div>
  );
}
