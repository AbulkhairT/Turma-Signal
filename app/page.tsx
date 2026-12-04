import Link from "next/link";
import { Explorer } from "@/components/explorer";
import { CATEGORY_INFO } from "@/lib/directory/categories";
import { getPublishedBusinesses } from "@/lib/directory/data";
import { getBaseMapPaths } from "@/lib/directory/geo";
import { toEntry } from "@/lib/directory/view";

export default function HomePage() {
  const entries = getPublishedBusinesses().map(toEntry);
  const base = getBaseMapPaths();
  const mapStyleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL || null;

  const countryCount = new Set(entries.flatMap((entry) => entry.countries)).size;
  const stateCount = new Set(entries.flatMap((entry) => entry.points.map((point) => point.state))).size;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section className="grid gap-6 py-8 md:grid-cols-[1.4fr_1fr] md:items-end md:py-12">
        <div className="space-y-4">
          <p className="eyebrow">A growing, source-backed directory</p>
          <h1 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">
            Businesses built by founders from Almaty to Kyiv, across the United States.
          </h1>
          <p className="max-w-2xl text-lg text-ink-soft">
            Explore startups, small and medium businesses and local shops whose founders or owners come from Kazakhstan,
            Uzbekistan, Ukraine and the other former Soviet republics. Find openings, or tell a company you&apos;d like to work
            with them.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-3 text-center md:text-left">
          <Stat value={entries.length} label="listed businesses" />
          <Stat value={countryCount} label="countries of origin" />
          <Stat value={stateCount} label="US states" />
        </dl>
      </section>

      <Explorer entries={entries} base={base} mapStyleUrl={mapStyleUrl} />

      <section className="mt-14 grid gap-4 md:grid-cols-3" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="sr-only">Business categories</h2>
        {(["startup", "smb", "storefront"] as const).map((key) => (
          <div key={key} className="card p-5">
            <p className="flex items-center gap-2 font-display text-lg font-semibold">
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${CATEGORY_INFO[key].dotClass}`} />
              {CATEGORY_INFO[key].pluralLabel}
            </p>
            <p className="mt-2 text-sm text-ink-soft">{CATEGORY_INFO[key].definition}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-ink p-6 text-paper sm:flex-row sm:items-center">
        <div className="space-y-1">
          <p className="font-display text-xl font-semibold">Know a business that belongs here?</p>
          <p className="text-sm text-paper/75">
            Send it with a public link that shows the founder or owner connection. Every suggestion is reviewed before it
            appears.
          </p>
        </div>
        <Link href="/suggest" className="btn bg-paper text-ink hover:bg-white">Suggest a business</Link>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white/60 px-3 py-3">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block font-display text-3xl font-semibold tabular-nums">{value}</span>
        <span className="text-xs text-ink-muted">{label}</span>
      </dd>
    </div>
  );
}
