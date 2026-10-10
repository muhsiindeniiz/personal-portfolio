import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PostContent from "@/components/PostContent";
import { plantedLabel } from "@/lib/blog/schema";
import { getPublishedPost } from "@/lib/blog/store";
import styles from "../post.module.css";

type Props = { params: Promise<{ slug: string }> };

// Posts are rendered on first request and then cached; admin edits expire the
// cache through the blog cache tag.
export async function generateStaticParams() {
  return [];
}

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
          </article>
        </div>
      </div>
    </div>
  );
}
