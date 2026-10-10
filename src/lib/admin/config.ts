// Server-only. Admin credentials and session secret come from the environment.
import { parsePasswordHash } from "./password";

export type AdminConfig = {
  email: string;
  passwordHash: string;
  parsedHash: NonNullable<ReturnType<typeof parsePasswordHash>>;
  sessionSecret: string;
};

const MIN_SECRET_LENGTH = 32;

/** Returns null (and logs why) when the panel is not safely configured. */
export function getAdminConfig(): AdminConfig | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;

  if (!email || !passwordHash || !sessionSecret) {
    console.error("[admin] ADMIN_EMAIL, ADMIN_PASSWORD_HASH or ADMIN_SESSION_SECRET is missing");
    return null;
  }
  if (sessionSecret.length < MIN_SECRET_LENGTH) {
    console.error(`[admin] ADMIN_SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
    return null;
  }

  const parsedHash = parsePasswordHash(passwordHash);
  if (!parsedHash) {
    console.error("[admin] ADMIN_PASSWORD_HASH is not a valid scrypt hash");
    return null;
  }

  return { email, passwordHash, parsedHash, sessionSecret };
}
