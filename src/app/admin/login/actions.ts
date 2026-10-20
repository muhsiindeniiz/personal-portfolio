"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { startAdminSession } from "@/lib/admin/auth";
import { isAdminUser, signInWithPassword, signOut } from "@/lib/admin/supabase-auth";
import { clientIpFrom, createRateLimiter } from "@/lib/rate-limit";

export type LoginState = { error: string | null; email: string };

const INVALID_CREDENTIALS = "E-posta veya şifre hatalı.";
const MAX_PASSWORD_LENGTH = 256;

// Per-IP limit stops casual brute force; the global ceiling caps distributed
// attempts across many IPs on a single instance. Supabase Auth applies its own
// rate limits on top.
const isIpLimited = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });
const isGloballyLimited = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 100 });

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

  const tokens = await signInWithPassword(email, password);

  // A valid Supabase user without the admin role gets the same answer as a
  // wrong password, so the form doesn't reveal which accounts exist.
  if (!tokens || !isAdminUser(tokens.user)) {
    if (tokens) await signOut(tokens.accessToken);
    // The submitted email/password are never logged.
    console.warn("[admin] failed login attempt", { ip });
    return { error: INVALID_CREDENTIALS, email };
  }

  await startAdminSession(tokens);
  redirect("/admin/posts");
}
