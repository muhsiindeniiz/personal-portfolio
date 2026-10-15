// Server-only. Readers don't sign in; a random id in an httpOnly cookie is what
// "one like per person" is keyed on. Clearing cookies or switching browsers
// gives a new id, so this limits honest repeat clicks, not determined abuse.
import { cookies } from "next/headers";
import { isPostId as isUuid } from "./store";

const isProduction = process.env.NODE_ENV === "production";

// `__Host-` needs HTTPS, hence the plain name in development.
const VISITOR_COOKIE = isProduction ? "__Host-blog_visitor" : "blog_visitor";
const VISITOR_MAX_AGE_SECONDS = 2 * 365 * 24 * 60 * 60;

/** The current visitor's id, or null if they never liked or commented. */
export async function getVisitorId(): Promise<string | null> {
  const value = (await cookies()).get(VISITOR_COOKIE)?.value;
  return value && isUuid(value) ? value : null;
}

/** Server actions only: returns the visitor's id, issuing one on first use. */
export async function ensureVisitorId(): Promise<string> {
  const existing = await getVisitorId();
  if (existing) return existing;

  const id = crypto.randomUUID();
  (await cookies()).set(VISITOR_COOKIE, id, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: VISITOR_MAX_AGE_SECONDS,
  });
  return id;
}
