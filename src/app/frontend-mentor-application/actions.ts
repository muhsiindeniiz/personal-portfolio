"use server";

import { headers } from "next/headers";
import { validateApplication, type FieldErrors } from "@/lib/mentorship/schema";
import { insertMentorshipApplication } from "@/lib/mentorship/store";
import { clientIpFrom, isRateLimited } from "@/lib/rate-limit";

export type SubmitResult =
  | { status: "success" }
  | { status: "invalid"; errors: FieldErrors }
  | { status: "error"; message: string };

const GENERIC_ERROR =
  "Başvurun şu anda kaydedilemedi. Lütfen birkaç dakika sonra tekrar dene.";

export async function submitMentorshipApplication(
  input: unknown,
): Promise<SubmitResult> {
  // Honeypot: real users never see or fill this field.
  if (
    typeof input === "object" &&
    input !== null &&
    "website" in input &&
    input.website !== ""
  ) {
    return { status: "error", message: GENERIC_ERROR };
  }

  if (isRateLimited(clientIpFrom(await headers()))) {
    return {
      status: "error",
      message:
        "Kısa sürede çok fazla deneme yapıldı. Lütfen bir süre sonra tekrar dene.",
    };
  }

  const result = validateApplication(input);
  if (!result.ok) return { status: "invalid", errors: result.errors };

  const saved = await insertMentorshipApplication(result.data);
  if (saved.ok) return { status: "success" };

  if (saved.reason === "duplicate") {
    return {
      status: "error",
      message:
        "Bu LinkedIn profiliyle daha önce başvuru yapılmış. Başvurun zaten elimde.",
    };
  }

  return { status: "error", message: GENERIC_ERROR };
}
