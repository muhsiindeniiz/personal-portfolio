import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MARGIN_SECONDS,
  accessTokenTtl,
  clearSessionCookies,
  parseRefreshCookie,
  writeSessionCookies,
} from "@/lib/admin/session";
import { isAdminUser, refreshSession } from "@/lib/admin/supabase-auth";

// Keeps the admin's Supabase access token fresh. Authorization still happens
// in requireAdmin() on every page and server action.
export async function proxy(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (accessTokenTtl(access) > REFRESH_MARGIN_SECONDS) return NextResponse.next();

  const rawRefresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!rawRefresh) return NextResponse.next();

  const refreshToken = parseRefreshCookie(rawRefresh);
  const tokens = refreshToken ? await refreshSession(refreshToken) : "rejected";

  // Supabase unreachable: keep the cookies and try again on the next request.
  if (tokens === null) return NextResponse.next();

  // Only a definite "no" from Supabase (revoked or invalid token, not an admin
  // any more) ends the session.
  if (tokens === "rejected" || !isAdminUser(tokens.user)) {
    request.cookies.delete(ACCESS_COOKIE);
    request.cookies.delete(REFRESH_COOKIE);
    const response = NextResponse.next({ request });
    clearSessionCookies(response.cookies);
    return response;
  }

  // Updated on the request too, so this very render sees the new token.
  writeSessionCookies({ set: (name: string, value: string) => request.cookies.set(name, value) }, tokens);
  const response = NextResponse.next({ request });
  writeSessionCookies(response.cookies, tokens);
  return response;
}

export const config = {
  matcher: "/admin/:path*",
};
