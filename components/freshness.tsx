"use client";

import { useEffect, useState } from "react";
import { daysSince, formatDate, STALE_AFTER_DAYS } from "@/lib/directory/format";

/**
 * Pages are built ahead of time, so age is worked out in the visitor's browser
 * to keep "may be out of date" warnings accurate between deploys.
 */
export function CheckedOn({ date, label = "Last checked", staleAfterDays = STALE_AFTER_DAYS }: { date: string; label?: string; staleAfterDays?: number }) {
  const [age, setAge] = useState<number | null>(null);
  useEffect(() => setAge(daysSince(date)), [date]);
  const stale = age !== null && age > staleAfterDays;

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-ink-muted">
        {label} {formatDate(date)}
      </span>
      {stale && (
        <span className="rounded-full bg-store-50 px-2 py-0.5 text-xs font-medium text-store-700 ring-1 ring-inset ring-store-200">
          May be out of date
        </span>
      )}
    </span>
  );
}
