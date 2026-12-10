import { CATEGORY_INFO, displayCategory } from "@/lib/directory/categories";
import { countryName } from "@/lib/directory/countries";
import { industryLabel } from "@/lib/directory/industries";
import type { Business } from "@/lib/directory/schema";
import { stateName } from "@/lib/directory/us-states";
import { site } from "@/lib/site";

/** Absolute URL on this site, always with a trailing-slash-free path. */
export function abs(path = "/"): string {
  return path === "/" ? `${site.url}/` : `${site.url}${path}`;
}

export const ORG_ID = `${abs()}#organization`;
export const WEBSITE_ID = `${abs()}#website`;
export const PARTNER_ID = "https://www.compass360.tax/#organization";

/** The directory itself, published by the team behind Compass Accounting and Tax. */
export function siteGraph() {
  return [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: site.name,
      url: abs(),
      logo: abs("/icon.svg"),
      description: site.homeDescription,
      parentOrganization: { "@id": PARTNER_ID }
    },
    {
      "@type": "AccountingService",
      "@id": PARTNER_ID,
      name: site.partner.name,
      legalName: "TurmaFinTech LLC",
      url: site.partner.url,
      areaServed: { "@type": "Country", name: "United States" },
      availableLanguage: ["English", "Russian"]
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: site.name,
      url: abs(),
      inLanguage: "en-US",
      publisher: { "@id": ORG_ID }
    }
  ];
}

export function breadcrumbs(items: Array<[string, string]>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: abs(path)
    }))
  };
}

function originCountries(business: Business): string[] {
  return Array.from(new Set(business.connections.flatMap((connection) => connection.countries))).map(countryName);
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function fit(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[,;:.\s]+$/, "")}…`;
}

/** "10Web: AI Startup in Newark, DE" style title, under 60 characters before the site suffix is dropped. */
export function businessTitle(business: Business): string {
  const category = CATEGORY_INFO[displayCategory(business.category, business.storefront)].label;
  const kind = category === "Small & medium business" ? "Business" : category === "Store & local" ? "Local Business" : category;
  const place = business.locations[0];
  const where = place ? `${place.city}, ${place.state}` : "the US";
  const industry = industryLabel(business.industries[0]);
  const long = `${business.name}: ${industry} ${kind} in ${where}`;
  if (long.length <= 60) return long;
  const short = `${business.name}: ${kind} in ${where}`;
  return short.length <= 60 ? short : fit(business.name, 60);
}

/** Summary plus the sourced founder origin and US location, 120-160 characters where possible. */
export function businessDescription(business: Business): string {
  const countries = originCountries(business);
  const place = business.locations[0];
  const origin = countries.length ? ` Founders from ${joinList(countries.slice(0, 3))}` : "";
  const where = place ? `${origin ? "," : " Based"} in ${place.city}, ${stateName(place.state)}.` : origin ? "." : "";
  const base = `${business.summary.replace(/\s*$/, "")}${origin}${where}`;
  for (const tail of [" Founder details, locations and cited sources.", " See founders and cited sources.", " Sources cited."]) {
    if (`${base}${tail}`.length <= 160) return `${base}${tail}`;
  }
  return fit(base, 160);
}

export function businessJsonLd(business: Business, logo: string | null) {
  const path = `/businesses/${business.slug}`;
  const countries = originCountries(business);
  const founders = business.connections
    .filter((connection) => connection.role !== "founding-family")
    .map((connection) => ({ "@type": "Person", name: connection.person }));
  const kind = business.storefront ? "LocalBusiness" : "Organization";
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...siteGraph(),
      {
        "@type": "ProfilePage",
        "@id": `${abs(path)}#page`,
        url: abs(path),
        name: businessTitle(business),
        description: businessDescription(business),
        isPartOf: { "@id": WEBSITE_ID },
        dateModified: business.lastVerified,
        mainEntity: { "@id": `${abs(path)}#business` },
        citation: business.sources.map((source) => ({ "@type": "CreativeWork", name: source.title, url: source.url }))
      },
      {
        "@type": kind,
        "@id": `${abs(path)}#business`,
        name: business.name,
        ...(business.formerNames.length ? { alternateName: business.formerNames } : {}),
        description: business.description,
        ...(business.website ? { url: business.website, sameAs: [business.website] } : {}),
        ...(logo ? { logo: abs(logo) } : {}),
        ...(business.founded ? { foundingDate: String(business.founded) } : {}),
        ...(founders.length ? { founder: founders } : {}),
        ...(countries.length ? { keywords: `Founders from ${joinList(countries)}` } : {}),
        location: business.locations.map((location) => ({
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: location.city,
            addressRegion: location.state,
            addressCountry: "US"
          }
        }))
      },
      breadcrumbs([
        ["Directory", "/"],
        [business.name, path]
      ])
    ]
  };
}

/** Renders JSON-LD safely inside a script tag. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Per-page metadata: canonical URL plus matching Open Graph and Twitter fields. */
export function pageMeta(path: string, title: string, description: string, absoluteTitle = false) {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: abs(path) },
    openGraph: {
      url: abs(path),
      title,
      description,
      siteName: site.name,
      type: "website" as const,
      locale: "en_US",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "Turma Signal map of immigrant-founded businesses" }]
    },
    twitter: { card: "summary_large_image" as const, title, description, images: ["/og.png"] }
  };
}
