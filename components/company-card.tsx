"use client";

import Link from "next/link";
import { CategoryBadge } from "@/components/badges";
import { CATEGORY_COLORS, CATEGORY_INFO } from "@/lib/directory/categories";
import { countryFlag, countryName } from "@/lib/directory/countries";
import { industryLabel } from "@/lib/directory/industries";
import { FOREIGN_TIE_LABELS, STAGE_LABELS } from "@/lib/directory/schema";
import type { DirectoryEntry } from "@/lib/directory/view";

type Props = {
  entry: DirectoryEntry;
  selected: boolean;
  onLocate: () => void;
  onHover: (slug: string | null) => void;
  layout?: "rail" | "list";
};

export function Monogram({
  name,
  category,
  logo = null,
  size = 44
}: {
  name: string;
  category: DirectoryEntry["displayCategory"];
  logo?: string | null;
  size?: number;
}) {
  if (logo) {
    return (
      <span
        aria-hidden="true"
        className="grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- small same-origin icon */}
        <img src={logo} alt="" width={size} height={size} className="h-[72%] w-[72%] object-contain" loading="lazy" />
      </span>
    );
  }
  const initials = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
  const color = CATEGORY_COLORS[category];
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-xl font-bold text-white"
      style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

export function metaLine(entry: DirectoryEntry): string {
  const parts: string[] = [];
  if (entry.stage) parts.push(STAGE_LABELS[entry.stage]);
  else parts.push(CATEGORY_INFO[entry.displayCategory].label);
  if (entry.industries[0]) parts.push(industryLabel(entry.industries[0]));
  return parts.join(" · ");
}

export function CompanyCard({ entry, selected, onLocate, onHover, layout = "rail" }: Props) {
  const place = entry.points[0] ? `${entry.points[0].city}, ${entry.points[0].state}` : "";
  const extraPlaces = entry.points.length > 1 ? ` +${entry.points.length - 1}` : "";

  return (
    <article
      id={`card-${layout}-${entry.slug}`}
      onMouseEnter={() => onHover(entry.slug)}
      onMouseLeave={() => onHover(null)}
      className={`flex flex-col rounded-2xl border bg-surface p-4 shadow-card transition ${
        layout === "rail" ? "w-[19rem] shrink-0 snap-start" : "w-full"
      } ${selected ? "border-accent ring-2 ring-accent/30" : "border-line/70 hover:border-line-strong"}`}
    >
      <button
        type="button"
        onClick={onLocate}
        onFocus={() => onHover(entry.slug)}
        onBlur={() => onHover(null)}
        className="flex-1 rounded-lg text-left"
        aria-label={`Show ${entry.name} on the map`}
      >
        <div className="flex items-center gap-3">
          <Monogram name={entry.name} category={entry.displayCategory} logo={entry.logo} />
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold leading-tight">{entry.name}</h3>
            <p className="truncate text-xs text-ink-muted">{metaLine(entry)}</p>
          </div>
        </div>
        <p className="mt-2.5 line-clamp-2 text-sm text-ink-soft">{entry.summary}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
          <span>
            {place}
            {extraPlaces}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {entry.countries.map((code) => (
              <span key={code} className="mr-1" title={countryName(code)}>
                <span aria-hidden="true">{countryFlag(code)}</span>{" "}
                <span className={entry.countries.length > 1 ? "sr-only" : ""}>{countryName(code)}</span>
              </span>
            ))}
          </span>
        </p>
      </button>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <CategoryBadge category={entry.displayCategory} />
          {entry.founderSubmitted && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-smb-50 px-2 py-0.5 text-xs font-semibold text-smb-700" title="Listed by the founder or owner">
              Founder-listed
            </span>
          )}
          {entry.ties.length > 0 && (
            <span
              className="shrink-0 whitespace-nowrap rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent"
              title={entry.ties.map((tie) => FOREIGN_TIE_LABELS[tie]).join(" · ")}
            >
              Abroad
            </span>
          )}
          {entry.programs.includes("Y Combinator") && (
            <span className="rounded-full bg-[#FF6600]/10 px-2 py-0.5 text-xs font-semibold text-[#C24E00]">YC</span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Link href={`/businesses/${entry.slug}`} className="btn-secondary px-3 py-1 text-xs">
            Profile
          </Link>
          {entry.website && (
            <a
              href={entry.website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-3 py-1 text-xs"
            >
              Visit site
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 2h6v6M10 2L3 9" />
              </svg>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
