// Best-effort, in-memory sliding window limiter. State lives in a single
// server instance, so on serverless/multi-instance hosting it only slows down
// bursts; durable guards (DB constraints, strong credentials) still apply.

const MAX_TRACKED_KEYS = 5_000;

export type RateLimiter = (key: string, now?: number) => boolean;

/** Returns a function that records an attempt and reports if `key` is over the limit. */
export function createRateLimiter({
  windowMs,
  max,
}: {
  windowMs: number;
  max: number;
}): RateLimiter {
  const attempts = new Map<string, number[]>();

  return (key, now = Date.now()) => {
    const recent = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      attempts.set(key, recent);
      return true;
    }

    recent.push(now);
    attempts.set(key, recent);

    if (attempts.size > MAX_TRACKED_KEYS) {
      for (const [k, times] of attempts) {
        if (times.every((t) => now - t >= windowMs)) attempts.delete(k);
      }
    }

    return false;
  };
}

/** Mentorship application submissions: 5 per IP per hour. */
export const isRateLimited = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
});

/** Client IP as reported by the hosting proxy (Vercel overwrites this header). */
export function clientIpFrom(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}
