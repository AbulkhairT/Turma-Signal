"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CompanyCard } from "@/components/company-card";
import { FilterChips } from "@/components/filter-bar";
import { DirectoryMap } from "@/components/map/directory-map";
import { SelectionPanel } from "@/components/map/selection-panel";
import type { MapInsets, MapSelection } from "@/components/map/types";
import { Brand } from "@/components/site-header";
import { ThemeToggle } from "@/components/theme-toggle";
import type { CategoryFilter } from "@/lib/directory/categories";
import { countryFlag, countryName } from "@/lib/directory/countries";
import { LANGUAGES } from "@/lib/directory/languages";
import {
  buildPlaceOptions,
  EMPTY_FILTERS,
  filtersFromSearch,
  filtersToSearch,
  matchesFilters,
  sortEntries,
  type Filters,
} from "@/lib/directory/filters";
import type { BaseMapPaths } from "@/lib/directory/geo";
import type { MapProvider } from "@/lib/map-config";
import { industryLabel } from "@/lib/directory/industries";
import { STAGE_LABELS, STAGES } from "@/lib/directory/schema";
import type { DirectoryEntry } from "@/lib/directory/view";

type Props = {
  entries: DirectoryEntry[];
  base: BaseMapPaths;
  mapProvider: MapProvider | null;
};

const SORT_LABEL: Record<Filters["sort"], string> = {
  name: "A–Z",
  verified: "recently verified",
  founded: "newest first",
};

export function Explorer({ entries, base, mapProvider }: Props) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [selection, setSelection] = useState<MapSelection>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [insets, setInsets] = useState<MapInsets>({
    top: 132,
    bottom: 250,
    left: 0,
  });
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);

  // Read shareable state from the URL once, then keep the URL in sync.
  useEffect(() => {
    const search = window.location.search;
    setFilters(filtersFromSearch(search));
    const selected = new URLSearchParams(search).get("selected");
    if (selected && entries.some((entry) => entry.slug === selected)) {
      setSelection({ type: "business", slug: selected, focus: true });
    }
    if (new URLSearchParams(search).get("view") === "list") setListOpen(true);
    setHydrated(true);
  }, [entries]);

  useEffect(() => {
    if (!hydrated) return;
    const selected = selection?.type === "business" ? selection.slug : null;
    const next = `${window.location.pathname}${filtersToSearch(filters, { selected, view: listOpen ? "list" : null })}`;
    window.history.replaceState(null, "", next);
  }, [filters, selection, listOpen, hydrated]);

  // Measure the floating UI so the map keeps markers clear of it.
  useLayoutEffect(() => {
    const measure = () => {
      const top = topRef.current?.getBoundingClientRect().height ?? 0;
      const bottom = listOpen
        ? 0
        : (bottomRef.current?.getBoundingClientRect().height ?? 0);
      const wide = window.innerWidth >= 768;
      const left =
        listOpen && wide
          ? (listRef.current?.getBoundingClientRect().width ?? 0) + 12
          : 0;
      setInsets((current) =>
        current.top === top &&
        current.bottom === bottom &&
        current.left === left
          ? current
          : { top, bottom, left },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (topRef.current) observer.observe(topRef.current);
    if (bottomRef.current) observer.observe(bottomRef.current);
    if (listRef.current) observer.observe(listRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [listOpen]);

  const entriesBySlug = useMemo(
    () => new Map(entries.map((entry) => [entry.slug, entry])),
    [entries],
  );
  const results = useMemo(
    () =>
      sortEntries(
        entries.filter((entry) => matchesFilters(entry, filters)),
        filters.sort,
      ),
    [entries, filters],
  );

  // Drop a selection that the current filters hide.
  useEffect(() => {
    if (!selection) return;
    const visible = new Set(results.map((entry) => entry.slug));
    if (selection.type === "business" && !visible.has(selection.slug))
      setSelection(null);
    if (selection.type === "group") {
      const remaining = selection.slugs.filter((slug) => visible.has(slug));
      if (remaining.length !== selection.slugs.length) {
        setSelection(
          remaining.length > 0 ? { ...selection, slugs: remaining } : null,
        );
      }
    }
  }, [results, selection]);

  const categoryCounts = useMemo(() => {
    const withoutCategory = entries.filter((entry) =>
      matchesFilters(entry, { ...filters, category: "all" }),
    );
    const counts: Record<CategoryFilter, number> = {
      all: withoutCategory.length,
      startup: 0,
      smb: 0,
      storefront: 0,
      large: 0,
    };
    for (const entry of withoutCategory) {
      counts[entry.category] += 1;
      if (entry.storefront) counts.storefront += 1;
    }
    return counts;
  }, [entries, filters]);

  /** How many results each founder country would have, with every other filter kept. */
  const originCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      if (!matchesFilters(entry, { ...filters, country: "" })) continue;
      for (const code of entry.countries)
        counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [entries, filters]);

  const ycCount = useMemo(
    () =>
      entries.filter((entry) =>
        matchesFilters(entry, { ...filters, program: "Y Combinator" }),
      ).length,
    [entries, filters],
  );

  const options = useMemo(() => {
    const industries = Array.from(
      new Set(entries.flatMap((entry) => entry.industries)),
    )
      .map((id) => ({ value: id, label: industryLabel(id) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    const countries = Array.from(
      new Set(entries.flatMap((entry) => entry.countries)),
    )
      .map((code) => ({
        value: code,
        label: `${countryFlag(code)} ${countryName(code)}`,
      }))
      .sort((a, b) =>
        a.label
          .slice(a.label.indexOf(" ") + 1)
          .localeCompare(b.label.slice(b.label.indexOf(" ") + 1)),
      );
    const usedStages = new Set(
      entries.map((entry) => entry.stage).filter(Boolean),
    );
    const stages = STAGES.filter((stage) => usedStages.has(stage)).map(
      (stage) => ({ value: stage, label: STAGE_LABELS[stage] }),
    );
    const present = new Set<string>(
      entries.flatMap((entry) => entry.countries),
    );
    const languages = LANGUAGES.filter((language) =>
      language.countries.some((code) => present.has(code)),
    ).map((language) => ({ value: language.id, label: language.label }));
    return {
      industries,
      countries,
      languages,
      stages,
      places: buildPlaceOptions(entries),
    };
  }, [entries]);

  const reset = useCallback(
    () => setFilters((current) => ({ ...EMPTY_FILTERS, sort: current.sort })),
    [],
  );

  const locate = useCallback((slug: string) => {
    setSelection({ type: "business", slug, focus: true });
  }, []);

  const selectFromMap = useCallback((next: MapSelection) => {
    setSelection(next);
    if (next?.type === "business") {
      for (const layout of ["rail", "list"]) {
        document.getElementById(`card-${layout}-${next.slug}`)?.scrollIntoView({
          block: "nearest",
          inline: "center",
          behavior: "smooth",
        });
      }
    }
  }, []);

  const selectedSlug = selection?.type === "business" ? selection.slug : null;

  return (
    <section
      aria-label="Directory map"
      className="relative h-[100dvh] min-h-[36rem] w-full overflow-hidden map-space"
    >
      <div className="absolute inset-0">
        <DirectoryMap
          entries={results}
          selection={selection}
          highlightedSlug={hovered}
          onSelect={selectFromMap}
          base={base}
          provider={mapProvider}
          insets={insets}
        />
      </div>

      {/* Top: app bar + filters */}
      <div
        ref={topRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-30 space-y-2 p-3"
      >
        <div className="floating pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-2.5 md:flex-nowrap">
          <Brand />
          <label className="order-last w-full md:order-none md:ml-2 md:max-w-md md:flex-1">
            <span className="sr-only">Search the directory</span>
            <span className="relative block">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={filters.q}
                onChange={(event) =>
                  setFilters({ ...filters, q: event.target.value })
                }
                placeholder="Search companies, cities, sectors…"
                maxLength={120}
                className="h-10 w-full rounded-xl border-0 bg-paper pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </span>
          </label>
          <div className="ml-auto flex items-center gap-1.5">
            <nav
              aria-label="Main"
              className="hidden items-center rounded-xl bg-paper p-1 text-sm sm:flex"
            >
              <span
                className="rounded-lg bg-ink px-3 py-1.5 font-medium text-on-ink"
                aria-current="page"
              >
                Companies
              </span>
              <Link
                href="/jobs"
                className="rounded-lg px-3 py-1.5 font-medium text-ink-soft no-underline hover:text-ink"
              >
                Jobs
              </Link>
            </nav>
            <Link
              href="/suggest"
              className="btn whitespace-nowrap border border-ink bg-surface text-ink hover:bg-ink hover:text-on-ink"
            >
              <span>
                Add<span className="hidden lg:inline"> your company</span>
              </span>
            </Link>
            <ThemeToggle />
            <Link
              href="/about"
              className="grid h-9 w-9 place-items-center rounded-full text-ink-soft no-underline hover:bg-paper hover:text-ink"
              aria-label="How it works"
              title="How it works"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="7" />
                <path d="M9 8v4.5M9 5.6v.1" strokeLinecap="round" />
              </svg>
            </Link>
          </div>
        </div>
        <div className="pointer-events-auto">
          <FilterChips
            filters={filters}
            onChange={setFilters}
            onReset={reset}
            industries={options.industries}
            countries={options.countries}
            languages={options.languages}
            stages={options.stages}
            places={options.places}
            categoryCounts={categoryCounts}
            ycCount={ycCount}
          />
        </div>
      </div>

      <SelectionPanel
        selection={selection}
        entriesBySlug={entriesBySlug}
        onSelect={selectFromMap}
        top={insets.top + 8}
      />

      {/* Empty states */}
      {results.length === 0 && (
        <div className="absolute inset-x-3 top-1/2 z-20 mx-auto max-w-md -translate-y-1/2">
          <NoResults directoryEmpty={entries.length === 0} onReset={reset} />
        </div>
      )}

      {/* List view */}
      {listOpen && (
        <aside
          ref={listRef}
          aria-label="Business list"
          className="floating absolute bottom-3 left-3 right-3 z-20 flex flex-col overflow-hidden md:right-auto md:w-[26rem]"
          style={{ top: insets.top + 8 }}
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm" aria-live="polite">
              <strong>
                {results.length.toLocaleString()}{" "}
                {results.length === 1 ? "business" : "businesses"}
              </strong>
              <span className="text-ink-muted">
                {" "}
                · {SORT_LABEL[filters.sort]}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setListOpen(false)}
              className="chip !h-8 !shadow-none"
            >
              <MapIcon /> Map view
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-paper/60 p-3">
            {results.map((entry) => (
              <CompanyCard
                key={entry.slug}
                entry={entry}
                layout="list"
                selected={selectedSlug === entry.slug}
                onLocate={() => locate(entry.slug)}
                onHover={setHovered}
              />
            ))}
            <SuggestCard />
          </div>
        </aside>
      )}

      {/* Bottom rail */}
      <div
        ref={bottomRef}
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-3 ${listOpen ? "invisible" : ""}`}
        aria-hidden={listOpen}
      >
        <div className="pointer-events-auto mb-2 flex items-center gap-2 px-3">
          <p
            className="floating !rounded-full px-3.5 py-1.5 text-sm"
            aria-live="polite"
          >
            <strong>
              {results.length.toLocaleString()}{" "}
              {results.length === 1 ? "business" : "businesses"}
            </strong>
            <span className="text-ink-muted">
              {" "}
              · {SORT_LABEL[filters.sort]}
            </span>
          </p>
          <button
            type="button"
            onClick={() => setListOpen(true)}
            className="chip"
          >
            <ListIcon /> List view
          </button>
          <OriginStrip
            counts={originCounts}
            active={filters.country}
            onPick={(code) =>
              setFilters({
                ...filters,
                country: filters.country === code ? "" : code,
              })
            }
          />
        </div>
        <div
          className="no-scrollbar pointer-events-auto flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 pb-1"
          tabIndex={-1}
        >
          {results.map((entry) => (
            <CompanyCard
              key={entry.slug}
              entry={entry}
              selected={selectedSlug === entry.slug}
              onLocate={() => locate(entry.slug)}
              onHover={setHovered}
            />
          ))}
          {results.length > 0 && <SuggestCard rail />}
        </div>
      </div>
    </section>
  );
}

function SuggestCard({ rail = false }: { rail?: boolean }) {
  return (
    <div
      className={`flex flex-col justify-between rounded-2xl bg-aurora p-4 text-white shadow-glow ${rail ? "w-[19rem] shrink-0 snap-start" : ""}`}
    >
      <div>
        <p className="text-base font-bold">Know one we&apos;re missing?</p>
        <p className="mt-1.5 text-sm text-white/85">
          This is a growing, source-backed collection, not a complete list. Send
          a business with a public link and we&apos;ll review it.
        </p>
      </div>
      <Link
        href="/suggest"
        className="btn mt-3 self-start bg-white text-[#2E2A8C] hover:bg-white/90"
      >
        Suggest a business
      </Link>
    </div>
  );
}

function NoResults({
  directoryEmpty,
  onReset,
}: {
  directoryEmpty: boolean;
  onReset: () => void;
}) {
  if (directoryEmpty) {
    return (
      <div className="floating space-y-3 p-6 text-center">
        <h2 className="text-xl font-bold">
          The directory is just getting started
        </h2>
        <p className="text-sm text-ink-soft">
          Businesses are added one at a time, after a public source confirms the
          founder or owner connection.
        </p>
        <Link href="/suggest" className="btn-primary">
          Suggest the first business
        </Link>
      </div>
    );
  }
  return (
    <div className="floating space-y-3 p-6 text-center">
      <h2 className="text-xl font-bold">No businesses match these filters</h2>
      <p className="text-sm text-ink-soft">
        Try another location or sector, or clear some filters. A business you
        know may simply not be listed yet.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={onReset} className="btn-primary">
          Clear filters
        </button>
        <Link href="/suggest" className="btn-secondary">
          Suggest a business
        </Link>
      </div>
    </div>
  );
}

function ListIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="M2 3.5h10M2 7h10M2 10.5h10" strokeLinecap="round" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path
        d="M1.5 3l3.5-1.5 4 1.5 3.5-1.5v9.5L9 12.5 5 11l-3.5 1.5z M5 1.5V11M9 3v9.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Quick filter by founder or owner country: one flag per country present, with live counts. */
function OriginStrip({
  counts,
  active,
  onPick,
}: {
  counts: [string, number][];
  active: string;
  onPick: (code: string) => void;
}) {
  if (counts.length === 0) return null;
  return (
    <div
      className="floating no-scrollbar ml-auto hidden max-w-[52vw] items-center gap-0.5 overflow-x-auto !rounded-full px-1.5 py-1 md:flex"
      role="group"
      aria-label="Filter by founder or owner country"
    >
      <span className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
        Roots
      </span>
      {counts.map(([code, count]) => {
        const on = active === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onPick(code)}
            aria-pressed={on}
            title={`${countryName(code as Parameters<typeof countryName>[0])}: ${count}`}
            className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-sm transition ${
              on ? "bg-ink text-on-ink" : "text-ink-soft hover:bg-paper"
            }`}
          >
            <span aria-hidden="true">
              {countryFlag(code as Parameters<typeof countryFlag>[0])}
            </span>
            <span className="text-xs font-semibold tabular-nums">{count}</span>
            <span className="sr-only">
              {countryName(code as Parameters<typeof countryName>[0])}
            </span>
          </button>
        );
      })}
    </div>
  );
}
