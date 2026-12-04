"use client";

import { CATEGORY_INFO, type CategoryFilter } from "@/lib/directory/categories";
import { activeFilterCount, type Filters, type PlaceOption } from "@/lib/directory/filters";

type Option = { value: string; label: string };

type Props = {
  filters: Filters;
  onChange: (next: Filters) => void;
  onReset: () => void;
  industries: Option[];
  countries: Option[];
  places: { states: PlaceOption[]; cities: PlaceOption[] };
  categoryCounts: Record<CategoryFilter, number>;
};

const CATEGORY_TABS: { value: CategoryFilter; label: string; hint?: string }[] = [
  { value: "all", label: "All" },
  { value: "startup", label: CATEGORY_INFO.startup.pluralLabel, hint: CATEGORY_INFO.startup.definition },
  { value: "smb", label: "Small & medium", hint: CATEGORY_INFO.smb.definition },
  { value: "storefront", label: "Stores & local", hint: CATEGORY_INFO.storefront.definition }
];

export function FilterBar({ filters, onChange, onReset, industries, countries, places, categoryCounts }: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value });
  const active = activeFilterCount(filters);

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Business category" className="flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => {
          const selected = filters.category === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="radio"
              aria-checked={selected}
              title={tab.hint}
              onClick={() => set("category", tab.value)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition ${
                selected ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink hover:border-ink"
              }`}
            >
              {tab.value !== "all" && (
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${CATEGORY_INFO[tab.value].dotClass} ${selected ? "ring-2 ring-white/70" : ""}`}
                />
              )}
              {tab.label}
              <span className={`text-xs tabular-nums ${selected ? "text-paper/70" : "text-ink-muted"}`}>
                {categoryCounts[tab.value]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-[minmax(12rem,1.6fr)_repeat(5,minmax(0,1fr))]">
        <label className="col-span-2 md:col-span-3 lg:col-span-1">
          <span className="sr-only">Search</span>
          <span className="relative block">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.5 10.5L14 14" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={filters.q}
              onChange={(event) => set("q", event.target.value)}
              placeholder="Search name, city, industry…"
              className="field pl-9"
              maxLength={120}
            />
          </span>
        </label>

        <Select label="Industry" value={filters.industry} onChange={(value) => set("industry", value)} placeholder="Any industry" options={industries} />

        <label>
          <span className="sr-only">City or state</span>
          <select className="field" value={filters.place} onChange={(event) => set("place", event.target.value)}>
            <option value="">Anywhere in the US</option>
            {places.states.length > 0 && (
              <optgroup label="States">
                {places.states.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </optgroup>
            )}
            {places.cities.length > 0 && (
              <optgroup label="Cities">
                {places.cities.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </optgroup>
            )}
          </select>
        </label>

        <Select label="Founder or owner from" value={filters.country} onChange={(value) => set("country", value)} placeholder="Any country" options={countries} />

        <Select
          label="Hiring"
          value={filters.hiring}
          onChange={(value) => set("hiring", value as Filters["hiring"])}
          placeholder="Any hiring status"
          options={[
            { value: "hiring", label: "Hiring / verified openings" },
            { value: "unknown", label: "Hiring status unknown" },
            { value: "not_hiring", label: "No openings found" }
          ]}
        />

        <Select
          label="Work arrangement"
          value={filters.work}
          onChange={(value) => set("work", value as Filters["work"])}
          placeholder="Any work setup"
          options={[
            { value: "on_site", label: "On-site" },
            { value: "hybrid", label: "Hybrid" },
            { value: "remote", label: "Remote" }
          ]}
        />
      </div>

      {active > 0 && (
        <button type="button" onClick={onReset} className="text-sm text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink">
          Clear {active} filter{active === 1 ? "" : "s"}
        </button>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  placeholder,
  options
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: Option[];
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select className="field" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
