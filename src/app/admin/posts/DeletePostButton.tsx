"use client";

import { useState, useTransition } from "react";
import { deletePostAction } from "./actions";

export default function DeletePostButton({ id, title }: { id: string; title: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm(`“${title}” kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
    setError(null);
    startTransition(async () => {
      // On success the action redirects to the post list.
      const result = await deletePostAction(id);
      if (result) setError(result.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="rounded-md border border-destructive/40 px-3 py-1.5 text-xs text-destructive transition-colors hocus:border-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {isPending ? "Siliniyor…" : "Sil"}
      </button>
      {error && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
