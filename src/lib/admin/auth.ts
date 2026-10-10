// Server-only. Every admin page and server action must call requireAdmin()
// before touching data; this is the authorization boundary.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminConfig } from "./config";
import { SESSION_TTL_SECONDS, createSessionToken, verifySessionToken } from "./session";

const isProduction = process.env.NODE_ENV === "production";

// `__Host-` forces Secure, Path=/ and no Domain, so the cookie can't be set or
// shadowed by a subdomain. Browsers only accept it over HTTPS, hence dev name.
export const SESSION_COOKIE = isProduction ? "__Host-admin_session" : "admin_session";

export async function getAdminSession(): Promise<{ email: string } | null> {
  // Read cookies first: it marks the route dynamic even when config is
  // missing at build time, so no auth decision is ever prerendered.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const config = getAdminConfig();
  if (!token || !config) return null;

  const email = verifySessionToken(token, config);
  return email ? { email } : null;
}

export async function requireAdmin(): Promise<{ email: string }> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function startAdminSession(): Promise<void> {
  const config = getAdminConfig();
  if (!config) throw new Error("Admin panel is not configured");

  (await cookies()).set(SESSION_COOKIE, createSessionToken(config), {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/", secure: isProduction });
}
