import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta(
  "/privacy",
  "Privacy Policy",
  "What Turma Signal stores when you browse, suggest a business or express interest in a company, who can see it, how long it is kept and how to remove it."
);

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3">
        <p className="eyebrow">Privacy</p>
        <h1 className="text-4xl font-bold">Privacy notice</h1>
        <p className="text-ink-soft">Plain-language summary of what {site.name} collects and why.</p>
      </header>

      <Section title="Browsing the directory">
        <p>
          You can browse without an account. The site sets no advertising or tracking cookies. Map tiles load from a map
          provider (OpenFreeMap by default), which receives your IP address as part of each request, as any website you visit
          would.
        </p>
      </Section>

      <Section title="When you express interest in a company">
        <p>
          We store the name, email, optional location and profile link, skills, preferred role and message you enter,
          plus the time you agreed to share them. They are stored in a private database that the public cannot read and
          that only {site.name} maintainers can access.
        </p>
        <p>
          A maintainer reviews each note and forwards it to the company through the company&apos;s public business contact.
          That company then holds a copy under its own policies. Nothing you send is published on this site.
        </p>
      </Section>

      <Section title="When you suggest a business or a correction">
        <p>
          We store the details and links you send, and your email if you give it, to review the suggestion. Your email is
          never published. Public facts about a business may be added to its listing once a source confirms them.
        </p>
      </Section>

      <Section title="Who runs this site and marketing contact">
        <p>
          {site.name} is powered by {site.partner.name}, a bookkeeping and tax practice. Being listed is free and never
          depends on becoming a client.
        </p>
        <p>
          {site.partner.name} contacts a person about its services only if that person ticked the separate, optional box
          on the suggestion form agreeing to it. We store that choice, the wording version and the time. You can withdraw
          it at any time by replying &ldquo;stop&rdquo; to any message or by writing to us; we then stop contacting you.
          Notes sent through &ldquo;Express interest&rdquo; are only forwarded to the company you chose and are never used
          for marketing.
        </p>
      </Section>

      <Section title="Spam protection">
        <p>
          To limit abuse, we keep a one-way hash of your IP address with each submission so we can rate-limit repeat
          senders. We don&apos;t store the IP address itself. Forms may also use Cloudflare Turnstile, which checks that
          a visitor is human.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          Expressions of interest are deleted 12 months after they&apos;re sent, and suggestions after 24 months, or sooner
          on request.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          To see, correct or delete what you sent,{" "}
          {site.privacyEmail ? (
            <>email <a href={`mailto:${site.privacyEmail}`}>{site.privacyEmail}</a></>
          ) : (
            <>
              use the &ldquo;Request removal&rdquo; option on the <Link href="/suggest?kind=removal">suggestion form</Link>
            </>
          )}{" "}
          and include the email address you used. If a listing names you and you&apos;d like it changed or removed, use the
          same route.
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="space-y-2 text-ink-soft">{children}</div>
    </section>
  );
}
