import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { CategoryBadge } from "@/components/badges";
import { CATEGORY_INFO } from "@/lib/directory/categories";
import { COUNTRIES } from "@/lib/directory/countries";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta("/about", "How Listings Are Sourced and Reviewed", "How Turma Signal sorts startups, small businesses and stores, what qualifies a listing, and how every founder connection is sourced and reviewed.");

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-12 px-4 py-10 sm:px-6">
      <header className="space-y-3">
        <p className="eyebrow">How it works</p>
        <h1 className="text-4xl font-bold">A directory you can check</h1>
        <p className="text-lg text-ink-soft">
          {site.name} maps US businesses founded or owned by immigrants. It began with founders from the former Soviet
          republics and now covers immigrant founders from any country. It is a growing, hand-reviewed collection, not a
          complete list, and every listing shows the public sources behind it. We record where a founder or owner comes
          from only when a source states it, and we never record visa types (such as E-2 or L-1) or anyone&apos;s
          immigration status. The language filter groups founders&apos; countries by languages widely spoken there; it
          says nothing about what any founder speaks.
        </p>
      </header>

      <section className="space-y-3" aria-labelledby="who-runs">
        <h2 id="who-runs" className="text-2xl font-bold">Who runs it</h2>
        <p className="text-ink-soft">
          {site.name} is powered by <a href={site.partner.url}>{site.partner.name}</a>, a bookkeeping and tax practice for founders who are new to the
          US. Listing is free and never depends on being a client. {site.partner.name} only contacts people who choose,
          on the suggestion form, to hear from it; that box is optional and separate from submitting a business.
        </p>
      </section>

      <section className="space-y-4" aria-labelledby="categories">
        <h2 id="categories" className="text-2xl font-bold">Categories</h2>
        <p className="text-ink-soft">
          Each business has exactly one primary category, plus up to five industry tags. Industry tags describe what a
          business does; they never change its category.
        </p>
        <dl className="space-y-3">
          {(["startup", "smb", "storefront"] as const).map((key) => (
            <div key={key} className="card p-4">
              <dt><CategoryBadge category={key} size="md" /></dt>
              <dd className="mt-2 text-sm text-ink-soft">{CATEGORY_INFO[key].definition}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-ink-muted">
          A new restaurant, shop or agency is a small business, not a startup. &ldquo;Stores &amp; local&rdquo; is a
          filter within small and medium businesses for places customers visit in person.
        </p>
      </section>

      <section className="space-y-3" aria-labelledby="inclusion">
        <h2 id="inclusion" className="text-2xl font-bold">Who is included</h2>
        <p className="text-ink-soft">
          A business is listed when at least one founder or owner is publicly described as being from, or born in, a
          country other than the United States, and the business operates in the United States. The directory began with
          the {COUNTRIES.filter((country) => country.region === "Post-Soviet").length} former Soviet republics and is
          now open to founders from any country. It focuses on newer arrivals and smaller companies: large, public or
          billion-dollar companies are not listed, nor are businesses established decades ago.
        </p>
        <p className="text-ink-soft">
          Where a source supports it, a listing also shows the company&apos;s ties abroad: founded abroad and expanded to
          the US, founder moved to the US to build it, or run from abroad through a US company. These describe the
          company, never anyone&apos;s visa or citizenship, which we do not record.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-ink-soft">
          <li>The connection must be stated by a public source: the company itself, a news outlet, an interview or an official profile.</li>
          <li>We never infer anyone&apos;s origin from their name, appearance or the language they speak.</li>
          <li>We only name people a source publicly identifies as a founder or owner, and we don&apos;t publish personal contact details or home addresses.</li>
          <li>Inclusion is not an endorsement, and listed companies are not affiliated with this site unless they say so.</li>
        </ul>
      </section>

      <section className="space-y-3" aria-labelledby="review">
        <h2 id="review" className="text-2xl font-bold">How listings are reviewed</h2>
        <ol className="list-decimal space-y-2 pl-5 text-ink-soft">
          <li>Someone suggests a business with public links, or a maintainer finds one.</li>
          <li>A maintainer checks each claim against the sources: that the business exists, where it operates, its category, and the founder or owner connection.</li>
          <li>The record is added to the directory&apos;s data with every source, what it supports and the date it was checked. Changes go through a reviewed pull request, so there is a full history of every edit.</li>
          <li>Each profile shows its &ldquo;last verified&rdquo; date. Corrections and removal requests go through the same review.</li>
        </ol>
      </section>

      <section className="space-y-3" aria-labelledby="jobs">
        <h2 id="jobs" className="text-2xl font-bold">Jobs and hiring status</h2>
        <p className="text-ink-soft">
          Openings are only shown after being confirmed on the employer&apos;s own listing, with a link to it and the date
          it was checked. Where we haven&apos;t confirmed anything, the profile says the hiring status is unknown rather than
          guessing. Visitors can still express interest in any company; those notes are reviewed and forwarded through the
          company&apos;s public contact, never published.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/suggest" className="btn-primary">Suggest a business</Link>
        <Link href="/privacy" className="btn-secondary">Read the privacy notice</Link>
      </div>
    </div>
  );
}
