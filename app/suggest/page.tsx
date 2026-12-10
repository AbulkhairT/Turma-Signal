import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SuggestForm } from "@/components/forms/suggest-form";
import { getPublishedBusinesses } from "@/lib/directory/data";
import { getTurnstileSiteKey, isSuggestionDeliveryConfigured } from "@/lib/submissions/config";

export const metadata: Metadata = pageMeta("/suggest", "Suggest a Business or a Correction", "Know an immigrant-founded startup or shop that belongs on the map? Suggest it with a public source, report incorrect details or request a removal.");

export default function SuggestPage() {
  const businesses = getPublishedBusinesses().map((business) => ({ slug: business.slug, name: business.name }));

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-6">
        <header className="space-y-3">
          <p className="eyebrow">Help the directory grow</p>
          <h1 className="text-4xl font-bold">Suggest a business or a correction</h1>
          <p className="text-ink-soft">
            The directory only lists a business when a public source confirms that a founder or owner came to the US from
            another country. A link is the most useful thing you can send.
          </p>
        </header>
        <div className="card p-5 sm:p-6">
          <SuggestForm businesses={businesses} enabled={isSuggestionDeliveryConfigured()} turnstileSiteKey={getTurnstileSiteKey()} />
        </div>
      </div>

      <aside className="space-y-4 text-sm lg:pt-28">
        <div className="card space-y-2 p-5">
          <p className="font-medium">What counts as a good source</p>
          <ul className="list-disc space-y-1 pl-5 text-ink-soft">
            <li>The company&apos;s own About or team page</li>
            <li>A news article or interview</li>
            <li>An official profile, award or accelerator listing</li>
          </ul>
        </div>
        <div className="card space-y-2 p-5">
          <p className="font-medium">What we won&apos;t list</p>
          <ul className="list-disc space-y-1 pl-5 text-ink-soft">
            <li>Anyone included because of their name, looks or language</li>
            <li>Home addresses or personal phone numbers</li>
            <li>Claims we can&apos;t confirm publicly</li>
          </ul>
          <p className="pt-1">
            <Link href="/about">How review works</Link>
          </p>
        </div>
      </aside>
    </div>
  );
}
