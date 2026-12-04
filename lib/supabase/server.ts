import { getSupabaseEnv } from "./env";

/**
 * Service-role client for server-side API routes only.
 * Never import this from a client component: the key bypasses row-level security.
 */
export async function getSupabaseServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const env = getSupabaseEnv();

  if (!env.url || !env.serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL");
  }

  return createClient(env.url, env.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}
