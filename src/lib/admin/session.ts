// Admin session cookies. Shared by server actions (next/headers) and proxy.ts
// (NextRequest/NextResponse), which expose the same `cookies.set` shape.
// Keep this file free of Node-only APIs.
import type { AuthTokens } from "./supabase-auth";

const isProduction = process.env.NODE_ENV === "production";

// `__Host-` forces Secure, Path=/ and no Domain, so the cookie can't be set or
// shadowed by a subdomain. Browsers only accept it over HTTPS, hence dev names.
export const ACCESS_COOKIE = isProduction ? "__Host-admin_access" : "admin_access";
export const REFRESH_COOKIE = isProduction ? "__Host-admin_refresh" : "admin_refresh";

/**
 * Sessions last until the admin logs out. The refresh cookie is renewed every
 * time the access token is refreshed; 400 days is the longest lifetime
 * browsers accept, so it only lapses after that long without a visit.
 */
const REFRESH_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
/** Refresh the access token when it has less than this left. */
export const REFRESH_MARGIN_SECONDS = 60;

// Lax, not strict: with strict, opening /admin from a link in another site or
// app sends no cookies and looks like being logged out. Server actions still
// reject cross-origin POSTs.
const baseOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax" as const,
  path: "/",
};

type CookieWriter = {
  set(name: string, value: string, options: typeof baseOptions & { maxAge: number }): unknown;
};

const now = () => Math.floor(Date.now() / 1000);

/** The refresh token, also accepting the older `<loginAt>.<token>` cookie format. */
export function parseRefreshCookie(value: string | undefined): string | null {
  if (!value || value.length > 2048) return null;
  return value.replace(/^\d{9,11}\./, "") || null;
}

export function writeSessionCookies(jar: CookieWriter, tokens: AuthTokens): void {
  jar.set(ACCESS_COOKIE, tokens.accessToken, { ...baseOptions, maxAge: tokens.expiresIn });
  jar.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseOptions,
    maxAge: REFRESH_COOKIE_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookies(jar: CookieWriter): void {
  jar.set(ACCESS_COOKIE, "", { ...baseOptions, maxAge: 0 });
  jar.set(REFRESH_COOKIE, "", { ...baseOptions, maxAge: 0 });
}

/**
 * Seconds until the access token expires, read from its `exp` claim without
 * verifying it. Only used to decide when to refresh; authorization verifies
 * the token (see verifyAccessToken).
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
