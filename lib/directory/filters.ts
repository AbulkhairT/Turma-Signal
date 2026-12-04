import type { CategoryFilter } from "./categories";
import { countryName } from "./countries";
import { industryLabel } from "./industries";
import { languageById } from "./languages";
import { stateName } from "./us-states";
import type { DirectoryEntry } from "./view";

export type Filters = {
  q: string;
  category: CategoryFilter;
  industry: string;
  /** "" | "state:NY" | "city:New York|NY" */
  place: string;
  country: string;
  /** A language id from languages.ts: founders from countries where it is widely spoken. */
  lang: string;
  /** "" | "any" | a foreign tie type */
  ties: string;
  hiring: "" | "hiring" | "unknown" | "not_hiring";
  work: "" | "on_site" | "hybrid" | "remote";
  stage: string;
  /** "" or a program name, e.g. "Y Combinator" */
  program: string;
  sort: "name" | "verified" | "founded";
};

export const EMPTY_FILTERS: Filters = {
  q: "",
  category: "all",
  industry: "",
  place: "",
  country: "",
  lang: "",
  ties: "",
  hiring: "",
  work: "",
  stage: "",
  program: "",
  sort: "name",
};

const KEYS = Object.keys(EMPTY_FILTERS) as (keyof Filters)[];

export function filtersFromSearch(search: string): Filters {
  const params = new URLSearchParams(search);
  const next = { ...EMPTY_FILTERS };
  for (const key of KEYS) {
    const value = params.get(key);
    if (value !== null)
      (next as Record<string, string>)[key] = value.slice(0, 120);
  }
  if (!["all", "startup", "smb", "storefront", "large"].includes(next.category))
    next.category = "all";
  if (!["name", "verified", "founded"].includes(next.sort)) next.sort = "name";
  return next;
}

export function filtersToSearch(
  filters: Filters,
  extra: Record<string, string | null> = {},
): string {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = filters[key];
    if (value && value !== EMPTY_FILTERS[key]) params.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function activeFilterCount(filters: Filters): number {
  return KEYS.filter(
    (key) =>
      key !== "sort" && filters[key] && filters[key] !== EMPTY_FILTERS[key],
  ).length;
}

export function sortEntries(
  entries: DirectoryEntry[],
  sort: Filters["sort"],
): DirectoryEntry[] {
  const copy = [...entries];
  if (sort === "verified")
    return copy.sort(
      (a, b) =>
        b.lastVerified.localeCompare(a.lastVerified) ||
        a.name.localeCompare(b.name),
    );
  if (sort === "founded")
    return copy.sort(
      (a, b) =>
        (b.founded ?? 0) - (a.founded ?? 0) || a.name.localeCompare(b.name),
    );
  return copy.sort((a, b) => a.name.localeCompare(b.name));
}

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function matchesFilters(
  entry: DirectoryEntry,
  filters: Filters,
): boolean {
  if (filters.category === "startup" && entry.category !== "startup")
    return false;
  if (filters.category === "smb" && entry.category !== "smb") return false;
  if (filters.category === "storefront" && !entry.storefront) return false;
  if (filters.category === "large" && entry.category !== "large") return false;
  if (filters.stage && entry.stage !== filters.stage) return false;
  if (filters.program && !entry.programs.includes(filters.program))
    return false;

  if (filters.industry && !entry.industries.includes(filters.industry))
    return false;
  if (filters.country && !entry.countries.includes(filters.country as never))
    return false;
  if (filters.ties === "any" && entry.ties.length === 0) return false;
  if (filters.ties && filters.ties !== "any" && !entry.ties.includes(filters.ties as never)) return false;
  if (filters.lang) {
    const language = languageById(filters.lang);
    if (
      language &&
      !entry.countries.some((code) => language.countries.includes(code))
    )
      return false;
  }

  if (filters.place.startsWith("state:")) {
    const state = filters.place.slice(6);
    if (!entry.points.some((point) => point.state === state)) return false;
  } else if (filters.place.startsWith("city:")) {
    const [city, state] = filters.place.slice(5).split("|");
    if (
      !entry.points.some(
        (point) => point.city === city && point.state === state,
      )
    )
      return false;
  }

  if (
    filters.hiring === "hiring" &&
    !(entry.hiringStatus === "hiring" || entry.jobCount > 0)
  )
    return false;
  if (filters.hiring === "unknown" && entry.hiringStatus !== "unknown")
    return false;
  if (filters.hiring === "not_hiring" && entry.hiringStatus !== "not_hiring")
    return false;

  if (filters.work && !entry.workArrangements.includes(filters.work))
    return false;

  if (filters.q.trim()) {
    const haystack = normalize(
      [
        entry.name,
        ...entry.formerNames,
        entry.summary,
        ...entry.industries.map(industryLabel),
        ...entry.countries.map(countryName),
        ...entry.points.flatMap((point) => [
          point.city,
          point.state,
          stateName(point.state),
        ]),
      ].join(" "),
    );
    const terms = normalize(filters.q).split(/\s+/).filter(Boolean);
    if (!terms.every((term) => haystack.includes(term))) return false;
  }

  return true;
}

export type PlaceOption = { value: string; label: string };

export function buildPlaceOptions(entries: DirectoryEntry[]) {
  const states = new Map<string, number>();
  const cities = new Map<string, { label: string; count: number }>();
  for (const entry of entries) {
    const seenStates = new Set<string>();
    const seenCities = new Set<string>();
    for (const point of entry.points) {
      if (!seenStates.has(point.state)) {
        seenStates.add(point.state);
        states.set(point.state, (states.get(point.state) ?? 0) + 1);
      }
      const key = `${point.city}|${point.state}`;
      if (!seenCities.has(key)) {
        seenCities.add(key);
        const current = cities.get(key);
        cities.set(key, {
          label: `${point.city}, ${point.state}`,
          count: (current?.count ?? 0) + 1,
        });
      }
    }
  }
  return {
    states: Array.from(states.entries())
      .map(([code, count]) => ({
        value: `state:${code}`,
        label: `${stateName(code)} (${count})`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    cities: Array.from(cities.entries())
      .map(([key, { label, count }]) => ({
        value: `city:${key}`,
        label: `${label} (${count})`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}
