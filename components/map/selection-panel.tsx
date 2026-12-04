"use client";

import Link from "next/link";
import { CategoryBadge, HiringBadge } from "@/components/badges";
import { Monogram, metaLine } from "@/components/company-card";
import { countryFlag, countryName } from "@/lib/directory/countries";
import type { DirectoryEntry } from "@/lib/directory/view";
import type { MapSelection } from "./types";

type Props = {
  selection: MapSelection;
  entriesBySlug: Map<string, DirectoryEntry>;
  onSelect: (selection: MapSelection) => void;
  top: number;
};

export function SelectionPanel({ selection, entriesBySlug, onSelect, top }: Props) {
  if (!selection) return null;

  if (selection.type === "group") {
    const entries = selection.slugs.map((slug) => entriesBySlug.get(slug)).filter(Boolean) as DirectoryEntry[];
    return (
      <PanelShell title={`${entries.length} businesses · ${selection.label}`} onClose={() => onSelect(null)} top={top}>
        <ul className="max-h-72 divide-y divide-line overflow-y-auto">
          {entries.map((entry) => (
            <li key={entry.slug}>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left hover:bg-paper"
                onClick={() => onSelect({ type: "business", slug: entry.slug })}
              >
                <Monogram name={entry.name} category={entry.displayCategory} logo={entry.logo} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{entry.name}</span>
                  <span className="block truncate text-xs text-ink-muted">{metaLine(entry)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PanelShell>
    );
  }

  const entry = entriesBySlug.get(selection.slug);
  if (!entry) return null;
  const place = entry.points.map((point) => `${point.city}, ${point.state}`).join(" · ");

  return (
    <PanelShell title={entry.name} onClose={() => onSelect(null)} top={top} entry={entry}>
      <div className="space-y-3 text-sm">
        <p className="text-ink-soft">{entry.summary}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-ink-muted">Location</dt>
          <dd>{place}</dd>
          <dt className="text-ink-muted">Founder/owner from</dt>
          <dd>{entry.countries.map((code) => `${countryFlag(code)} ${countryName(code)}`).join(", ")}</dd>
          <dt className="text-ink-muted">Jobs</dt>
          <dd>
            <HiringBadge status={entry.hiringStatus} jobCount={entry.jobCount} />
          </dd>
        </dl>
        <div className="flex gap-2">
          <Link href={`/businesses/${entry.slug}`} className="btn-primary flex-1">
            View profile
          </Link>
          {entry.website && (
            <a href={entry.website} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              Visit site
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </PanelShell>
  );
}

function PanelShell({
  title,
  onClose,
  children,
  top,
  entry
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  top: number;
  entry?: DirectoryEntry;
}) {
  return (
    <section
      aria-label={title}
      aria-live="polite"
      className="floating absolute inset-x-3 z-30 p-4 shadow-pop sm:inset-x-auto sm:right-16 sm:w-80"
      style={{ top }}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {entry && <Monogram name={entry.name} category={entry.displayCategory} logo={entry.logo} size={40} />}
          <div className="min-w-0">
            <h3 className="text-base font-bold leading-tight">{title}</h3>
            {entry && (
              <div className="mt-1">
                <CategoryBadge category={entry.displayCategory} />
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-1 -mt-1 rounded-full p-1.5 text-ink-muted hover:bg-paper hover:text-ink"
          aria-label="Close"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {children}
    </section>
  );
}
