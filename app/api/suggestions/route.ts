import { getPublishedBusiness } from "@/lib/directory/data";
import { isSubmissionStorageConfigured, isSuggestionEmailConfigured } from "@/lib/submissions/config";
import {
  clientIp,
  hashIp,
  isRateLimited,
  isSameOrigin,
  json,
  looksAutomated,
  userAgent,
  verifyTurnstile
} from "@/lib/submissions/guard";
import { emailSubmission, notifyMaintainers } from "@/lib/submissions/notify";
import { flattenErrors, suggestionSchema, MARKETING_CONSENT_VERSION } from "@/lib/submissions/schemas";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const KIND_LABELS = { new_business: "New business", correction: "Correction", removal: "Removal request" } as const;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);

  const useDatabase = isSubmissionStorageConfigured();
  if (!useDatabase && !isSuggestionEmailConfigured()) {
    return json(
      { error: "not_configured", message: "This form is not connected to storage yet. Nothing was sent." },
      503
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const parsed = suggestionSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: "validation", fieldErrors: flattenErrors(parsed.error) }, 400);
  }
  const input = parsed.data;

  if (looksAutomated(input)) return json({ ok: true }, 201);

  const ip = clientIp(request);
  if (!(await verifyTurnstile(input.turnstileToken, ip))) {
    return json({ error: "challenge_failed", message: "Please complete the verification and try again." }, 400);
  }

  if (input.businessSlug && !getPublishedBusiness(input.businessSlug)) {
    return json({ error: "validation", fieldErrors: { businessSlug: "Unknown listing" } }, 400);
  }

  const ipHash = hashIp(ip);

  if (!useDatabase) {
    if (emailRateLimited(ipHash)) {
      return json({ error: "rate_limited", message: "Too many submissions. Please try again later." }, 429);
    }
    const sent = await emailSubmission(
      `${KIND_LABELS[input.kind]}: ${input.businessName}${input.marketingConsent ? " [consents to Compass contact]" : ""}`,
      submissionText(input, ipHash),
      input.email
    );
    if (!sent) return json({ error: "delivery_failed", message: "We couldn't send your suggestion. Please try again." }, 500);
    return json({ ok: true }, 201);
  }

  if (await isRateLimited("directory_suggestions", ipHash)) {
    return json({ error: "rate_limited", message: "Too many submissions. Please try again later." }, 429);
  }

  const supabase = await getSupabaseServiceClient();
  const { data, error } = await supabase
    .from("directory_suggestions")
    .insert({
      kind: input.kind,
      business_slug: input.businessSlug ?? null,
      business_name: input.businessName,
      website: input.website ?? null,
      city: input.city ?? null,
      state: input.state ?? null,
      details: input.details,
      source_urls: input.sourceUrls,
      submitter_relationship: input.relationship ?? null,
      submitter_email: input.email ?? null,
      submitter_phone: input.marketingConsent ? input.phone ?? null : null,
      marketing_consent: input.marketingConsent,
      marketing_consent_text_version: input.marketingConsent ? MARKETING_CONSENT_VERSION : null,
      marketing_consented_at: input.marketingConsent ? new Date().toISOString() : null,
      ip_hash: ipHash,
      user_agent: userAgent(request)
    })
    .select("id")
    .single();

  if (error) {
    console.error("[suggestions] insert failed", error.message);
    return json({ error: "storage_failed", message: "We couldn't save your suggestion. Please try again." }, 500);
  }

  await notifyMaintainers(
    `${KIND_LABELS[input.kind]}: ${input.businessName}`,
    `A new ${KIND_LABELS[input.kind].toLowerCase()} was submitted.\nSubmission id: ${data.id}\nReview it in the Supabase dashboard (table directory_suggestions).`
  );

  return json({ ok: true }, 201);
}

type Suggestion = ReturnType<typeof suggestionSchema.parse>;

/** Plain-text record of a submission for email delivery, including the consent wording version and time. */
function submissionText(input: Suggestion, ipHash: string | null): string {
  const now = new Date().toISOString();
  const lines = [
    `Type: ${KIND_LABELS[input.kind]}`,
    `Business: ${input.businessName}${input.businessSlug ? ` (listing: ${input.businessSlug})` : ""}`,
    `Website: ${input.website ?? "-"}`,
    `City/state: ${[input.city, input.state].filter(Boolean).join(", ") || "-"}`,
    `Submitter's connection: ${input.relationship ?? "not given"}`,
    `Submitter email: ${input.email ?? "not given"}`,
    "",
    "Details:",
    input.details,
    "",
    "Sources:",
    ...(input.sourceUrls.length ? input.sourceUrls : ["-"]),
    "",
    `Review consent: given (wording version ${input.consentVersion}) at ${now}`,
    input.marketingConsent
      ? `MARKETING CONSENT: YES - agreed that Compass Accounting and Tax may contact them by email${input.phone ? " or phone" : ""} (wording version ${MARKETING_CONSENT_VERSION}) at ${now}. Phone: ${input.phone ?? "not given"}`
      : "Marketing consent: NO - do not contact for Compass services.",
    `IP hash: ${ipHash ?? "-"}`
  ];
  return lines.join("\n");
}

/** Small in-memory limit for email mode (resets when the server restarts). */
const recent = new Map<string, number[]>();
function emailRateLimited(ipHash: string | null): boolean {
  if (!ipHash) return false;
  const now = Date.now();
  const hits = (recent.get(ipHash) ?? []).filter((time) => now - time < 60 * 60 * 1000);
  hits.push(now);
  recent.set(ipHash, hits);
  return hits.length > 5;
}
