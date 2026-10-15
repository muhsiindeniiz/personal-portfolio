"use client";

import { useState, useTransition } from "react";
import { deleteCommentAction } from "./actions";

export default function DeleteCommentButton({ commentId }: { commentId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm("Bu yorum kalıcı olarak silinsin mi? Bu işlem geri alınamaz.")) return;
    setError(null);
    startTransition(async () => {
      // On success the action revalidates this page and the comment disappears.
      const result = await deleteCommentAction(commentId);
      if (result) setError(result.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="rounded-md border border-destructive/40 px-2.5 py-1 text-xs text-destructive transition-colors hocus:border-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {isPending ? "Siliniyor…" : "Yorumu sil"}
      </button>
      {error && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
