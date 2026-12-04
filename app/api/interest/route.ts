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
import { flattenErrors, interestSchema } from "@/lib/submissions/schemas";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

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

  const parsed = interestSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: "validation", fieldErrors: flattenErrors(parsed.error) }, 400);
  }
  const input = parsed.data;

  // Quietly accept and drop obvious bot traffic so bots learn nothing.
  if (looksAutomated(input)) return json({ ok: true }, 201);

  const ip = clientIp(request);
  if (!(await verifyTurnstile(input.turnstileToken, ip))) {
    return json({ error: "challenge_failed", message: "Please complete the verification and try again." }, 400);
  }

  const business = getPublishedBusiness(input.businessSlug);
  if (!business) return json({ error: "unknown_business" }, 404);

  const ipHash = hashIp(ip);
  if (await isRateLimited("interest_submissions", ipHash)) {
    return json({ error: "rate_limited", message: "Too many submissions. Please try again later." }, 429);
  }

  const supabase = await getSupabaseServiceClient();
  const { data, error } = await supabase
    .from("interest_submissions")
    .insert({
      business_slug: business.slug,
      business_name: business.name,
      full_name: input.fullName,
      email: input.email,
      location: input.location ?? null,
      profile_url: input.profileUrl ?? null,
      preferred_role: input.preferredRole,
      skills: input.skills,
      message: input.message,
      consent_text_version: input.consentVersion,
      consented_at: new Date().toISOString(),
      ip_hash: ipHash,
      user_agent: userAgent(request)
    })
    .select("id")
    .single();

  if (error) {
    console.error("[interest] insert failed", error.message);
    return json({ error: "storage_failed", message: "We couldn't save your note. Nothing was sent; please try again." }, 500);
  }

  await notifyMaintainers(
    `New interest submission for ${business.name}`,
    `A visitor expressed interest in ${business.name} (${business.slug}).\nSubmission id: ${data.id}\nReview it in the Supabase dashboard (table interest_submissions).`
  );

  return json({ ok: true }, 201);
}
