import fs from "node:fs";
import path from "node:path";
import { businessSchema, type Business } from "./schema";

/**
 * Directory records live in data/businesses/<slug>.json and are reviewed through pull requests.
 * They are read at build time only; every directory page is statically generated.
 */
export const DATA_DIR = path.join(process.cwd(), "data", "businesses");

export class DirectoryDataError extends Error {}

let cache: Business[] | null = null;

export function loadAllBusinesses(): Business[] {
  if (cache) return cache;

  const files = fs.existsSync(DATA_DIR)
    ? fs
        .readdirSync(DATA_DIR)
        .filter((file) => file.endsWith(".json"))
        .sort()
    : [];

  const problems: string[] = [];
  const businesses: Business[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    const fullPath = path.join(DATA_DIR, file);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    } catch (error) {
      problems.push(`${file}: invalid JSON (${(error as Error).message})`);
      continue;
    }

    const parsed = businessSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        problems.push(
          `${file}: ${issue.path.join(".") || "(root)"} - ${issue.message}`,
        );
      }
      continue;
    }

    const business = parsed.data;
    if (`${business.slug}.json` !== file) {
      problems.push(
        `${file}: slug "${business.slug}" must match the file name`,
      );
    }
    if (seen.has(business.slug)) {
      problems.push(`${file}: duplicate slug "${business.slug}"`);
    }
    seen.add(business.slug);
    businesses.push(business);
  }

  if (problems.length > 0) {
    throw new DirectoryDataError(
      `Directory data failed validation:\n- ${problems.join("\n- ")}`,
    );
  }

  cache = businesses.sort((a, b) => a.name.localeCompare(b.name));
  return cache;
}

export function getPublishedBusinesses(): Business[] {
  return loadAllBusinesses().filter(
    (business) => business.status === "published",
  );
}

export function getPublishedBusiness(slug: string): Business | undefined {
  return getPublishedBusinesses().find((business) => business.slug === slug);
}

/** Path of the downloaded logo for a business (see scripts/fetch-logos.mjs), or null. */
export function logoFor(slug: string): string | null {
  return fs.existsSync(
    path.join(process.cwd(), "public", "logos", `${slug}.png`),
  )
    ? `/logos/${slug}.png`
    : null;
}
