"use server";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { startAdminSession } from "@/lib/admin/auth";
import { getAdminConfig } from "@/lib/admin/config";
import { verifyPassword } from "@/lib/admin/password";
import { clientIpFrom, createRateLimiter } from "@/lib/rate-limit";

export type LoginState = { error: string | null; email: string };

const INVALID_CREDENTIALS = "E-posta veya şifre hatalı.";
const MAX_PASSWORD_LENGTH = 256;

// Per-IP limit stops casual brute force; the global ceiling caps distributed
// attempts across many IPs on a single instance.
const isIpLimited = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });
const isGloballyLimited = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 100 });

const compareKey = randomBytes(32);

/** Length-independent constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHmac("sha256", compareKey).update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = formData.get("email");
  const rawPassword = formData.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase().slice(0, 254) : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";

  const ip = clientIpFrom(await headers());
  if (isIpLimited(ip) || isGloballyLimited("global")) {
    console.warn("[admin] login rate limited", { ip });
    return { error: "Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar dene.", email };
  }

  if (!email || !password || password.length > MAX_PASSWORD_LENGTH) {
    return { error: INVALID_CREDENTIALS, email };
  }

  const config = getAdminConfig();
  if (!config) {
    return { error: "Panel şu anda kullanılamıyor.", email };
  }

  // Always run the (slow) password check so timing doesn't reveal whether the
  // email was right.
  const passwordOk = await verifyPassword(password, config.parsedHash);
  const emailOk = safeEqual(email, config.email);

  if (!passwordOk || !emailOk) {
    // The submitted email/password are never logged.
    console.warn("[admin] failed login attempt", { ip });
    return { error: INVALID_CREDENTIALS, email };
  }

  await startAdminSession();
  redirect("/admin");
}
