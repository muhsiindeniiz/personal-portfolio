import type { Metadata } from "next";
import Link from "next/link";
import { listPublishedPosts } from "@/lib/blog/store";
import styles from "./blog.module.css";
import NewBadge from "./NewBadge";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writings by Muhsin Deniz on software, building products, and everything in between.",
};

export default async function BlogPage() {
  const posts = (await listPublishedPosts()) ?? [];

  return (
    <div className={styles.container}>
      <div className={styles.nav}>
        <Link href="/" className={styles.back}>
          Back
        </Link>
        <p className={styles.title}>Blog</p>
      </div>

      <div className={styles.content}>
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className={styles.project}
          >
            <p className={styles.name}>
              {post.title}
              <NewBadge slug={post.slug} publishedAt={post.publishedAt} />
            </p>
            <div className={styles.divider} />
            <p className={styles.desc}>{post.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
