import {
  displayCategory,
  type CategoryId,
  type CategoryKey,
} from "./categories";
import type { CountryCode } from "./countries";
import { projectPoint } from "./geo";
import type { Business, ForeignTieType, HiringStatus, Stage, WorkArrangement } from "./schema";

export type EntryPoint = {
  city: string;
  state: string;
  lat: number;
  lng: number;
  precision: "address" | "neighborhood" | "city" | "state";
  /** Position on the 975 x 610 fallback map, or null when outside the projection. */
  x: number | null;
  y: number | null;
};

/** The compact, public shape the explorer, map and jobs board work with. */
export type DirectoryEntry = {
  slug: string;
  name: string;
  formerNames: string[];
  category: CategoryId;
  storefront: boolean;
  displayCategory: CategoryKey;
  industries: string[];
  summary: string;
  countries: CountryCode[];
  points: EntryPoint[];
  hiringStatus: HiringStatus;
  hiringCheckedOn: string | null;
  jobCount: number;
  workArrangements: WorkArrangement[];
  lastVerified: string;
  stage: Stage | null;
  programs: string[];
  website: string | null;
  founded: number | null;
  /** Same-origin path to the company's site icon (public/logos), or null to show a monogram. */
  logo: string | null;
  ties: ForeignTieType[];
  usSince: number | null;
  founderSubmitted: boolean;
};

export function toEntry(
  business: Business,
  logo: string | null = null,
): DirectoryEntry {
  const countries = Array.from(
    new Set(business.connections.flatMap((connection) => connection.countries)),
  ).sort() as CountryCode[];

  const arrangements = new Set<WorkArrangement>(business.workArrangements);
  business.jobs.forEach((job) => arrangements.add(job.arrangement));

  return {
    slug: business.slug,
    name: business.name,
    formerNames: business.formerNames,
    category: business.category,
    storefront: business.storefront,
    displayCategory: displayCategory(business.category, business.storefront),
    industries: business.industries,
    summary: business.summary,
    countries,
    points: business.locations.map((location) => {
      const projected = projectPoint(location.lng, location.lat);
      return {
        city: location.city,
        state: location.state,
        lat: location.lat,
        lng: location.lng,
        precision: location.precision,
        x: projected?.[0] ?? null,
        y: projected?.[1] ?? null,
      };
    }),
    hiringStatus: business.hiring.status,
    hiringCheckedOn: business.hiring.checkedOn ?? null,
    jobCount: business.jobs.length,
    workArrangements: Array.from(arrangements),
    lastVerified: business.lastVerified,
    stage: business.stage ?? null,
    programs: business.programs,
    website: business.website ?? null,
    founded: business.founded ?? null,
    logo,
    ties: Array.from(new Set(business.foreignTies.map((tie) => tie.type))),
    founderSubmitted: Boolean(business.submittedByFounder),
    usSince: business.usSince ?? null,
  };
}

export type JobView = Business["jobs"][number] & {
  businessSlug: string;
  businessName: string;
  displayCategory: CategoryKey;
};

export function toJobViews(businesses: Business[]): JobView[] {
  return businesses
    .flatMap((business) =>
      business.jobs.map((job) => ({
        ...job,
        businessSlug: business.slug,
        businessName: business.name,
        displayCategory: displayCategory(
          business.category,
          business.storefront,
        ),
      })),
    )
    .sort((a, b) => b.lastChecked.localeCompare(a.lastChecked));
}
