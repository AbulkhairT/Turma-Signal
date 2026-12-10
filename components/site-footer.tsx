import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-md space-y-2 text-ink-soft">
          <p className="text-base font-bold text-ink">{site.name}</p>
          <p>
            A growing directory run by the team behind{" "}
            <a href={site.partner.url} className="font-semibold text-ink">{site.partner.name}</a>, a bilingual
            (English and Russian) tax preparation and bookkeeping practice. Every listing cites public sources for its
            founder or owner connection; listing is free and does not imply endorsement by or affiliation with any
            listed company.
          </p>
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Directory</p>
          <ul className="space-y-1">
            <li><Link href="/">Explore the map</Link></li>
            <li><Link href="/jobs">Verified jobs</Link></li>
            <li><Link href="/list">List your company</Link></li>
            <li><Link href="/suggest">Suggest a business</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="eyebrow">Trust</p>
          <ul className="space-y-1">
            <li><Link href="/about">Categories & sourcing</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><a href={site.partner.url}>Compass Accounting and Tax</a></li>
            <li><Link href="/suggest?kind=correction">Report incorrect information</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
