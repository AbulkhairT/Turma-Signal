"use client";

import Link from "next/link";
import { CategoryBadge, CountryList, HiringBadge, Tag } from "@/components/badges";
import { industryLabel } from "@/lib/directory/industries";
import type { DirectoryEntry } from "@/lib/directory/view";

type Props = {
  entry: DirectoryEntry;
  selected: boolean;
  onLocate: () => void;
  onHover: (slug: string | null) => void;
};

export function ResultCard({ entry, selected, onLocate, onHover }: Props) {
  const place = entry.points.map((point) => `${point.city}, ${point.state}`).join(" · ");
  const mappable = entry.points.some((point) => point.x !== null);

  return (
    <article
      id={`result-${entry.slug}`}
      onMouseEnter={() => onHover(entry.slug)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(entry.slug)}
      onBlur={() => onHover(null)}
      className={`card p-4 transition ${selected ? "border-ink ring-1 ring-ink" : "hover:border-line-strong"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="font-display text-lg font-semibold leading-snug">
            <Link href={`/businesses/${entry.slug}`} className="no-underline hover:underline">
              {entry.name}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted">{place}</p>
        </div>
        <CategoryBadge category={entry.displayCategory} />
      </div>

      <p className="mt-2 text-sm text-ink-soft">{entry.summary}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {entry.industries.map((industry) => (
          <Tag key={industry}>{industryLabel(industry)}</Tag>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3 text-xs">
        <span className="text-ink-soft">
          <span className="text-ink-muted">Founder/owner from </span>
          <CountryList codes={entry.countries} />
        </span>
        <HiringBadge status={entry.hiringStatus} jobCount={entry.jobCount} />
      </div>

      <div className="mt-3 flex gap-2">
        <Link href={`/businesses/${entry.slug}`} className="btn-secondary px-3 py-1.5 text-xs">
          Profile
        </Link>
        {mappable && (
          <button type="button" onClick={onLocate} className="btn-secondary px-3 py-1.5 text-xs" aria-label={`Show ${entry.name} on the map`}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8 14.5s5-4.6 5-8.5a5 5 0 10-10 0c0 3.9 5 8.5 5 8.5z" />
              <circle cx="8" cy="6" r="1.8" />
            </svg>
            Show on map
          </button>
        )}
      </div>
    </article>
  );
}
