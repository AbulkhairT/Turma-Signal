import { z } from "zod";

/** Bump when the consent wording changes; stored with each submission. */
export const INTEREST_CONSENT_VERSION = "2026-12-04";
export const SUGGESTION_CONSENT_VERSION = "2026-12-04";
/** Version of the separate, optional marketing consent for Compass Accounting and Tax. */
export const MARKETING_CONSENT_VERSION = "2026-12-04";

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalTrimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .transform((value) => (value ? value : undefined));

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || /^https?:\/\/[^\s]+\.[^\s]+/.test(value), "Enter a full link starting with https://");

/** Fields shared by every form for spam checks. They are never stored. */
const antiSpam = {
  /** Honeypot: hidden from people, often filled in by bots. */
  website_url: z.string().max(300).optional(),
  /** Milliseconds since epoch when the form was rendered. */
  startedAt: z.number().int().nonnegative(),
  turnstileToken: z.string().max(4096).optional()
};

export const interestSchema = z.object({
  businessSlug: z.string().regex(/^[a-z0-9-]{1,120}$/),
  fullName: trimmed(2, 100, "Name"),
  email: z.string().trim().max(254).email("Enter a valid email address"),
  location: optionalTrimmed(100, "Location"),
  profileUrl: optionalUrl,
  preferredRole: trimmed(2, 120, "Preferred role"),
  skills: trimmed(2, 500, "Skills"),
  message: trimmed(20, 1500, "Message"),
  consent: z.literal(true, { errorMap: () => ({ message: "Please confirm you agree to share these details" }) }),
  consentVersion: z.literal(INTEREST_CONSENT_VERSION),
  ...antiSpam
});

export type InterestInput = z.infer<typeof interestSchema>;

export const suggestionSchema = z
  .object({
    kind: z.enum(["new_business", "correction", "removal"]),
    businessSlug: z
      .string()
      .regex(/^[a-z0-9-]{1,120}$/)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    businessName: trimmed(2, 120, "Business name"),
    website: optionalUrl,
    city: optionalTrimmed(80, "City"),
    state: z
      .string()
      .trim()
      .regex(/^([A-Z]{2})?$/, "Pick a state")
      .optional()
      .transform((value) => (value ? value : undefined)),
    details: trimmed(20, 3000, "Details"),
    sourceUrls: z
      .array(z.string().trim().max(300).regex(/^https?:\/\/[^\s]+\.[^\s]+/, "Each source must be a full link"))
      .max(10, "Add at most 10 links"),
    relationship: z.enum(["owner", "employee", "customer", "other"]).optional(),
    email: z
      .string()
      .trim()
      .max(254)
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    consent: z.literal(true, { errorMap: () => ({ message: "Please confirm you agree to how we use this" }) }),
    consentVersion: z.literal(SUGGESTION_CONSENT_VERSION),
    /** Optional and separate: never required to be listed. */
    marketingConsent: z.boolean().default(false),
    marketingConsentVersion: z.literal(MARKETING_CONSENT_VERSION).optional(),
    phone: z
      .string()
      .trim()
      .max(30)
      .regex(/^[+()\d\s.-]*$/, "Enter a phone number using digits, spaces, + ( ) . or -")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    ...antiSpam
  })
  .superRefine((value, ctx) => {
    if (value.marketingConsent && !value.email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Add an email so Compass Accounting and Tax can reach you, or untick the contact box"
      });
    }
    if (value.kind === "new_business" && value.sourceUrls.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceUrls"],
        message: "Add at least one public link that shows the founder or owner connection"
      });
    }
    if (value.kind === "correction" && !value.businessSlug) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["businessSlug"], message: "Pick the listing this is about" });
    }
  });

export type SuggestionInput = z.infer<typeof suggestionSchema>;

export type FieldErrors = Record<string, string>;

export function flattenErrors(error: z.ZodError): FieldErrors {
  const result: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
