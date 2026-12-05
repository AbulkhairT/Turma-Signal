import { z } from "zod";
import { COUNTRY_CODES } from "@/lib/directory/countries";
import { INDUSTRY_IDS } from "@/lib/directory/industries";
import { FOREIGN_TIE_TYPES } from "@/lib/directory/schema";

/** Wording versions, stored with each listing so the consent shown can be proven later. */
export const LISTING_CONSENT_VERSION = "2026-12-05";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal("").transform(() => undefined));
const optionalUrl = z
  .string()
  .trim()
  .url("Enter a full link starting with https://")
  .max(500)
  .optional()
  .or(z.literal("").transform(() => undefined));

/** A founder or owner listing their own company. Their own statement is the source for where they come from. */
export const listingSchema = z.object({
  companyName: z.string().trim().min(2, "Enter the company name").max(120),
  website: z.string().trim().url("Enter the full website link, starting with https://").max(300),
  category: z.enum(["startup", "smb", "storefront"]),
  industry: z.enum(INDUSTRY_IDS),
  summary: z.string().trim().min(20, "Describe the company in at least 20 characters").max(200),
  description: optionalText(1200),
  city: optionalText(80),
  state: z.string().trim().regex(/^[A-Z]{2}$/, "Choose a state"),
  address: optionalText(200),
  founded: z.coerce.number().int().min(1950).max(2030).optional().or(z.literal("").transform(() => undefined)),
  founderName: z.string().trim().min(2, "Enter your name").max(100),
  founderRole: z.enum(["founder", "co-founder", "owner", "co-owner"]),
  country: z.enum(COUNTRY_CODES, { errorMap: () => ({ message: "Choose the country you come from" }) }),
  otherFounders: optionalText(300),
  usSince: z.coerce.number().int().min(1950).max(2030).optional().or(z.literal("").transform(() => undefined)),
  ties: z.array(z.enum(FOREIGN_TIE_TYPES)).max(3).default([]),
  publicEmail: z.string().trim().email("Enter a valid email").max(200).optional().or(z.literal("").transform(() => undefined)),
  careersUrl: optionalUrl,
  hiring: z.boolean().default(false),
  contactEmail: z.string().trim().email("Enter a valid email so we can confirm the listing").max(200),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+()\d\s.-]*$/, "Use digits, spaces, + ( ) . or -")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /** Required: they are a founder/owner, the details are accurate, and they may be published. */
  publishConsent: z.literal(true, { errorMap: () => ({ message: "Please confirm so we can publish the listing" }) }),
  /** Required: the disclosed condition that Compass Accounting and Tax may email them. */
  compassEmailConsent: z.literal(true, {
    errorMap: () => ({ message: "Please confirm you have read how Compass Accounting and Tax may contact you" })
  }),
  /** Optional and separate: calls or texts. */
  compassPhoneConsent: z.boolean().default(false),
  consentVersion: z.literal(LISTING_CONSENT_VERSION),
  website_url: z.string().max(0).optional(),
  startedAt: z.number(),
  turnstileToken: z.string().optional()
});

export type ListingInput = z.infer<typeof listingSchema>;

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "Washington, DC", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico"
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * A draft directory record (data/businesses/<slug>.json). Coordinates are filled in by
 * `node scripts/add-listing.mjs <file>`, which also checks it against the schema.
 */
export function draftRecord(input: ListingInput, today: string) {
  const tieNotes: Record<string, string> = {
    "founded-abroad": "The founder says the company started outside the US and then opened its US company or office.",
    "founder-relocated": "The founder says they moved to the US to build this business.",
    "run-from-abroad": "The founder says the main team works outside the US."
  };
  const summary = input.summary.replace(/\s+/g, " ");
  return {
    slug: slugify(input.companyName),
    name: input.companyName,
    formerNames: [],
    category: input.category === "storefront" ? "smb" : input.category,
    storefront: input.category === "storefront",
    industries: [input.industry],
    summary,
    description:
      input.description && input.description.length >= 40
        ? input.description
        : `${summary} The listing was submitted by its ${input.founderRole}.`,
    ...(input.founded ? { founded: input.founded } : {}),
    programs: [],
    website: input.website,
    publicContact: {
      ...(input.publicEmail ? { email: input.publicEmail } : {}),
      ...(input.careersUrl ? { careersUrl: input.careersUrl } : {})
    },
    locations: [
      {
        label: input.address ? "Office" : input.city ? "Headquarters" : `US company registered in ${STATE_NAMES[input.state] ?? input.state}`,
        ...(input.address ? { address: input.address } : {}),
        city: input.city || STATE_NAMES[input.state] || input.state,
        state: input.state,
        lat: null,
        lng: null,
        precision: input.address ? "address" : input.city ? "city" : "state"
      }
    ],
    workArrangements: [],
    connections: [
      {
        person: input.founderName,
        role: input.founderRole,
        countries: [input.country],
        basis: `${input.founderName} listed the company and stated that they come from this country.`,
        sourceIds: ["founder"]
      }
    ],
    sources: [
      {
        id: "founder",
        url: input.website,
        title: `Listing submitted by ${input.founderName}`,
        publisher: input.companyName,
        accessed: today,
        supports: ["existence", "connection", "location", ...(input.ties.length ? ["ties"] : [])],
        note: "Self-reported by the founder or owner through the listing form."
      }
    ],
    hiring: input.hiring
      ? { status: "hiring", checkedOn: today, note: "The founder said the company is hiring." }
      : { status: "unknown" },
    jobs: [],
    foreignTies: input.ties.map((type) => ({ type, note: tieNotes[type], sourceIds: ["founder"] })),
    ...(input.usSince ? { usSince: input.usSince } : {}),
    submittedByFounder: { date: today },
    lastVerified: today,
    reviewedBy: "Founder-submitted - pending maintainer review",
    status: "published"
  };
}

export function listingEmailText(input: ListingInput, ipHash: string | null) {
  const now = new Date().toISOString();
  const record = draftRecord(input, now.slice(0, 10));
  return [
    `NEW SELF-LISTING: ${input.companyName}`,
    "",
    `Submitted by: ${input.founderName} (${input.founderRole}), from ${input.country}`,
    `Private contact email: ${input.contactEmail}`,
    `Phone: ${input.phone ?? "not given"}`,
    `Other founders: ${input.otherFounders ?? "-"}`,
    "",
    "CONSENT RECORD",
    `- Publish: YES, confirmed founder/owner and accuracy (wording ${LISTING_CONSENT_VERSION}) at ${now}`,
    `- Compass Accounting and Tax may email: YES (wording ${LISTING_CONSENT_VERSION}) at ${now}`,
    `- Compass may call or text: ${input.compassPhoneConsent && input.phone ? "YES" : "NO - do not call or text"}`,
    `- IP hash: ${ipHash ?? "-"}`,
    "",
    "To publish: save the JSON below as data/businesses/<slug>.json, then run",
    "  node scripts/add-listing.mjs data/businesses/<slug>.json",
    "",
    JSON.stringify(record, null, 2)
  ].join("\n");
}
