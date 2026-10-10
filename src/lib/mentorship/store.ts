// Server-only: reads secrets from the environment. Never import this from a
// client component.
import { getSupabaseConfig as getTableConfig } from "@/lib/supabase";
import type { MentorshipApplication } from "./schema";

const getSupabaseConfig = () => getTableConfig("mentorship_applications");

export type InsertResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "duplicate" | "failed" };

/**
 * Persists an application via Supabase's REST API (PostgREST) using the
 * service-role/secret key. `created_at` is set by the database default.
 */
export async function insertMentorshipApplication(
  application: MentorshipApplication,
): Promise<InsertResult> {
  const config = getSupabaseConfig();
  if (!config) return { ok: false, reason: "not_configured" };

  let response: Response;
  try {
    response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        ...config.headers,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        full_name: application.fullName,
        linkedin_url: application.linkedinUrl,
        frontend_level: application.frontendLevel,
        weekly_hours: application.weeklyHours,
        frontend_goal: application.frontendGoal,
        motivation: application.motivation,
        six_month_goal: application.sixMonthGoal,
        schedule_obstacles: application.scheduleObstacles,
        commitment_accepted: application.commitmentAccepted,
      }),
    });
  } catch (error) {
    // Only the error type is logged; never the applicant's data.
    console.error(
      "[mentorship] insert request failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return { ok: false, reason: "failed" };
  }

  if (response.ok) return { ok: true };

  // Unique violation on linkedin_url. The response body may echo submitted
  // values, so it is intentionally not logged.
  if (response.status === 409) return { ok: false, reason: "duplicate" };

  console.error("[mentorship] insert rejected with status", response.status);
  return { ok: false, reason: "failed" };
}

// ---------------------------------------------------------------------------
// Reads (admin panel only — callers must have passed requireAdmin()).
// ---------------------------------------------------------------------------

export type ApplicationRecord = {
  id: string;
  fullName: string;
  linkedinUrl: string;
  frontendLevel: string;
  weeklyHours: string;
  frontendGoal: string;
  motivation: string;
  sixMonthGoal: string;
  scheduleObstacles: string;
  commitmentAccepted: boolean;
  createdAt: string;
};

const COLUMNS =
  "id,full_name,linkedin_url,frontend_level,weekly_hours,frontend_goal,motivation,six_month_goal,schedule_obstacles,commitment_accepted,created_at";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isApplicationId(value: string): boolean {
  return UUID.test(value);
}

function toRecord(row: unknown): ApplicationRecord | null {
  if (typeof row !== "object" || row === null) return null;
  const r = row as Record<string, unknown>;
  const text = (key: string) => (typeof r[key] === "string" ? (r[key] as string) : null);

  const record = {
    id: text("id"),
    fullName: text("full_name"),
    linkedinUrl: text("linkedin_url"),
    frontendLevel: text("frontend_level"),
    weeklyHours: text("weekly_hours"),
    frontendGoal: text("frontend_goal"),
    motivation: text("motivation"),
    sixMonthGoal: text("six_month_goal"),
    scheduleObstacles: text("schedule_obstacles"),
    createdAt: text("created_at"),
  };
  for (const value of Object.values(record)) if (value === null) return null;

  return {
    ...(record as { [K in keyof typeof record]: string }),
    commitmentAccepted: r.commitment_accepted === true,
  };
}

async function fetchRows(
  query: string,
  extraHeaders: Record<string, string> = {},
): Promise<{ rows: ApplicationRecord[]; response: Response } | null> {
  const config = getSupabaseConfig();
  if (!config) return null;

  let response: Response;
  try {
    response = await fetch(`${config.endpoint}?${query}`, {
      headers: { ...config.headers, Accept: "application/json", ...extraHeaders },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error(
      "[mentorship] read request failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }

  if (!response.ok) {
    console.error("[mentorship] read rejected with status", response.status);
    return null;
  }

  const body: unknown = await response.json();
  if (!Array.isArray(body)) return null;
  const rows = body.map(toRecord).filter((r): r is ApplicationRecord => r !== null);
  return { rows, response };
}

export const PAGE_SIZE = 25;

export async function listMentorshipApplications(
  page: number,
): Promise<{ rows: ApplicationRecord[]; total: number } | null> {
  const offset = (page - 1) * PAGE_SIZE;
  const params = new URLSearchParams({
    select: COLUMNS,
    order: "created_at.desc",
    limit: String(PAGE_SIZE),
    offset: String(offset),
  });

  const result = await fetchRows(params.toString(), { Prefer: "count=exact" });
  if (!result) return null;

  // Content-Range: "0-24/57" or "*/0"
  const total = Number(result.response.headers.get("content-range")?.split("/")[1]);
  return { rows: result.rows, total: Number.isFinite(total) ? total : result.rows.length };
}

export async function getMentorshipApplication(
  id: string,
): Promise<ApplicationRecord | null | "error"> {
  if (!isApplicationId(id)) return null;
  const params = new URLSearchParams({ select: COLUMNS, id: `eq.${id}`, limit: "1" });
  const result = await fetchRows(params.toString());
  if (!result) return "error";
  return result.rows[0] ?? null;
}
