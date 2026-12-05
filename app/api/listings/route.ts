import { clientIp, hashIp, isSameOrigin, json, looksAutomated, verifyTurnstile } from "@/lib/submissions/guard";
import { listingEmailText, listingSchema } from "@/lib/submissions/listing";
import { emailSubmission } from "@/lib/submissions/notify";
import { flattenErrors } from "@/lib/submissions/schemas";

export const dynamic = "force-dynamic";

/**
 * Self-listings need no database: each one is emailed (with the consent record and a ready-to-save JSON record)
 * to LISTINGS_INBOX, or SUGGESTIONS_INBOX if that is not set. Needs RESEND_API_KEY and SUBMISSION_FROM_EMAIL.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const parsed = listingSchema.safeParse(body);
  if (!parsed.success) return json({ error: "validation", fieldErrors: flattenErrors(parsed.error) }, 400);
  const input = parsed.data;
  if (looksAutomated(input)) return json({ ok: true }, 201);

  const ip = clientIp(request);
  if (!(await verifyTurnstile(input.turnstileToken, ip))) {
    return json({ error: "challenge_failed", message: "Please complete the verification and try again." }, 400);
  }
  const ipHash = hashIp(ip);
  if (limited(ipHash)) return json({ error: "rate_limited", message: "Too many listings. Please try again later." }, 429);

  const inbox = process.env.LISTINGS_INBOX || process.env.SUGGESTIONS_INBOX;
  if (!process.env.RESEND_API_KEY || !process.env.SUBMISSION_FROM_EMAIL || !inbox) {
    return json(
      {
        error: "not_configured",
        message: process.env.NEXT_PUBLIC_LISTINGS_EMAIL
          ? "Online sending isn't set up yet, so nothing was sent. Use the email option below instead."
          : "Online sending isn't set up yet, so nothing was sent. Please try again later."
      },
      503
    );
  }
  const sent = await emailSubmission(
    `New listing: ${input.companyName} (${input.country})`,
    listingEmailText(input, ipHash),
    input.contactEmail,
    inbox
  );
  if (!sent) return json({ error: "delivery_failed", message: "We couldn't send your listing. Please try again." }, 500);
  return json({ ok: true }, 201);
}

const recent = new Map<string, number[]>();
function limited(ipHash: string | null): boolean {
  if (!ipHash) return false;
  const now = Date.now();
  const hits = (recent.get(ipHash) ?? []).filter((time) => now - time < 60 * 60 * 1000);
  hits.push(now);
  recent.set(ipHash, hits);
  return hits.length > 5;
}
