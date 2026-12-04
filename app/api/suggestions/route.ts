import { getPublishedBusiness } from "@/lib/directory/data";
import { isSubmissionStorageConfigured } from "@/lib/submissions/config";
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
import { notifyMaintainers } from "@/lib/submissions/notify";
import { flattenErrors, suggestionSchema, MARKETING_CONSENT_VERSION } from "@/lib/submissions/schemas";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const KIND_LABELS = { new_business: "New business", correction: "Correction", removal: "Removal request" } as const;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);

  if (!isSubmissionStorageConfigured()) {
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
