import { z } from "zod";
import { CATEGORY_IDS } from "./categories";
import { COUNTRY_CODES } from "./countries";
import { INDUSTRY_IDS } from "./industries";
import { STATE_CODES } from "./us-states";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine(
    (value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)),
    "Not a real date",
  );

const webUrl = z
  .string()
  .url()
  .refine(
    (value) => /^https?:\/\//.test(value),
    "Must start with http:// or https://",
  );

export const WORK_ARRANGEMENTS = ["on_site", "hybrid", "remote"] as const;
export type WorkArrangement = (typeof WORK_ARRANGEMENTS)[number];
export const WORK_ARRANGEMENT_LABELS: Record<WorkArrangement, string> = {
  on_site: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const STAGES = [
  "bootstrapped",
  "pre-seed",
  "seed",
  "series-a",
  "series-b",
  "series-c-plus",
  "private",
  "public",
  "acquired",
] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABELS: Record<Stage, string> = {
  bootstrapped: "Bootstrapped",
  "pre-seed": "Pre-seed",
  seed: "Seed",
  "series-a": "Series A",
  "series-b": "Series B",
  "series-c-plus": "Series C+",
  private: "Private",
  public: "Public",
  acquired: "Acquired",
};

export const FOREIGN_TIE_TYPES = ["founded-abroad", "founder-relocated", "run-from-abroad"] as const;
export type ForeignTieType = (typeof FOREIGN_TIE_TYPES)[number];
export const FOREIGN_TIE_LABELS: Record<ForeignTieType, string> = {
  "founded-abroad": "Founded abroad, expanded to the US",
  "founder-relocated": "Founder moved to the US to build it",
  "run-from-abroad": "Run from abroad, US company",
};

export const HIRING_STATUSES = ["hiring", "not_hiring", "unknown"] as const;
export type HiringStatus = (typeof HIRING_STATUSES)[number];

/** What a source is cited for. A record needs evidence for each of these. */
export const SOURCE_SUPPORTS = [
  "existence",
  "connection",
  "location",
  "category",
  "hiring",
  "ties",
] as const;

export const sourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "Lowercase letters, digits and dashes"),
  url: webUrl,
  title: z.string().min(3),
  publisher: z.string().min(2).optional(),
  accessed: isoDate,
  supports: z.array(z.enum(SOURCE_SUPPORTS)).min(1),
  note: z.string().max(300).optional(),
});

export const connectionSchema = z.object({
  /** Only people publicly named as founders or owners by a cited source. */
  person: z.string().min(2),
  role: z.enum([
    "founder",
    "co-founder",
    "owner",
    "co-owner",
    "founding-family",
  ]),
  countries: z.array(z.enum(COUNTRY_CODES)).min(1),
  /** One or two sentences, in your own words, of what the source says. Never an inference from a name. */
  basis: z.string().min(10).max(400),
  sourceIds: z.array(z.string()).min(1),
});

export const locationSchema = z.object({
  label: z.string().max(60).optional(),
  /** Only a public business address. Leave out for home-based businesses. */
  address: z.string().max(160).optional(),
  city: z.string().min(2),
  state: z.enum(STATE_CODES),
  lat: z.number().min(17).max(72),
  lng: z.number().min(-180).max(-64),
  /** "city" when the pin is a city centre rather than the actual premises. */
  precision: z.enum(["address", "neighborhood", "city", "state"]),
});

export const jobSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(2).max(120),
  location: z.string().min(2).max(120),
  arrangement: z.enum(WORK_ARRANGEMENTS),
  applyUrl: webUrl,
  sourceUrl: webUrl,
  postedOn: isoDate.optional(),
  lastChecked: isoDate,
});

export const businessSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: z.string().min(2).max(100),
    formerNames: z.array(z.string()).default([]),
    category: z.enum(CATEGORY_IDS),
    storefront: z.boolean(),
    industries: z.array(z.enum(INDUSTRY_IDS)).min(1).max(5),
    summary: z.string().min(20).max(200),
    description: z.string().min(40).max(1500),
    founded: z.number().int().min(1800).max(2100).optional(),
    /** Funding stage or ownership, only when a source supports it. */
    stage: z.enum(STAGES).optional(),
    /** Accelerators such as "Y Combinator", only when a source supports it. */
    programs: z.array(z.string().min(2).max(40)).default([]),
    website: webUrl.optional(),
    /** Only channels the business itself publishes for the public. Never a personal address or number. */
    publicContact: z
      .object({
        email: z.string().email().optional(),
        phone: z.string().max(30).optional(),
        contactUrl: webUrl.optional(),
        careersUrl: webUrl.optional(),
      })
      .default({}),
    locations: z.array(locationSchema).min(1),
    workArrangements: z.array(z.enum(WORK_ARRANGEMENTS)).default([]),
    connections: z.array(connectionSchema).min(1),
    sources: z.array(sourceSchema).min(1),
    hiring: z.object({
      status: z.enum(HIRING_STATUSES),
      checkedOn: isoDate.optional(),
      note: z.string().max(300).optional(),
    }),
    jobs: z.array(jobSchema).default([]),
    /** Company-level ties to another country, each backed by a source. Never a person's visa or citizenship. */
    foreignTies: z
      .array(
        z.object({
          type: z.enum(FOREIGN_TIE_TYPES),
          note: z.string().min(10).max(300),
          sourceIds: z.array(z.string()).min(1),
        }),
      )
      .default([]),
    /** Year the company opened its US presence or its founder moved to the US, when a source states it. */
    usSince: z.number().int().min(1900).max(2100).optional(),
    /** Set when the founder or owner listed the company themselves. */
    submittedByFounder: z.object({ date: isoDate }).optional(),
    lastVerified: isoDate,
    reviewedBy: z.string().min(2),
    status: z.enum(["published", "draft"]),
  })
  .superRefine((business, ctx) => {
    if (business.storefront && business.category !== "smb") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["storefront"],
        message:
          "Only small & medium businesses can be storefronts; startups are never storefronts.",
      });
    }

    const sourceIds = new Set(business.sources.map((source) => source.id));
    business.foreignTies.forEach((tie, index) => {
      tie.sourceIds.forEach((id) => {
        if (!sourceIds.has(id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["foreignTies", index, "sourceIds"],
            message: `Unknown source id "${id}".`,
          });
        }
      });
    });
    if (sourceIds.size !== business.sources.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sources"],
        message: "Source ids must be unique.",
      });
    }

    business.connections.forEach((connection, index) => {
      connection.sourceIds.forEach((id) => {
        if (!sourceIds.has(id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["connections", index, "sourceIds"],
            message: `Unknown source id "${id}".`,
          });
        }
      });
    });

    const supported = new Set(
      business.sources.flatMap((source) => source.supports),
    );
    for (const needed of ["connection", "location"] as const) {
      if (!supported.has(needed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sources"],
          message: `At least one source must support "${needed}".`,
        });
      }
    }

    if (business.jobs.length > 0 && business.hiring.status !== "hiring") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hiring", "status"],
        message: 'Records with listed jobs must have hiring.status "hiring".',
      });
    }

    if (business.hiring.status !== "unknown" && !business.hiring.checkedOn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hiring", "checkedOn"],
        message: "Say when the hiring status was checked.",
      });
    }

    const jobIds = new Set(business.jobs.map((job) => job.id));
    if (jobIds.size !== business.jobs.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["jobs"],
        message: "Job ids must be unique.",
      });
    }
  });

export type Business = z.infer<typeof businessSchema>;
export type BusinessSource = z.infer<typeof sourceSchema>;
export type BusinessConnection = z.infer<typeof connectionSchema>;
export type BusinessLocation = z.infer<typeof locationSchema>;
export type Job = z.infer<typeof jobSchema>;
