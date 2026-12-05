import { site } from "@/lib/site";

/**
 * A clearly labeled pointer to the tax and bookkeeping practice run by the team behind this directory.
 * It is not an endorsement by, or a claim about, any company listed here.
 */
export function HelpCard({ compact = false }: { compact?: boolean }) {
  const { partner } = site;
  return (
    <div className={`rounded-2xl bg-aurora text-white shadow-glow ${compact ? "space-y-3 p-5 text-sm" : "space-y-4 p-6 sm:p-8"}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">New to running a business in the US?</p>
      <p className={compact ? "text-base font-bold" : "text-2xl font-bold"}>
        <a href={withUtm(partner.url)} target="_blank" rel="noopener" className="text-white no-underline hover:underline">
          Books and taxes for E-2, L-1 and foreign-owned companies
        </a>
      </p>
      <ul className={`space-y-1.5 text-white/90 ${compact ? "" : "text-sm sm:columns-2 sm:gap-8"}`}>
        {(compact ? partner.services.slice(0, 3) : partner.services).map((item) => (
          <li key={item} className="flex gap-2 break-inside-avoid">
            <span aria-hidden="true">✓</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <a
        href={withUtm(partner.url, "contact")}
        target="_blank"
        rel="noopener"
        className="btn bg-white text-[#2E2A8C] no-underline hover:bg-white/90"
      >
        Talk to {partner.name}
      </a>
      <p className="text-xs text-white/75">
        {partner.name} is run by the team behind {site.name}. Listing on the map is free and never depends on being a client.
      </p>
    </div>
  );
}

/** Adds campaign tags so the practice can see visits that came from the directory. */
function withUtm(url: string, anchor?: string): string {
  try {
    const target = new URL(url);
    target.searchParams.set("utm_source", "turma-signal");
    target.searchParams.set("utm_medium", "referral");
    if (anchor) target.hash = anchor;
    return target.toString();
  } catch {
    return url;
  }
}
