"use client";

import { useActionState } from "react";
import { COMMENT_BODY_MAX, COMMENT_NAME_MAX } from "@/lib/blog/comment-schema";
import { addCommentAction, type CommentState } from "./actions";
import styles from "./reactions.module.css";

const initialState: CommentState = { status: "idle", message: null, name: "", body: "" };

export default function CommentForm({ slug }: { slug: string }) {
  const [state, formAction, isPending] = useActionState(
    addCommentAction.bind(null, slug),
    initialState,
  );

  return (
    // The key remounts the fields after each submit so they pick up the echoed values.
    <form action={formAction} className={styles.form} key={`${state.status}-${state.body.length}`}>
      <input
        name="name"
        aria-label="Your name"
        placeholder="Your name"
        defaultValue={state.name}
        maxLength={COMMENT_NAME_MAX}
        autoComplete="name"
        required
        className={styles.input}
      />
      <textarea
        name="body"
        aria-label="Your response"
        placeholder="What are your thoughts?"
        defaultValue={state.body}
        maxLength={COMMENT_BODY_MAX}
        rows={3}
        required
        className={styles.input}
      />
      {/* Honeypot: hidden from people and assistive tech, filled in by bots. */}
      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className={styles.honeypot}
      />
      <div className={styles.formFooter}>
        <p role="status" className={state.status === "error" ? styles.error : styles.hint}>
          {state.status === "error" ? state.message : state.status === "ok" ? "Thanks for responding." : ""}
        </p>
        <button type="submit" disabled={isPending} className={styles.submit}>
          {isPending ? "Sending…" : "Respond"}
        </button>
      </div>
    </form>
  );
}
