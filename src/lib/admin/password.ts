// Server-only. Password hashes use scrypt with the format
//   scrypt:<N>:<r>:<p>:<salt base64url>:<hash base64url>
// (no `$` characters, so Next's dotenv expansion leaves it untouched).
// Generate one with `npm run admin:hash-password`.
import { scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const KEY_LENGTH = 64;

function scryptAsync(
  password: string,
  salt: Buffer,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

type ParsedHash = { N: number; r: number; p: number; salt: Buffer; hash: Buffer };

export function parsePasswordHash(stored: string): ParsedHash | null {
  const parts = stored.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;

  const [N, r, p] = parts.slice(1, 4).map(Number);
  const salt = Buffer.from(parts[4], "base64url");
  const hash = Buffer.from(parts[5], "base64url");

  const isPowerOfTwo = Number.isInteger(N) && N > 1 && (N & (N - 1)) === 0;
  if (!isPowerOfTwo || N < 2 ** 14 || N > 2 ** 20) return null;
  if (!Number.isInteger(r) || r < 8 || r > 32) return null;
  if (!Number.isInteger(p) || p < 1 || p > 4) return null;
  if (salt.length < 16 || hash.length !== KEY_LENGTH) return null;

  return { N, r, p, salt, hash };
}

/** Constant-time check of `password` against a stored scrypt hash. */
export async function verifyPassword(
  password: string,
  stored: ParsedHash,
): Promise<boolean> {
  const { N, r, p, salt, hash } = stored;
  const candidate = await scryptAsync(password, salt, {
    N,
    r,
    p,
    maxmem: 256 * N * r,
  });
  return timingSafeEqual(candidate, hash);
}
