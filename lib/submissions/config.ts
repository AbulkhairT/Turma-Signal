import { getSupabaseEnv } from "@/lib/supabase/env";

/** Submissions are only accepted when there is somewhere secure to store them. */
export function isSubmissionStorageConfigured(): boolean {
  const env = getSupabaseEnv();
  return Boolean(env.url && env.serviceRoleKey);
}

/**
 * No-database mode for the suggestion form: each submission (with any marketing consent) is emailed to an inbox.
 * Needs RESEND_API_KEY, SUBMISSION_FROM_EMAIL and SUGGESTIONS_INBOX (e.g. the Compass inbox).
 */
export function isSuggestionEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.SUBMISSION_FROM_EMAIL && process.env.SUGGESTIONS_INBOX);
}

/** The suggestion form works when it can store submissions or email them. */
export function isSuggestionDeliveryConfigured(): boolean {
  return isSubmissionStorageConfigured() || isSuggestionEmailConfigured();
}

export function getTurnstileSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null;
}
