// Shared between the comment form and the server action, so both sides
// enforce exactly the same rules. Keep this file free of server-only imports.

export const COMMENT_NAME_MAX = 60;
export const COMMENT_BODY_MAX = 2000;

export type CommentInput = { authorName: string; body: string };

export type CommentValidation =
  | { ok: true; data: CommentInput }
  | { ok: false; error: string };

/** Validates untrusted input. Text is trimmed; blank lines are collapsed. */
export function validateComment(rawName: unknown, rawBody: unknown): CommentValidation {
  const authorName = typeof rawName === "string" ? rawName.replace(/\s+/g, " ").trim() : "";
  const body =
    typeof rawBody === "string" ? rawBody.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : "";

  if (!authorName) return { ok: false, error: "Please add your name." };
  if (authorName.length > COMMENT_NAME_MAX)
    return { ok: false, error: `Name can be at most ${COMMENT_NAME_MAX} characters.` };
  if (!body) return { ok: false, error: "Response can't be empty." };
  if (body.length > COMMENT_BODY_MAX)
    return { ok: false, error: `Response can be at most ${COMMENT_BODY_MAX} characters.` };
  return { ok: true, data: { authorName, body } };
}
