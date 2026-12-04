"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import { US_STATES } from "@/lib/directory/us-states";
import { MARKETING_CONSENT_VERSION, SUGGESTION_CONSENT_VERSION } from "@/lib/submissions/schemas";
import { FormStatus, Honeypot, NotConnectedNotice, TextArea, TextField } from "./fields";
import { Turnstile } from "./turnstile";
import { useSubmit } from "./use-submit";

type Kind = "new_business" | "correction" | "removal";

type Props = {
  businesses: { slug: string; name: string }[];
  enabled: boolean;
  turnstileSiteKey: string | null;
};

const KINDS: { value: Kind; label: string; description: string }[] = [
  { value: "new_business", label: "Add a business", description: "Suggest a company that isn't listed yet." },
  { value: "correction", label: "Report incorrect information", description: "Something on a listing is wrong or out of date." },
  { value: "removal", label: "Request removal", description: "You own or represent a listed business, or a listing names you." }
];

export function SuggestForm({ businesses, enabled, turnstileSiteKey }: Props) {
  const [kind, setKind] = useState<Kind>("new_business");
  const [businessSlug, setBusinessSlug] = useState("");
  const [values, setValues] = useState({ businessName: "", website: "", city: "", state: "", details: "", sources: "", email: "" });
  const [relationship, setRelationship] = useState("");
  const [consent, setConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [phone, setPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const { state, setState, fieldErrors, submit } = useSubmit("/api/suggestions");

  // Pre-fill from links such as /suggest?kind=correction&business=veselka
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedKind = params.get("kind");
    if (requestedKind === "correction" || requestedKind === "removal" || requestedKind === "new_business") setKind(requestedKind);
    const requested = params.get("business");
    const match = businesses.find((business) => business.slug === requested);
    if (match) {
      setBusinessSlug(match.slug);
      setValues((current) => ({ ...current, businessName: match.name }));
      if (!requestedKind) setKind("correction");
    }
  }, [businesses]);

  const update = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  if (state.status === "success") {
    return (
      <div role="status" className="space-y-3 rounded-2xl border border-smb-200 bg-smb-50 p-6">
        <p className="text-xl font-bold text-smb-700">Thank you, it&apos;s in the review queue.</p>
        <p className="text-sm text-ink-soft">
          A maintainer checks every suggestion against public sources before anything changes on the site. If you left an
          email, we may write to you if we need more information.
        </p>
        <button
          type="button"
          className="text-sm underline decoration-line-strong underline-offset-4"
          onClick={() => {
            setValues({ businessName: "", website: "", city: "", state: "", details: "", sources: "", email: "" });
            setBusinessSlug("");
            setConsent(false);
            setState({ status: "idle" });
          }}
        >
          Send another
        </button>
      </div>
    );
  }

  const isNew = kind === "new_business";
  const submitting = state.status === "submitting";

  return (
    <form
      noValidate
      className="relative space-y-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!enabled) return;
        await submit({
          kind,
          businessSlug: isNew ? "" : businessSlug,
          businessName: kind === "removal" && !businessSlug ? "Data deletion request" : values.businessName,
          website: values.website,
          city: values.city,
          state: values.state,
          details: values.details,
          sourceUrls: values.sources
            .split(/\s+/)
            .map((line) => line.trim())
            .filter(Boolean),
          relationship: relationship || undefined,
          email: values.email,
          consent,
          consentVersion: SUGGESTION_CONSENT_VERSION,
          marketingConsent,
          marketingConsentVersion: marketingConsent ? MARKETING_CONSENT_VERSION : undefined,
          phone: marketingConsent ? phone : "",
          website_url: honeypot,
          turnstileToken: token ?? undefined
        });
      }}
    >
      {!enabled && <NotConnectedNotice what="your suggestion" />}

      <fieldset>
        <legend className="field-label">What would you like to do?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {KINDS.map((option) => (
            <label
              key={option.value}
              className={`cursor-pointer rounded-xl border p-3 text-sm transition ${
                kind === option.value ? "border-ink bg-surface ring-1 ring-ink" : "border-line-strong bg-surface hover:border-ink"
              }`}
            >
              <input type="radio" name="kind" value={option.value} checked={kind === option.value} onChange={() => setKind(option.value)} className="sr-only" />
              <span className="block font-medium">{option.label}</span>
              <span className="mt-1 block text-ink-muted">{option.description}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {isNew ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Business name" name="businessName" required maxLength={120} value={values.businessName} onChange={update("businessName")} error={fieldErrors.businessName} />
          <TextField label="Website" name="website" type="url" maxLength={300} placeholder="https://" value={values.website} onChange={update("website")} error={fieldErrors.website} />
          <TextField label="City" name="city" maxLength={80} value={values.city} onChange={update("city")} error={fieldErrors.city} />
          <div>
            <label htmlFor="suggest-state" className="field-label">State <span className="font-normal text-ink-muted">(optional)</span></label>
            <select id="suggest-state" className="field" value={values.state} onChange={update("state")}>
              <option value="">Choose a state</option>
              {Object.entries(US_STATES).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
            {fieldErrors.state && <p className="field-error">{fieldErrors.state}</p>}
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor="suggest-business" className="field-label">
            Which listing? {kind === "correction" && <span aria-hidden="true" className="text-store-700">*</span>}
          </label>
          <select
            id="suggest-business"
            className={`field ${fieldErrors.businessSlug ? "border-red-600" : ""}`}
            value={businessSlug}
            onChange={(event) => {
              const match = businesses.find((business) => business.slug === event.target.value);
              setBusinessSlug(event.target.value);
              setValues((current) => ({ ...current, businessName: match?.name ?? "" }));
            }}
          >
            <option value="">{kind === "removal" ? "Not about a listing: delete data I sent" : "Choose a listed business"}</option>
            {businesses.map((business) => (
              <option key={business.slug} value={business.slug}>{business.name}</option>
            ))}
          </select>
          {fieldErrors.businessSlug && <p className="field-error">{fieldErrors.businessSlug}</p>}
        </div>
      )}

      <TextArea
        label={isNew ? "Why does it belong here?" : kind === "correction" ? "What's wrong, and what is correct?" : "Tell us about the removal request"}
        name="details"
        required
        minLength={20}
        maxLength={3000}
        hint={
          isNew
            ? "Who founded or owns it, which country they're from, and what the business does. Please only share what a public source states."
            : kind === "removal"
              ? "To delete something you sent us, include the email address you used in the field below."
              : undefined
        }
        value={values.details}
        onChange={update("details")}
        error={fieldErrors.details}
      />

      <TextArea
        label="Public source links"
        name="sources"
        required={isNew}
        rows={3}
        placeholder={"https://…\nhttps://…"}
        hint="One per line. News articles, the company's own About page or official profiles work best. We don't list anyone based on a name alone."
        value={values.sources}
        onChange={update("sources")}
        error={fieldErrors.sourceUrls}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="suggest-relationship" className="field-label">Your connection <span className="font-normal text-ink-muted">(optional)</span></label>
          <select id="suggest-relationship" className="field" value={relationship} onChange={(event) => setRelationship(event.target.value)}>
            <option value="">Prefer not to say</option>
            <option value="owner">I own or founded it</option>
            <option value="employee">I work there</option>
            <option value="customer">I&apos;m a customer</option>
            <option value="other">Other</option>
          </select>
        </div>
        <TextField
          label="Your email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          hint={marketingConsent ? "Used to follow up and, as you agreed below, by Compass. Never published." : "Only used if we need to follow up. Never published."}
          value={values.email}
          onChange={update("email")}
          error={fieldErrors.email}
        />
      </div>

      <Honeypot value={honeypot} onChange={setHoneypot} />

      <label className="flex items-start gap-3 rounded-xl border border-line bg-paper p-4 text-sm">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4" />
        <span className="text-ink-soft">
          I agree that {site.name} may store this submission privately for review, and that only maintainers can see it.
          Public details about the business may be published if confirmed by a source; my email is never published.{" "}
          <Link href="/privacy">Privacy notice</Link>.
        </span>
      </label>
      {fieldErrors.consent && <p className="field-error">{fieldErrors.consent}</p>}

      <div className="space-y-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
        <p className="font-semibold text-ink">Optional: hear from {site.partner.name}</p>
        <p className="text-ink-soft">
          {site.name} is powered by {site.partner.name}, a bookkeeping and tax practice for founders new to the US. Ticking
          this box is not required to be listed and does not change how your business appears.
        </p>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(event) => setMarketingConsent(event.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span className="text-ink-soft">
            I agree that {site.partner.name} may contact me by email{phone ? " or phone" : ""} about its bookkeeping and tax
            services, using the details I give here. I can withdraw this at any time by replying &ldquo;stop&rdquo; or
            asking for removal.
          </span>
        </label>
        {marketingConsent && (
          <TextField
            label="Phone for a call back"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            hint="Optional. Leave empty if you only want email."
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            error={fieldErrors.phone}
          />
        )}
      </div>

      {turnstileSiteKey && enabled && <Turnstile siteKey={turnstileSiteKey} onToken={setToken} />}

      {state.status === "error" && <FormStatus message={state.message} />}

      <button type="submit" className="btn-primary" disabled={!enabled || submitting || !consent || (Boolean(turnstileSiteKey) && !token)}>
        {submitting ? "Sending…" : "Send for review"}
      </button>
    </form>
  );
}
