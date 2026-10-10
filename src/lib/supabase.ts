// Server-only: reads secrets from the environment. Never import this from a
// client component.

export type SupabaseConfig = { endpoint: string; headers: Record<string, string> };

/** PostgREST endpoint and auth headers for `table`, or null if not configured. */
export function getSupabaseConfig(table: string): SupabaseConfig | null {
  const baseUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!baseUrl || !secretKey) {
    console.error(`[supabase] storage is not configured (${table})`);
    return null;
  }

  const headers: Record<string, string> = { apikey: secretKey };
  // Legacy service_role keys are JWTs and go in the Authorization header too;
  // the newer `sb_secret_...` keys are sent via `apikey` only.
  if (!secretKey.startsWith("sb_")) {
    headers.Authorization = `Bearer ${secretKey}`;
  }

  return {
    endpoint: `${baseUrl.replace(/\/+$/, "")}/rest/v1/${table}`,
    headers,
  };
}
