// Server-only. Verifies Supabase access tokens locally against the project's
// public signing keys (JWKS), so authorizing an admin request doesn't cost a
// round trip to Supabase Auth. Uses Web Crypto only.
import type { AuthUser } from "./supabase-auth";

const JWKS_TTL_MS = 10 * 60 * 1000;
/** After an unknown `kid`, don't refetch the key set more often than this. */
const JWKS_MIN_REFETCH_MS = 30 * 1000;
/** Tolerated clock difference between this server and Supabase. */
const CLOCK_SKEW_SECONDS = 30;

type KeySet = { keys: Map<string, CryptoKey>; fetchedAt: number };
let cachedKeys: KeySet | null = null;
let inflight: Promise<KeySet | null> | null = null;

function authBaseUrl(): string | null {
  const baseUrl = process.env.SUPABASE_URL;
  return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/auth/v1` : null;
}

async function fetchKeys(): Promise<KeySet | null> {
  const base = authBaseUrl();
  if (!base) return null;
  try {
    const response = await fetch(`${base}/.well-known/jwks.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { keys?: unknown };
    const keys = new Map<string, CryptoKey>();
    for (const jwk of Array.isArray(body.keys) ? body.keys : []) {
      const k = jwk as JsonWebKey & { kid?: unknown; alg?: unknown };
      if (typeof k.kid !== "string" || k.alg !== "ES256" || k.kty !== "EC" || k.crv !== "P-256") continue;
      keys.set(
        k.kid,
        await crypto.subtle.importKey("jwk", k, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]),
      );
    }
    return { keys, fetchedAt: Date.now() };
  } catch (error) {
    console.error("[admin] JWKS fetch failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

async function getKey(kid: string): Promise<CryptoKey | null> {
  const age = cachedKeys ? Date.now() - cachedKeys.fetchedAt : Infinity;
  const known = cachedKeys?.keys.get(kid);
  if (known && age < JWKS_TTL_MS) return known;
  // Unknown kid may mean the keys were rotated; refetch, but not in a loop.
  if (!known && age < JWKS_MIN_REFETCH_MS) return null;

  inflight ??= fetchKeys().finally(() => {
    inflight = null;
  });
  const fresh = await inflight;
  if (fresh) cachedKeys = fresh;
  // If the refetch failed, a previously trusted key is still good to use.
  return cachedKeys?.keys.get(kid) ?? null;
}

function decodeSegment(segment: string): Uint8Array<ArrayBuffer> {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeJson(segment: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(decodeSegment(segment)));
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * The token's user, or null if it is invalid, expired or not signed by this
 * project. "unsupported" means it can't be checked locally (e.g. a project
 * still on a shared HS256 secret) and the caller should ask Supabase instead.
 *
 * Supabase only issues these tokens after the password or refresh-token
 * checks in login/actions.ts and proxy.ts, which require a confirmed email.
 */
export async function verifyAccessToken(token: string): Promise<AuthUser | null | "unsupported"> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;

  const header = decodeJson(headerPart);
  if (!header) return null;
  if (header.alg !== "ES256" || typeof header.kid !== "string") return "unsupported";

  const key = await getKey(header.kid);
  if (!key) return cachedKeys ? null : "unsupported";

  let valid = false;
  try {
    valid = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      decodeSegment(signaturePart),
      new TextEncoder().encode(`${headerPart}.${payloadPart}`),
    );
  } catch {
    return null;
  }
  if (!valid) return null;

  const claims = decodeJson(payloadPart);
  if (!claims) return null;

  const now = Math.floor(Date.now() / 1000);
  const aud = claims.aud;
  if (
    typeof claims.exp !== "number" ||
    claims.exp + CLOCK_SKEW_SECONDS <= now ||
    claims.iss !== authBaseUrl() ||
    !(aud === "authenticated" || (Array.isArray(aud) && aud.includes("authenticated"))) ||
    claims.role !== "authenticated" ||
    typeof claims.sub !== "string" ||
    typeof claims.email !== "string"
  ) {
    return null;
  }

  const appMetadata =
    typeof claims.app_metadata === "object" && claims.app_metadata !== null
      ? (claims.app_metadata as Record<string, unknown>)
      : {};
  return {
    id: claims.sub,
    email: claims.email.toLowerCase(),
    emailConfirmed: true,
    role: typeof appMetadata.role === "string" ? appMetadata.role : null,
  };
}
