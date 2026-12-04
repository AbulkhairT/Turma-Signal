import { getSupabaseEnv } from "@/lib/supabase/env";

/** Submissions are only accepted when there is somewhere secure to store them. */
export function isSubmissionStorageConfigured(): boolean {
  const env = getSupabaseEnv();
  return Boolean(env.url && env.serviceRoleKey);
}

export function getTurnstileSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null;
}
