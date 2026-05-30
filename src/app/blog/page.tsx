import type { Metadata } from "next";
import Link from "next/link";
import styles from "./blog.module.css";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writings by Muhsin Deniz on software, building products, and everything in between.",
};

const posts = [
  {
    slug: "welcome",
    title: "Welcome",
    description: "A first hello from the other side of the screen",
    date: "May '25",
  },
];

export default function BlogPage() {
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
            key={post.slug}
            href={`/blog/${post.slug}`}
            className={styles.project}
          >
            <p className={styles.name}>{post.title}</p>
            <div className={styles.divider} />
            <p className={styles.desc}>{post.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
