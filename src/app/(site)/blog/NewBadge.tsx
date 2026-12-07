"use client";

import { useIsNewPost } from "./read-posts";
import styles from "./blog.module.css";

export default function NewBadge({ slug, publishedAt }: { slug: string; publishedAt: string | null }) {
  if (!useIsNewPost(slug, publishedAt)) return null;
  return <span className={styles.badge}>New</span>;
}
