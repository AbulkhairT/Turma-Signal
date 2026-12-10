import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { CategoryBadge } from "@/components/badges";
import { JobsBoard } from "@/components/jobs-board";
import { displayCategory } from "@/lib/directory/categories";
import { getPublishedBusinesses } from "@/lib/directory/data";
import { STALE_AFTER_DAYS } from "@/lib/directory/format";
import { toJobViews } from "@/lib/directory/view";

export const metadata: Metadata = pageMeta("/jobs", "Jobs at Immigrant-Founded US Companies", "Verified job openings at US startups and small businesses founded by immigrants, each linked to the company's own careers page and checked by hand.");

export default function JobsPage() {
  const businesses = getPublishedBusinesses();
  const jobs = toJobViews(businesses);
  const withoutListings = businesses.filter((business) => business.jobs.length === 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="space-y-3">
        <p className="eyebrow">Jobs</p>
        <h1 className="text-4xl font-bold">Verified openings</h1>
        <p className="text-ink-soft">
          Every opening here links to the employer&apos;s own listing and shows when we last checked it. Listings not
          re-checked in {STALE_AFTER_DAYS} days are marked as possibly out of date. Always apply on the company&apos;s site.
        </p>
      </header>

      <div className="mt-8">
        {jobs.length > 0 ? (
          <JobsBoard jobs={jobs} />
        ) : (
          <div className="card space-y-3 p-6">
            <h2 className="text-2xl font-bold">No verified openings yet</h2>
            <p className="text-sm text-ink-soft">
              We only list a job after confirming it on the employer&apos;s own careers page or job post, and we&apos;d rather
              show nothing than an opening that has already closed. Until listings are added, you can tell any company
              below that you&apos;d like to work with them.
            </p>
          </div>
        )}
      </div>

      {withoutListings.length > 0 && (
        <section className="mt-12 space-y-4" aria-labelledby="interest-heading">
          <div>
            <h2 id="interest-heading" className="text-2xl font-bold">Companies with no listed openings</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Their hiring status is unknown or no openings were found. Open a profile to send an expression of interest.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {withoutListings.map((business) => (
              <li key={business.slug} className="card flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <Link href={`/businesses/${business.slug}#jobs-heading`} className="font-medium">
                    {business.name}
                  </Link>
                  <p className="truncate text-xs text-ink-muted">
                    {business.locations[0]!.city}, {business.locations[0]!.state} ·{" "}
                    {business.hiring.status === "not_hiring" ? "No openings found" : "Hiring status unknown"}
                  </p>
                </div>
                <CategoryBadge category={displayCategory(business.category, business.storefront)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
