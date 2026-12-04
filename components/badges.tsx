import { CATEGORY_INFO, type CategoryKey } from "@/lib/directory/categories";
import { countryName } from "@/lib/directory/countries";
import type { HiringStatus } from "@/lib/directory/schema";

export function CategoryBadge({ category, size = "sm" }: { category: CategoryKey; size?: "sm" | "md" }) {
  const info = CATEGORY_INFO[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset ${info.badgeClass} ${
        size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
      }`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${info.dotClass}`} />
      {info.label}
    </span>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-paper-deep px-2 py-0.5 text-xs text-ink-soft">{children}</span>
  );
}

export function CountryList({ codes }: { codes: string[] }) {
  if (codes.length === 0) return null;
  return <span>{codes.map(countryName).join(" · ")}</span>;
}

export function HiringBadge({ status, jobCount }: { status: HiringStatus; jobCount: number }) {
  if (jobCount > 0 || status === "hiring") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200">
        {jobCount > 0 ? `${jobCount} verified opening${jobCount === 1 ? "" : "s"}` : "Hiring"}
      </span>
    );
  }
  if (status === "not_hiring") {
    return <span className="text-xs text-ink-muted">No openings found when last checked</span>;
  }
  return <span className="text-xs text-ink-muted">Hiring status unknown</span>;
}
