// Server-only. Every admin page and server action must call requireAdmin()
// before touching data; this is the authorization boundary. proxy.ts only
// keeps tokens fresh, it does not decide who gets in.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ACCESS_COOKIE, clearSessionCookies, writeSessionCookies } from "./session";
import { verifyAccessToken } from "./jwt";
import { getUser, isAdminUser, signOut, type AuthTokens } from "./supabase-auth";

/** Verified once per request, however many components ask. */
export const getAdminSession = cache(async (): Promise<{ email: string } | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token || token.length > 4096) return null;

  // Checked locally against the project's signing keys; only falls back to
  // asking Supabase when the token can't be verified here.
  const verified = await verifyAccessToken(token);
  const user = verified === "unsupported" ? await getUser(token) : verified;
  return isAdminUser(user) ? { email: user.email } : null;
});

export async function requireAdmin(): Promise<{ email: string }> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function startAdminSession(tokens: AuthTokens): Promise<void> {
  writeSessionCookies(await cookies(), tokens);
}

export async function endAdminSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ACCESS_COOKIE)?.value;
  if (token) await signOut(token);
  clearSessionCookies(jar);
}
