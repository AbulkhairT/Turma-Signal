import { HelpCard } from "@/components/help-card";
import Link from "next/link";
import { Explorer } from "@/components/explorer";
import { CATEGORY_INFO } from "@/lib/directory/categories";
import { getPublishedBusinesses, logoFor } from "@/lib/directory/data";
import { getBaseMapPaths } from "@/lib/directory/geo";
import { toEntry } from "@/lib/directory/view";
import { getMapProvider } from "@/lib/map-config";
import { site } from "@/lib/site";
import { abs, JsonLd, siteGraph, WEBSITE_ID } from "@/lib/seo";

export default function HomePage() {
  const entries = getPublishedBusinesses().map((business) => toEntry(business, logoFor(business.slug)));
  const base = getBaseMapPaths();

  const countryCount = new Set(entries.flatMap((entry) => entry.countries)).size;
  const stateCount = new Set(entries.flatMap((entry) => entry.points.map((point) => point.state))).size;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            ...siteGraph(),
            {
              "@type": "CollectionPage",
              "@id": `${abs()}#page`,
              url: abs(),
              name: site.homeTitle,
              description: site.homeDescription,
              isPartOf: { "@id": WEBSITE_ID },
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: entries.length,
                itemListElement: entries.map((entry, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: entry.name,
                  url: abs(`/businesses/${entry.slug}`)
                }))
              }
            }
          ]
        }}
      />
      <h1 className="sr-only">
        {site.name}: a map of immigrant-founded startups and businesses across the United States
      </h1>
      <Explorer entries={entries} base={base} mapProvider={getMapProvider()} />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <section className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-end">
          <div className="space-y-3">
            <p className="eyebrow">About the map</p>
            <h2 className="text-3xl font-bold sm:text-4xl">
              Businesses newcomers opened in the US, and companies from abroad that expanded here.
            </h2>
            <p className="max-w-2xl text-ink-soft">
              {site.name} is a growing, hand-reviewed directory of startups, small and medium businesses and local shops
              whose founders or owners came to the US from abroad, plus foreign companies that opened a US arm. It started
              with founders from the former Soviet republics and now covers every country. Every listing cites the public
              sources for its founder or owner connection.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            <Stat value={entries.length} label="listed businesses" />
            <Stat value={countryCount} label="countries of origin" />
            <Stat value={stateCount} label="US states" />
          </dl>
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4" aria-label="Business categories">
          {(["startup", "smb", "storefront", "large"] as const).map((key) => (
            <div key={key} className="card p-5">
              <p className="flex items-center gap-2 font-bold">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${CATEGORY_INFO[key].dotClass}`} />
                {CATEGORY_INFO[key].pluralLabel}
              </p>
              <p className="mt-2 text-sm text-ink-soft">{CATEGORY_INFO[key].definition}</p>
            </div>
          ))}
        </section>

        <section className="mt-6">
          <HelpCard />
        </section>

        <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-aurora p-6 text-white shadow-glow sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-xl font-bold">Know a business that belongs here?</p>
            <p className="text-sm text-white/85">
              Send it with a public link that shows the founder or owner connection. Every suggestion is reviewed before it
              appears.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href="/list" className="btn bg-white text-[#2E2A8C] hover:bg-white/90">List your company</Link>
            <Link href="/suggest" className="btn border border-white/60 text-white hover:bg-white/10">Suggest one</Link>
          </div>
        </section>
      </div>
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="card px-4 py-4">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block text-3xl font-bold tabular-nums">{value}</span>
        <span className="text-xs text-ink-muted">{label}</span>
      </dd>
    </div>
  );
}
