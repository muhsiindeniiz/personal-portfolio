"use client";

import { useOptimistic, useTransition } from "react";
import { setLikeAction } from "./actions";
import styles from "./reactions.module.css";

type Like = { liked: boolean; count: number };

export default function LikeButton({ slug, liked, count }: { slug: string } & Like) {
  // The action re-renders the page with the stored values, which replace these.
  const [optimistic, setOptimistic] = useOptimistic<Like>({ liked, count });
  const [, startTransition] = useTransition();

  function handleClick() {
    const next = !optimistic.liked;
    startTransition(async () => {
      setOptimistic({ liked: next, count: Math.max(0, optimistic.count + (next ? 1 : -1)) });
      await setLikeAction(slug, next);
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={optimistic.liked}
      aria-label={optimistic.liked ? "Unlike" : "Like"}
      className={styles.action}
      data-active={optimistic.liked || undefined}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" className={styles.heart}>
        <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.5 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.5 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2Z" />
      </svg>
      <span>{optimistic.count}</span>
    </button>
  );
}
