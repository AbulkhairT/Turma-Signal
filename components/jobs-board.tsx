"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CategoryBadge } from "@/components/badges";
import { CheckedOn } from "@/components/freshness";
import { WORK_ARRANGEMENT_LABELS, type WorkArrangement } from "@/lib/directory/schema";
import type { JobView } from "@/lib/directory/view";

export function JobsBoard({ jobs }: { jobs: JobView[] }) {
  const [query, setQuery] = useState("");
  const [arrangement, setArrangement] = useState<"" | WorkArrangement>("");

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return jobs.filter((job) => {
      if (arrangement && job.arrangement !== arrangement) return false;
      const haystack = `${job.title} ${job.businessName} ${job.location}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [jobs, query, arrangement]);

  if (jobs.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
        <label>
          <span className="sr-only">Search jobs</span>
          <input type="search" className="field" placeholder="Search role, company or location" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label>
          <span className="sr-only">Work arrangement</span>
          <select className="field" value={arrangement} onChange={(event) => setArrangement(event.target.value as "" | WorkArrangement)}>
            <option value="">Any work setup</option>
            {Object.entries(WORK_ARRANGEMENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-sm text-ink-soft" aria-live="polite">
        {filtered.length} of {jobs.length} verified opening{jobs.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="card p-6 text-sm text-ink-soft">
          No openings match.{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => { setQuery(""); setArrangement(""); }}>
            Clear the search
          </button>
          .
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((job) => (
            <li key={`${job.businessSlug}-${job.id}`} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="font-medium">{job.title}</p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                  <Link href={`/businesses/${job.businessSlug}`}>{job.businessName}</Link>
                  <CategoryBadge category={job.displayCategory} />
                </p>
                <p className="text-sm text-ink-soft">
                  {job.location} · {WORK_ARRANGEMENT_LABELS[job.arrangement]}
                </p>
                <p className="text-xs">
                  <CheckedOn date={job.lastChecked} /> ·{" "}
                  <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">source</a>
                </p>
              </div>
              <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-primary shrink-0">
                Apply on their site
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
