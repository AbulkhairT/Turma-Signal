"use client";

import { CATEGORY_INFO, type CategoryFilter } from "@/lib/directory/categories";
import { FOREIGN_TIE_LABELS, FOREIGN_TIE_TYPES } from "@/lib/directory/schema";
import {
  activeFilterCount,
  type Filters,
  type PlaceOption,
} from "@/lib/directory/filters";

type Option = { value: string; label: string };

type Props = {
  filters: Filters;
  onChange: (next: Filters) => void;
  onReset: () => void;
  industries: Option[];
  countries: Option[];
  languages: Option[];
  stages: Option[];
  places: { states: PlaceOption[]; cities: PlaceOption[] };
  categoryCounts: Record<CategoryFilter, number>;
  ycCount: number;
};

const CATEGORY_CHIPS: {
  value: Exclude<CategoryFilter, "all">;
  label: string;
}[] = [
  { value: "startup", label: "Startups" },
  { value: "smb", label: "Small & medium" },
  { value: "storefront", label: "Stores & local" },
];

export function FilterChips({
  filters,
  onChange,
  onReset,
  industries,
  countries,
  languages,
  stages,
  places,
  categoryCounts,
  ycCount,
}: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onChange({ ...filters, [key]: value });
  const active = activeFilterCount(filters);
  const ycOn = filters.program === "Y Combinator";

  return (
    <div
      className="no-scrollbar -mx-3 flex items-center gap-2 overflow-x-auto px-3 py-1"
      role="toolbar"
      aria-label="Filters"
    >
      <button
        type="button"
        aria-pressed={filters.category === "all"}
        onClick={() => set("category", "all")}
        className={`chip ${filters.category === "all" ? "chip-active" : ""}`}
      >
        All{" "}
        <span
          className={
            filters.category === "all" ? "text-accent-warm" : "text-ink-muted"
          }
        >
          {categoryCounts.all}
        </span>
      </button>

      {CATEGORY_CHIPS.map((chip) => {
        const on = filters.category === chip.value;
        return (
          <button
            key={chip.value}
            type="button"
            aria-pressed={on}
            title={CATEGORY_INFO[chip.value].definition}
            onClick={() => set("category", on ? "all" : chip.value)}
            className={`chip ${on ? "chip-active" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${CATEGORY_INFO[chip.value].dotClass}`}
            />
            {chip.label}
            <span
              className={`tabular-nums ${on ? "text-on-ink/70" : "text-ink-muted"}`}
            >
              {categoryCounts[chip.value]}
            </span>
          </button>
        );
      })}

      <SelectChip
        label="Sector"
        value={filters.industry}
        onChange={(value) => set("industry", value)}
        options={industries}
      />
      <SelectChip
        label="Origin"
        value={filters.country}
        onChange={(value) => set("country", value)}
        options={countries}
      />
      <SelectChip
        label="Language"
        value={filters.lang}
        onChange={(value) => set("lang", value)}
        options={languages}
      />
      <SelectChip
        label="Location"
        value={filters.place}
        onChange={(value) => set("place", value)}
        groups={[
          { label: "States", options: places.states },
          { label: "Cities", options: places.cities },
        ]}
      />
      <SelectChip
        label="Ties abroad"
        value={filters.ties}
        onChange={(value) => set("ties", value)}
        options={[
          { value: "any", label: "Any tie abroad" },
          ...FOREIGN_TIE_TYPES.map((type) => ({ value: type, label: FOREIGN_TIE_LABELS[type] })),
        ]}
      />
      <SelectChip
        label="Stage"
        value={filters.stage}
        onChange={(value) => set("stage", value)}
        options={stages}
      />
      <SelectChip
        label="Hiring"
        value={filters.hiring}
        onChange={(value) => set("hiring", value as Filters["hiring"])}
        options={[
          { value: "hiring", label: "Verified openings" },
          { value: "unknown", label: "Status unknown" },
          { value: "not_hiring", label: "No openings found" },
        ]}
      />
      <SelectChip
        label="Work"
        value={filters.work}
        onChange={(value) => set("work", value as Filters["work"])}
        options={[
          { value: "on_site", label: "On-site" },
          { value: "hybrid", label: "Hybrid" },
          { value: "remote", label: "Remote" },
        ]}
      />

      {ycCount > 0 && (
        <button
          type="button"
          aria-pressed={ycOn}
          onClick={() => set("program", ycOn ? "" : "Y Combinator")}
          className={`chip ${ycOn ? "chip-active" : ""}`}
        >
          YC{" "}
          <span className={ycOn ? "text-on-ink/70" : "text-ink-muted"}>
            {ycCount}
          </span>
        </button>
      )}

      <label className="chip relative cursor-pointer">
        <span className="text-ink-muted">Sort</span>
        <span>
          {filters.sort === "verified"
            ? "Recently verified"
            : filters.sort === "founded"
              ? "Newest"
              : "Name A–Z"}
        </span>
        <Chevron />
        <select
          aria-label="Sort businesses"
          className="absolute inset-0 cursor-pointer opacity-0"
          value={filters.sort}
          onChange={(event) =>
            set("sort", event.target.value as Filters["sort"])
          }
        >
          <option value="name">Name A–Z</option>
          <option value="verified">Recently verified</option>
          <option value="founded">Newest founded</option>
        </select>
      </label>

      {active > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="chip border-dashed !shadow-none"
        >
          Clear {active}
        </button>
      )}
    </div>
  );
}

function SelectChip({
  label,
  value,
  onChange,
  options,
  groups,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options?: Option[];
  groups?: { label: string; options: Option[] }[];
}) {
  const all = options ?? groups?.flatMap((group) => group.options) ?? [];
  const current = all.find((option) => option.value === value);
  const on = Boolean(value);

  return (
    <label
      className={`chip relative cursor-pointer ${on ? "chip-active" : ""}`}
    >
      <span className="max-w-[11rem] truncate">
        {current ? current.label.replace(/ \(\d+\)$/, "") : label}
      </span>
      <Chevron />
      <select
        aria-label={label}
        className="absolute inset-0 cursor-pointer opacity-0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Any {label.toLowerCase()}</option>
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {groups?.map((group) =>
          group.options.length > 0 ? (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : null,
        )}
      </select>
    </label>
  );
}

function Chevron() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
      className="opacity-70"
    >
      <path
        d="M3 4.5L6 7.5L9 4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
