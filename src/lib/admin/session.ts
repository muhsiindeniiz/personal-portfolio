// Server-only. Stateless session tokens: base64url(payload).base64url(HMAC).
// The signing key is derived from the session secret *and* the password hash,
// so changing either one invalidates every existing session.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AdminConfig } from "./config";

export const SESSION_TTL_SECONDS = 8 * 60 * 60;

type SessionPayload = { sub: string; iat: number; exp: number };

function signingKey(config: AdminConfig): Buffer {
  return createHmac("sha256", config.sessionSecret)
    .update(`admin-session:v1:${config.passwordHash}`)
    .digest();
}

function sign(data: string, config: AdminConfig): Buffer {
  return createHmac("sha256", signingKey(config)).update(data).digest();
}

export function createSessionToken(
  config: AdminConfig,
  now = Math.floor(Date.now() / 1000),
): string {
  const payload: SessionPayload = {
    sub: config.email,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, config).toString("base64url")}`;
}

function isSessionPayload(value: unknown): value is SessionPayload {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.sub === "string" &&
    typeof v.iat === "number" &&
    typeof v.exp === "number"
  );
}

/** Returns the session email if the token is authentic, unexpired and current. */
export function verifySessionToken(
  token: string,
  config: AdminConfig,
  now = Math.floor(Date.now() / 1000),
): string | null {
  if (token.length > 1024) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, signature] = parts;

  const expected = sign(data, config);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isSessionPayload(payload)) return null;
  if (payload.exp <= now || payload.iat > now + 60) return null;
  if (payload.exp - payload.iat > SESSION_TTL_SECONDS) return null;
  if (payload.sub !== config.email) return null;

  return payload.sub;
}
