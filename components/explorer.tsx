"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { DirectoryMap } from "@/components/map/directory-map";
import { SelectionPanel } from "@/components/map/selection-panel";
import type { MapSelection } from "@/components/map/types";
import { ResultCard } from "@/components/result-card";
import type { CategoryFilter } from "@/lib/directory/categories";
import { countryName } from "@/lib/directory/countries";
import {
  buildPlaceOptions,
  EMPTY_FILTERS,
  filtersFromSearch,
  filtersToSearch,
  matchesFilters,
  type Filters
} from "@/lib/directory/filters";
import type { BaseMapPaths } from "@/lib/directory/geo";
import { industryLabel } from "@/lib/directory/industries";
import type { DirectoryEntry } from "@/lib/directory/view";

type Props = {
  entries: DirectoryEntry[];
  base: BaseMapPaths;
  mapStyleUrl: string | null;
};

export function Explorer({ entries, base, mapStyleUrl }: Props) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [selection, setSelection] = useState<MapSelection>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const hydrated = useRef(false);

  // Read shareable state from the URL once, then keep the URL in sync.
  useEffect(() => {
    const search = window.location.search;
    setFilters(filtersFromSearch(search));
    const selected = new URLSearchParams(search).get("selected");
    if (selected && entries.some((entry) => entry.slug === selected)) {
      setSelection({ type: "business", slug: selected, focus: true });
      setMobileView("map");
    }
    hydrated.current = true;
  }, [entries]);

  useEffect(() => {
    if (!hydrated.current) return;
    const selected = selection?.type === "business" ? selection.slug : null;
    const next = `${window.location.pathname}${filtersToSearch(filters, { selected })}`;
    window.history.replaceState(null, "", next);
  }, [filters, selection]);

  const entriesBySlug = useMemo(() => new Map(entries.map((entry) => [entry.slug, entry])), [entries]);
  const results = useMemo(() => entries.filter((entry) => matchesFilters(entry, filters)), [entries, filters]);

  // Drop a selection that the current filters hide.
  useEffect(() => {
    if (!selection) return;
    const visible = new Set(results.map((entry) => entry.slug));
    if (selection.type === "business" && !visible.has(selection.slug)) setSelection(null);
    if (selection.type === "group") {
      const remaining = selection.slugs.filter((slug) => visible.has(slug));
      if (remaining.length !== selection.slugs.length) {
        setSelection(remaining.length > 0 ? { ...selection, slugs: remaining } : null);
      }
    }
  }, [results, selection]);

  const categoryCounts = useMemo(() => {
    const withoutCategory = entries.filter((entry) => matchesFilters(entry, { ...filters, category: "all" }));
    const counts: Record<CategoryFilter, number> = { all: withoutCategory.length, startup: 0, smb: 0, storefront: 0 };
    for (const entry of withoutCategory) {
      counts[entry.category] += 1;
      if (entry.storefront) counts.storefront += 1;
    }
    return counts;
  }, [entries, filters]);

  const options = useMemo(() => {
    const industries = Array.from(new Set(entries.flatMap((entry) => entry.industries)))
      .map((id) => ({ value: id, label: industryLabel(id) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    const countries = Array.from(new Set(entries.flatMap((entry) => entry.countries)))
      .map((code) => ({ value: code, label: countryName(code) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    return { industries, countries, places: buildPlaceOptions(entries) };
  }, [entries]);

  const reset = useCallback(() => setFilters(EMPTY_FILTERS), []);

  const locate = useCallback((slug: string) => {
    setSelection({ type: "business", slug, focus: true });
    setMobileView("map");
  }, []);

  const selectFromMap = useCallback((next: MapSelection) => {
    setSelection(next);
    if (next?.type === "business") {
      document.getElementById(`result-${next.slug}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, []);

  const selectedSlug = selection?.type === "business" ? selection.slug : null;

  return (
    <div className="space-y-5">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={reset}
        industries={options.industries}
        countries={options.countries}
        places={options.places}
        categoryCounts={categoryCounts}
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft" aria-live="polite">
          <span className="font-semibold text-ink">{results.length}</span>{" "}
          {results.length === 1 ? "business" : "businesses"}
          {results.length !== entries.length && <> of {entries.length}</>}
        </p>
        <div className="inline-flex rounded-full border border-line-strong bg-white p-0.5 lg:hidden" role="tablist" aria-label="View">
          {(["list", "map"] as const).map((view) => (
            <button
              key={view}
              type="button"
              role="tab"
              aria-selected={mobileView === view}
              onClick={() => setMobileView(view)}
              className={`rounded-full px-4 py-1 text-sm capitalize ${mobileView === view ? "bg-ink text-paper" : "text-ink-soft"}`}
            >
              {view}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
        <section aria-label="Results" className={`${mobileView === "list" ? "block" : "hidden"} space-y-3 lg:block`}>
          {results.length === 0 ? (
            <NoResults directoryEmpty={entries.length === 0} onReset={reset} />
          ) : (
            results.map((entry) => (
              <ResultCard
                key={entry.slug}
                entry={entry}
                selected={selectedSlug === entry.slug}
                onLocate={() => locate(entry.slug)}
                onHover={setHovered}
              />
            ))
          )}
        </section>

        <section
          aria-label="Map"
          className={`${mobileView === "map" ? "block" : "hidden"} lg:block`}
        >
          <div className="relative h-[68vh] min-h-[22rem] lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)]">
            <DirectoryMap
              entries={results}
              selection={selection}
              highlightedSlug={hovered}
              onSelect={selectFromMap}
              base={base}
              styleUrl={mapStyleUrl}
            />
            <SelectionPanel selection={selection} entriesBySlug={entriesBySlug} onSelect={selectFromMap} />
            {results.length === 0 && entries.length > 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2 rounded-full bg-white/95 px-4 py-2 text-sm text-ink-soft shadow-card">
                No businesses match these filters
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function NoResults({ directoryEmpty, onReset }: { directoryEmpty: boolean; onReset: () => void }) {
  if (directoryEmpty) {
    return (
      <div className="card space-y-3 p-6">
        <h3 className="font-display text-xl font-semibold">The directory is just getting started</h3>
        <p className="text-sm text-ink-soft">
          No listings have been published yet. Every business is added only after a public source confirms its founder or
          owner connection, so the collection grows one verified record at a time.
        </p>
        <Link href="/suggest" className="btn-primary">Suggest the first business</Link>
      </div>
    );
  }
  return (
    <div className="card space-y-3 p-6">
      <h3 className="font-display text-xl font-semibold">No businesses match these filters</h3>
      <p className="text-sm text-ink-soft">
        Try a wider location, another category or fewer filters. This is a growing collection, not a complete list,
        so a business you know may simply not be listed yet.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReset} className="btn-primary">Clear all filters</button>
        <Link href="/suggest" className="btn-secondary">Suggest a business</Link>
      </div>
    </div>
  );
}
