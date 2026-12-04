"use client";

import Link from "next/link";
import { CategoryBadge, CountryList, HiringBadge } from "@/components/badges";
import type { DirectoryEntry } from "@/lib/directory/view";
import type { MapSelection } from "./types";

type Props = {
  selection: MapSelection;
  entriesBySlug: Map<string, DirectoryEntry>;
  onSelect: (selection: MapSelection) => void;
};

export function SelectionPanel({ selection, entriesBySlug, onSelect }: Props) {
  if (!selection) return null;

  if (selection.type === "group") {
    const entries = selection.slugs.map((slug) => entriesBySlug.get(slug)).filter(Boolean) as DirectoryEntry[];
    return (
      <PanelShell title={`${entries.length} businesses · ${selection.label}`} onClose={() => onSelect(null)}>
        <ul className="max-h-64 divide-y divide-line overflow-y-auto">
          {entries.map((entry) => (
            <li key={entry.slug}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 py-2 text-left hover:bg-paper"
                onClick={() => onSelect({ type: "business", slug: entry.slug })}
              >
                <span className="font-medium">{entry.name}</span>
                <CategoryBadge category={entry.displayCategory} />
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
    <PanelShell title={entry.name} onClose={() => onSelect(null)}>
      <div className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={entry.displayCategory} />
          <HiringBadge status={entry.hiringStatus} jobCount={entry.jobCount} />
        </div>
        <p className="text-ink-soft">{entry.summary}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-ink-muted">Location</dt>
          <dd>{place}</dd>
          <dt className="text-ink-muted">Connection</dt>
          <dd>
            <CountryList codes={entry.countries} />
          </dd>
        </dl>
        <Link href={`/businesses/${entry.slug}`} className="btn-primary mt-1 w-full">
          View full profile
        </Link>
      </div>
    </PanelShell>
  );
}

function PanelShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      aria-live="polite"
      className="card absolute inset-x-3 bottom-3 z-10 p-4 shadow-pop sm:inset-x-auto sm:left-3 sm:w-80"
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-semibold leading-tight">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="-mr-1 -mt-1 rounded-full p-1.5 text-ink-muted hover:bg-paper-deep hover:text-ink"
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
