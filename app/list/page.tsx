import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { ListingForm } from "@/components/forms/listing-form";
import { getTurnstileSiteKey } from "@/lib/submissions/config";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta("/list", "List Your Company for Free", "Founders and owners who came to the US from abroad can add their startup, business or shop to the Turma Signal map for free. A city is enough.");

export default function ListPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-6">
        <header className="space-y-3">
          <p className="eyebrow">Free listing</p>
          <h1 className="text-4xl font-bold">List your company on the map</h1>
          <p className="text-ink-soft">
            For founders and owners who came to the US from another country: startups, small businesses, shops and
            restaurants, and foreign companies opening here. No address needed: a city or the state of your US company is
            enough. Your listing shows a &ldquo;Founder-submitted&rdquo; badge.
          </p>
        </header>
        <div className="card p-5 sm:p-6">
          <ListingForm turnstileSiteKey={getTurnstileSiteKey()} fallbackEmail={process.env.NEXT_PUBLIC_LISTINGS_EMAIL || null} />
        </div>
      </div>
      <aside className="space-y-4 text-sm text-ink-soft">
        <div className="card space-y-2 p-5">
          <p className="eyebrow">How it works</p>
          <p>We check each listing by hand, usually within a few days, and email you when it is live.</p>
          <p>
            Not your company? <Link href="/suggest">Suggest a business</Link> with a public source instead.
          </p>
        </div>
        <div className="card space-y-2 p-5">
          <p className="eyebrow">Who runs this</p>
          <p>
            {site.name} is powered by {site.partner.name}. Listing is free. By listing, you agree that {site.partner.name} may
            email you about its services; you can unsubscribe at any time.
          </p>
        </div>
      </aside>
    </div>
  );
}
