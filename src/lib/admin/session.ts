// Admin session cookies. Shared by server actions (next/headers) and proxy.ts
// (NextRequest/NextResponse), which expose the same `cookies.set` shape.
// Keep this file free of Node-only APIs.
import type { AuthTokens } from "./supabase-auth";

const isProduction = process.env.NODE_ENV === "production";

// `__Host-` forces Secure, Path=/ and no Domain, so the cookie can't be set or
// shadowed by a subdomain. Browsers only accept it over HTTPS, hence dev names.
export const ACCESS_COOKIE = isProduction ? "__Host-admin_access" : "admin_access";
export const REFRESH_COOKIE = isProduction ? "__Host-admin_refresh" : "admin_refresh";

/** Hard cap on a session, however often its tokens are refreshed. */
export const SESSION_MAX_SECONDS = 8 * 60 * 60;
/** Refresh the access token when it has less than this left. */
export const REFRESH_MARGIN_SECONDS = 60;

const baseOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict" as const,
  path: "/",
};

type CookieWriter = {
  set(name: string, value: string, options: typeof baseOptions & { maxAge: number }): unknown;
};

const now = () => Math.floor(Date.now() / 1000);

/**
 * The refresh cookie carries the login time next to the token
 * (`<loginAt>.<refreshToken>`), so refreshing never extends the session past
 * SESSION_MAX_SECONDS.
 */
export function parseRefreshCookie(value: string | undefined): { loginAt: number; token: string } | null {
  if (!value || value.length > 2048) return null;
  const dot = value.indexOf(".");
  const loginAt = Number(value.slice(0, dot));
  const token = value.slice(dot + 1);
  if (dot < 1 || !Number.isInteger(loginAt) || !token) return null;
  if (loginAt > now() + 60 || now() - loginAt >= SESSION_MAX_SECONDS) return null;
  return { loginAt, token };
}

export function writeSessionCookies(jar: CookieWriter, tokens: AuthTokens, loginAt = now()): void {
  const remaining = loginAt + SESSION_MAX_SECONDS - now();
  if (remaining <= 0) return;
  jar.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseOptions,
    maxAge: Math.min(tokens.expiresIn, remaining),
  });
  jar.set(REFRESH_COOKIE, `${loginAt}.${tokens.refreshToken}`, { ...baseOptions, maxAge: remaining });
}

export function clearSessionCookies(jar: CookieWriter): void {
  jar.set(ACCESS_COOKIE, "", { ...baseOptions, maxAge: 0 });
  jar.set(REFRESH_COOKIE, "", { ...baseOptions, maxAge: 0 });
}

/**
 * Seconds until the access token expires, read from its `exp` claim without
 * verifying it. Only used to decide when to refresh; authorization always
 * asks Supabase (see getUser).
 */
export function accessTokenTtl(token: string | undefined): number {
  const payload = token?.split(".")[1];
  if (!payload) return 0;
  try {
    const exp = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).exp;
    return typeof exp === "number" ? exp - now() : 0;
  } catch {
    return 0;
  }
}
