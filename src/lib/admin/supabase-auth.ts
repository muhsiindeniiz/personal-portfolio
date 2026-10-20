// Server-only. Thin client for Supabase Auth's REST API (GoTrue). Admin users
// are regular Supabase Auth users whose `app_metadata.role` is "admin";
// app_metadata can only be changed with the service-role/secret key, so a user
// who signs up on their own can never grant themselves access.
// Imported by proxy.ts as well, so keep it free of Node-only APIs.

export type AuthUser = {
  id: string;
  email: string;
  emailConfirmed: boolean;
  role: string | null;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
};

function authEndpoint(path: string): { url: string; apikey: string } | null {
  const baseUrl = process.env.SUPABASE_URL;
  const apikey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !apikey) {
    console.error("[admin] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing");
    return null;
  }
  return { url: `${baseUrl.replace(/\/+$/, "")}/auth/v1/${path}`, apikey };
}

function toUser(value: unknown): AuthUser | null {
  if (typeof value !== "object" || value === null) return null;
  const u = value as Record<string, unknown>;
  if (typeof u.id !== "string" || typeof u.email !== "string") return null;
  const appMetadata = (typeof u.app_metadata === "object" && u.app_metadata) || {};
  const role = (appMetadata as Record<string, unknown>).role;
  return {
    id: u.id,
    email: u.email.toLowerCase(),
    emailConfirmed: typeof u.email_confirmed_at === "string",
    role: typeof role === "string" ? role : null,
  };
}

export function isAdminUser(user: AuthUser | null): user is AuthUser {
  return user !== null && user.emailConfirmed && user.role === "admin";
}

type CallResult =
  | { ok: true; body: unknown }
  /** `rejected`: Supabase answered and said no. Otherwise it couldn't be reached. */
  | { ok: false; rejected: boolean };

async function call(
  path: string,
  init: { method: "GET" | "POST"; body?: unknown; accessToken?: string },
): Promise<CallResult> {
  const endpoint = authEndpoint(path);
  if (!endpoint) return { ok: false, rejected: false };

  let response: Response;
  try {
    response = await fetch(endpoint.url, {
      method: init.method,
      headers: {
        apikey: endpoint.apikey,
        ...(init.accessToken && { Authorization: `Bearer ${init.accessToken}` }),
        ...(init.body !== undefined && { "Content-Type": "application/json" }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("[admin] auth request failed:", error instanceof Error ? error.name : "unknown");
    return { ok: false, rejected: false };
  }

  // Bodies of failed auth calls can echo the submitted email; not logged.
  if (!response.ok) {
    if (response.status >= 500) console.error("[admin] auth rejected with status", response.status);
    return { ok: false, rejected: response.status >= 400 && response.status < 500 };
  }
  const body = response.status === 204 ? {} : await response.json().catch(() => null);
  return { ok: true, body };
}

function toTokens(value: unknown): AuthTokens | null {
  if (typeof value !== "object" || value === null) return null;
  const t = value as Record<string, unknown>;
  const user = toUser(t.user);
  if (
    typeof t.access_token !== "string" ||
    typeof t.refresh_token !== "string" ||
    typeof t.expires_in !== "number" ||
    !user
  ) {
    return null;
  }
  return {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresIn: t.expires_in,
    user,
  };
}

export async function signInWithPassword(email: string, password: string): Promise<AuthTokens | null> {
  const result = await call("token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  return result.ok ? toTokens(result.body) : null;
}

/**
 * "rejected" means the refresh token is no longer valid (revoked, signed out
 * elsewhere); null means Supabase couldn't be reached and the session should
 * be kept for the next attempt.
 */
export async function refreshSession(refreshToken: string): Promise<AuthTokens | "rejected" | null> {
  const result = await call("token?grant_type=refresh_token", {
    method: "POST",
    body: { refresh_token: refreshToken },
  });
  if (!result.ok) return result.rejected ? "rejected" : null;
  return toTokens(result.body) ?? "rejected";
}

/** Asks Supabase who the access token belongs to. See verifyAccessToken for the fast path. */
export async function getUser(accessToken: string): Promise<AuthUser | null> {
  const result = await call("user", { method: "GET", accessToken });
  return result.ok ? toUser(result.body) : null;
}

/** Revokes the session's refresh tokens on the Supabase side. */
export async function signOut(accessToken: string): Promise<void> {
  await call("logout?scope=local", { method: "POST", accessToken });
}
