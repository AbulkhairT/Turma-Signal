import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryBadge, Tag } from "@/components/badges";
import { HelpCard } from "@/components/help-card";
import { InterestForm } from "@/components/forms/interest-form";
import { CheckedOn } from "@/components/freshness";
import { CATEGORY_INFO, displayCategory } from "@/lib/directory/categories";
import { countryFlag, countryName } from "@/lib/directory/countries";
import { Monogram } from "@/components/company-card";
import { getPublishedBusiness, getPublishedBusinesses, logoFor } from "@/lib/directory/data";
import { formatDate, hostname } from "@/lib/directory/format";
import { industryLabel } from "@/lib/directory/industries";
import { STAGE_LABELS, WORK_ARRANGEMENT_LABELS, FOREIGN_TIE_LABELS } from "@/lib/directory/schema";
import { stateName } from "@/lib/directory/us-states";
import { businessDescription, businessJsonLd, businessTitle, JsonLd, pageMeta } from "@/lib/seo";
import { getTurnstileSiteKey, isSubmissionStorageConfigured } from "@/lib/submissions/config";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedBusinesses().map((business) => ({ slug: business.slug }));
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const business = getPublishedBusiness(slug);
  if (!business) return {};
  const meta = pageMeta(`/businesses/${business.slug}`, businessTitle(business), businessDescription(business), true);
  return { ...meta, openGraph: { ...meta.openGraph, type: "profile" as const } };

}

const ROLE_LABELS = { founder: "Founder", "co-founder": "Co-founder", owner: "Owner", "co-owner": "Co-owner", "founding-family": "Founding family" } as const;
const SUPPORT_LABELS = {
  existence: "Business",
  connection: "Founder/owner connection",
  location: "Location",
  category: "Category",
  hiring: "Hiring",
  ties: "Ties abroad"
} as const;

export default async function BusinessPage({ params }: PageProps) {
  const { slug } = await params;
  const business = getPublishedBusiness(slug);
  if (!business) notFound();

  const category = displayCategory(business.category, business.storefront);
  const sourcesById = new Map(business.sources.map((source) => [source.id, source]));
  const contact = business.publicContact;
  const hasContact = Boolean(business.website || contact.email || contact.phone || contact.contactUrl || contact.careersUrl);
  const countries = Array.from(new Set(business.connections.flatMap((connection) => connection.countries)));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <JsonLd data={businessJsonLd(business, logoFor(business.slug))} />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm">
        <Link href="/" className="text-ink-soft">← Back to the directory</Link>
      </nav>

      <header className="space-y-4 border-b border-line pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={category} size="md" />
          {business.storefront && <CategoryBadge category="smb" size="md" />}
          {business.programs.map((program) => (
            <span key={program} className="rounded-full bg-[#FF6600]/10 px-3 py-1 text-sm font-semibold text-[#C24E00]">
              {program}
            </span>
          ))}
          {business.industries.map((industry) => (
            <Tag key={industry}>{industryLabel(industry)}</Tag>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Monogram name={business.name} category={category} logo={logoFor(business.slug)} size={64} />
          <h1 className="text-4xl font-bold sm:text-5xl">{business.name}</h1>
        </div>
        {business.formerNames.length > 0 && (
          <p className="text-sm text-ink-muted">Also known as {business.formerNames.join(", ")}</p>
        )}
        <p className="max-w-3xl text-lg text-ink-soft">{business.summary}</p>
        <p className="text-sm">
          <CheckedOn date={business.lastVerified} label="Listing last verified" staleAfterDays={365} />
        </p>
      </header>

      <div className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-10">
          <section aria-labelledby="about-heading" className="space-y-3">
            <h2 id="about-heading" className="text-2xl font-bold">About</h2>
            <p className="text-ink-soft">{business.description}</p>
            <p className="text-sm text-ink-muted">
              <strong className="font-medium text-ink">{CATEGORY_INFO[category].label}:</strong> {CATEGORY_INFO[category].definition}
            </p>
          </section>

          {business.foreignTies.length > 0 && (
            <section aria-labelledby="ties-heading" className="space-y-4">
              <div>
                <h2 id="ties-heading" className="text-2xl font-bold">Ties abroad</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Company-level facts from the cited sources. We never record anyone&apos;s visa or citizenship.
                </p>
              </div>
              <ul className="space-y-3">
                {business.foreignTies.map((tie) => (
                  <li key={tie.type} className="card p-4">
                    <p className="font-medium">{FOREIGN_TIE_LABELS[tie.type]}</p>
                    <p className="mt-1 text-sm text-ink-soft">{tie.note}</p>
                    <p className="mt-2 text-xs text-ink-muted">
                      Source:{" "}
                      {tie.sourceIds.map((id, index) => {
                        const source = sourcesById.get(id);
                        return source ? (
                          <span key={id}>
                            {index > 0 && ", "}
                            <a href={source.url} target="_blank" rel="noopener noreferrer">
                              {source.publisher ?? hostname(source.url)}
                            </a>
                          </span>
                        ) : null;
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="connection-heading" className="space-y-4">
            <div>
              <h2 id="connection-heading" className="text-2xl font-bold">Founder & owner connection</h2>
              <p className="mt-1 text-sm text-ink-muted">
                {business.submittedByFounder
                  ? `Founder-listed: the founder or owner listed this company on ${business.submittedByFounder.date} and stated where they come from.`
                  : "Listed only as stated by the cited public sources. We never infer anyone\u2019s origin from a name or language."}
              </p>
            </div>
            <ul className="space-y-3">
              {business.connections.map((connection) => (
                <li key={connection.person} className="card p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium">
                      {connection.person} <span className="font-normal text-ink-muted">· {ROLE_LABELS[connection.role]}</span>
                    </p>
                    <p className="text-sm font-medium">{connection.countries.map(countryName).join(", ")}</p>
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">{connection.basis}</p>
                  <p className="mt-2 text-xs text-ink-muted">
                    Source{connection.sourceIds.length > 1 ? "s" : ""}:{" "}
                    {connection.sourceIds.map((id, index) => {
                      const source = sourcesById.get(id);
                      return source ? (
                        <span key={id}>
                          {index > 0 && ", "}
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            {source.publisher ?? hostname(source.url)}
                          </a>
                        </span>
                      ) : null;
                    })}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="jobs-heading" className="space-y-4">
            <div>
              <h2 id="jobs-heading" className="text-2xl font-bold">Jobs</h2>
              <p className="mt-1 text-sm">
                {business.hiring.status === "unknown" && business.jobs.length === 0 && (
                  <span className="text-ink-muted">
                    Hiring status unknown: we haven&apos;t confirmed whether {business.name} has open roles.
                    {contact.careersUrl && <> Check the company&apos;s own careers page for current openings.</>}
                  </span>
                )}
                {business.hiring.status === "not_hiring" && business.hiring.checkedOn && (
                  <span className="text-ink-muted">
                    No openings were listed when we checked on {formatDate(business.hiring.checkedOn)}.
                  </span>
                )}
                {business.hiring.note && <span className="block text-ink-muted">{business.hiring.note}</span>}
              </p>
            </div>

            {business.jobs.length > 0 && (
              <ul className="space-y-3">
                {business.jobs.map((job) => (
                  <li key={job.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <p className="font-medium">{job.title}</p>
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

            <div className="card p-5 sm:p-6">
              <h3 className="text-xl font-bold">
                {business.jobs.length > 0 ? "Don't see the right role?" : "Express interest"}
              </h3>
              <p className="mb-5 mt-1 text-sm text-ink-soft">
                {business.jobs.length > 0
                  ? `Tell ${business.name} what you'd like to work on, even if it isn't listed.`
                  : `There are no verified openings listed for ${business.name}. You can still let them know you'd like to work with them.`}
              </p>
              <InterestForm
                businessSlug={business.slug}
                businessName={business.name}
                enabled={isSubmissionStorageConfigured()}
                turnstileSiteKey={getTurnstileSiteKey()}
              />
            </div>
          </section>

          <section aria-labelledby="sources-heading" className="space-y-3">
            <h2 id="sources-heading" className="text-2xl font-bold">Sources</h2>
            <ol className="space-y-2 text-sm">
              {business.sources.map((source) => (
                <li key={source.id} className="rounded-xl border border-line bg-surface p-3">
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium">
                    {source.title}
                  </a>
                  <p className="mt-1 text-xs text-ink-muted">
                    {source.publisher ?? hostname(source.url)} · accessed {formatDate(source.accessed)} · supports{" "}
                    {source.supports.map((support) => SUPPORT_LABELS[support]).join(", ").toLowerCase()}
                  </p>
                  {source.note && <p className="mt-1 text-xs text-ink-soft">{source.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-4 p-5 text-sm">
            <div>
              <p className="eyebrow mb-1">Location</p>
              <ul className="space-y-1">
                {business.locations.map((location) => (
                  <li key={`${location.city}-${location.label ?? ""}`}>
                    {location.label && <span className="text-ink-muted">{location.label}: </span>}
                    {location.address ?? `${location.city}, ${stateName(location.state)}`}
                  </li>
                ))}
              </ul>
              <Link href={`/?selected=${business.slug}`} className="mt-2 inline-block">View on map</Link>
            </div>
            <div>
              <p className="eyebrow mb-1">Founder/owner from</p>
              <p>{countries.map((code) => `${countryFlag(code)} ${countryName(code)}`).join(", ")}</p>
            </div>
            {business.stage && (
              <div>
                <p className="eyebrow mb-1">Stage</p>
                <p>{STAGE_LABELS[business.stage]}</p>
              </div>
            )}
            {business.founded && (
              <div>
                <p className="eyebrow mb-1">Founded</p>
                <p>{business.founded}</p>
              </div>
            )}
            {business.workArrangements.length > 0 && (
              <div>
                <p className="eyebrow mb-1">Work</p>
                <p>{business.workArrangements.map((value) => WORK_ARRANGEMENT_LABELS[value]).join(", ")}</p>
              </div>
            )}
          </div>

          <HelpCard compact />

          <div className="card space-y-3 p-5 text-sm">
            <p className="eyebrow">Contact the company</p>
            {hasContact ? (
              <ul className="space-y-2">
                {business.website && (
                  <li>
                    <a href={business.website} target="_blank" rel="noopener noreferrer">{hostname(business.website)}</a>
                  </li>
                )}
                {contact.contactUrl && (
                  <li>
                    <a href={contact.contactUrl} target="_blank" rel="noopener noreferrer">Contact page</a>
                  </li>
                )}
                {contact.email && (
                  <li>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </li>
                )}
                {contact.phone && (
                  <li>
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
                  </li>
                )}
                {contact.careersUrl && (
                  <li>
                    <a href={contact.careersUrl} target="_blank" rel="noopener noreferrer">Careers page</a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-ink-muted">No public business contact is on file.</p>
            )}
            <p className="text-xs text-ink-muted">
              We only list channels the business publishes for the public. We never show personal phone numbers or emails.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-line-strong p-5 text-sm">
            <p className="font-medium">See something wrong?</p>
            <p className="mt-1 text-ink-soft">Corrections are reviewed against public sources.</p>
            <Link href={`/suggest?kind=correction&business=${business.slug}`} className="btn-secondary mt-3">
              Report incorrect information
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
