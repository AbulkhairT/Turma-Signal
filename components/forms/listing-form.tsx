"use client";

import { useState } from "react";
import { COUNTRIES } from "@/lib/directory/countries";
import { INDUSTRIES } from "@/lib/directory/industries";
import { FOREIGN_TIE_LABELS, FOREIGN_TIE_TYPES, type ForeignTieType } from "@/lib/directory/schema";
import { LISTING_CONSENT_VERSION } from "@/lib/submissions/listing";
import { site } from "@/lib/site";
import { FormStatus, Honeypot, TextArea, TextField } from "./fields";
import { Turnstile } from "./turnstile";
import { useSubmit } from "./use-submit";

const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR".split(" ");

type Props = { turnstileSiteKey: string | null; fallbackEmail: string | null };

/** A founder or owner lists their own company. Their own statement is the source for where they come from. */
export function ListingForm({ turnstileSiteKey, fallbackEmail }: Props) {
  const { state, fieldErrors, submit } = useSubmit("/api/listings");
  const [form, setForm] = useState({
    companyName: "",
    website: "",
    category: "startup",
    industry: "software",
    summary: "",
    description: "",
    city: "",
    state: "",
    address: "",
    founded: "",
    founderName: "",
    founderRole: "founder",
    country: "",
    otherFounders: "",
    usSince: "",
    publicEmail: "",
    careersUrl: "",
    contactEmail: "",
    phone: ""
  });
  const [ties, setTies] = useState<ForeignTieType[]>([]);
  const [hiring, setHiring] = useState(false);
  const [publishConsent, setPublishConsent] = useState(false);
  const [compassEmailConsent, setCompassEmailConsent] = useState(false);
  const [compassPhoneConsent, setCompassPhoneConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [notConfigured, setNotConfigured] = useState(false);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const ok = await submit({
      ...form,
      ties,
      hiring,
      publishConsent,
      compassEmailConsent,
      compassPhoneConsent: compassPhoneConsent && Boolean(form.phone),
      consentVersion: LISTING_CONSENT_VERSION,
      website_url: honeypot,
      turnstileToken: token ?? undefined
    });
    if (!ok) setNotConfigured(false);
  }

  // The API answers 503 "not_configured" when no email delivery is set up; offer the visitor's own email app instead.
  const message = state.status === "error" ? state.message : "";
  const showEmailFallback = Boolean(fallbackEmail) && (notConfigured || message.includes("Online sending isn't set up"));

  if (state.status === "success") {
    return (
      <div className="rounded-2xl border border-smb-200 bg-smb-50 p-6 text-smb-700" role="status">
        <p className="text-lg font-bold">Thanks, your listing was sent.</p>
        <p className="mt-2 text-sm">
          We review each listing by hand, usually within a few days, and email you when it is live or if we have a question.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Honeypot value={honeypot} onChange={setHoneypot} />

      <fieldset className="space-y-4">
        <legend className="text-lg font-bold">Your company</legend>
        <TextField label="Company name" name="companyName" required value={form.companyName} onChange={set("companyName")} error={fieldErrors.companyName} />
        <TextField label="Website" name="website" type="url" required placeholder="https://" value={form.website} onChange={set("website")} error={fieldErrors.website} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Type" value={form.category} onChange={set("category")} options={[["startup", "Startup"], ["smb", "Small or medium business"], ["storefront", "Shop, restaurant or local service"]]} />
          <Select label="Sector" value={form.industry} onChange={set("industry")} options={INDUSTRIES.map((item) => [item.id, item.label])} />
        </div>
        <TextField label="One line about what you do" name="summary" required maxLength={200} value={form.summary} onChange={set("summary")} error={fieldErrors.summary} />
        <TextArea label="More detail" name="description" maxLength={1200} value={form.description} onChange={set("description")} error={fieldErrors.description} />
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem_8rem]">
          <TextField label="US city" name="city" value={form.city} onChange={set("city")} error={fieldErrors.city} hint="Leave empty if you only have a US company, not an office." />
          <Select label="State" required value={form.state} onChange={set("state")} options={[["", "Choose"], ...STATES.map((code) => [code, code])]} error={fieldErrors.state} />
          <TextField label="Founded" name="founded" inputMode="numeric" maxLength={4} value={form.founded} onChange={set("founded")} error={fieldErrors.founded} />
        </div>
        <TextField label="Office or shop address to show on the map" name="address" value={form.address} onChange={set("address")} hint="Only a business address you are happy to publish. Never a home address." />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-bold">You and your roots</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Your name" name="founderName" required autoComplete="name" value={form.founderName} onChange={set("founderName")} error={fieldErrors.founderName} />
          <Select label="Your role" value={form.founderRole} onChange={set("founderRole")} options={[["founder", "Founder"], ["co-founder", "Co-founder"], ["owner", "Owner"], ["co-owner", "Co-owner"]]} />
        </div>
        <Select
          label="Country you come from"
          required
          value={form.country}
          onChange={set("country")}
          options={[["", "Choose a country"], ...COUNTRIES.map((country) => [country.code, country.name])]}
          error={fieldErrors.country}
          hint="Shown on your listing. We never ask about visas or citizenship."
        />
        <TextField label="Other founders and where they come from" name="otherFounders" value={form.otherFounders} onChange={set("otherFounders")} />
        <div className="space-y-2">
          <p className="field-label">What fits your company? <span className="font-normal text-ink-muted">(optional)</span></p>
          {FOREIGN_TIE_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-3 text-sm text-ink-soft">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={ties.includes(type)}
                onChange={(event) => setTies((current) => (event.target.checked ? [...current, type] : current.filter((item) => item !== type)))}
              />
              {FOREIGN_TIE_LABELS[type]}
            </label>
          ))}
        </div>
        <TextField label="Year you came to the US or opened here" name="usSince" inputMode="numeric" maxLength={4} value={form.usSince} onChange={set("usSince")} error={fieldErrors.usSince} />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-bold">Contact</legend>
        <TextField label="Public business email (shown on the listing)" name="publicEmail" type="email" value={form.publicEmail} onChange={set("publicEmail")} error={fieldErrors.publicEmail} />
        <TextField label="Careers page" name="careersUrl" type="url" placeholder="https://" value={form.careersUrl} onChange={set("careersUrl")} error={fieldErrors.careersUrl} />
        <label className="flex items-center gap-3 text-sm text-ink-soft">
          <input type="checkbox" className="h-4 w-4" checked={hiring} onChange={(event) => setHiring(event.target.checked)} />
          We are hiring
        </label>
        <TextField
          label="Your email (private)"
          name="contactEmail"
          type="email"
          required
          autoComplete="email"
          value={form.contactEmail}
          onChange={set("contactEmail")}
          error={fieldErrors.contactEmail}
          hint="Used to confirm the listing and, as explained below, by Compass Accounting and Tax. Never published."
        />
        <TextField label="Phone (private)" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} error={fieldErrors.phone} />
      </fieldset>

      <div className="space-y-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
        <p className="font-semibold text-ink">Before you submit</p>
        <p className="text-ink-soft">
          {site.name} is free and is powered by <strong>{site.partner.name}</strong>, a bookkeeping and tax practice for
          founders who are new to the US.
        </p>
        <Consent checked={publishConsent} onChange={setPublishConsent} error={fieldErrors.publishConsent}>
          I am a founder or owner of this company, the details above are accurate, and they can be published on {site.name}.
        </Consent>
        <Consent checked={compassEmailConsent} onChange={setCompassEmailConsent} error={fieldErrors.compassEmailConsent}>
          I agree that {site.partner.name} may email me about its bookkeeping and tax services. I can unsubscribe at any time
          by replying &ldquo;stop&rdquo;.
        </Consent>
        <Consent checked={compassPhoneConsent} onChange={setCompassPhoneConsent} optional>
          Optional: {site.partner.name} may also call or text me at the phone number above.
        </Consent>
      </div>

      {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onToken={setToken} />}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={state.status === "submitting"}>
          {state.status === "submitting" ? "Sending…" : "Submit my listing"}
        </button>
        {showEmailFallback && fallbackEmail && (
          <a
            className="btn-secondary"
            href={mailtoLink(fallbackEmail, form, ties, hiring, compassPhoneConsent)}
            onClick={() => setNotConfigured(true)}
          >
            Send by email instead
          </a>
        )}
      </div>
      {message && <FormStatus message={message} />}
    </form>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  required,
  error,
  hint
}: {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  options: string[][];
  required?: boolean;
  error?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">
        {label} {required && <span aria-hidden="true" className="text-store-700">*</span>}
      </span>
      <select className={`field ${error ? "border-red-600" : ""}`} value={value} onChange={onChange} required={required} aria-invalid={Boolean(error)}>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
      {error && <span className="field-error block">{error}</span>}
    </label>
  );
}

function Consent({
  checked,
  onChange,
  children,
  optional,
  error
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
  optional?: boolean;
  error?: string;
}) {
  return (
    <div>
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-4 w-4" checked={checked} onChange={(event) => onChange(event.target.checked)} required={!optional} />
        <span className="text-ink-soft">{children}</span>
      </label>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

function mailtoLink(to: string, form: Record<string, string>, ties: string[], hiring: boolean, phoneConsent: boolean) {
  const lines = [
    `Company: ${form.companyName}`,
    `Website: ${form.website}`,
    `Type / sector: ${form.category} / ${form.industry}`,
    `What we do: ${form.summary}`,
    `Location: ${[form.address, form.city, form.state].filter(Boolean).join(", ")}`,
    `Founded: ${form.founded}`,
    `Founder: ${form.founderName} (${form.founderRole}), from ${form.country}`,
    `Other founders: ${form.otherFounders}`,
    `Ties: ${ties.join(", ") || "-"}; in the US since: ${form.usSince || "-"}`,
    `Public email: ${form.publicEmail}; careers: ${form.careersUrl}; hiring: ${hiring ? "yes" : "no"}`,
    `My email: ${form.contactEmail}; phone: ${form.phone}`,
    "",
    `I confirm I am a founder or owner, the details are accurate and can be published, and I agree that ${site.partner.name} may email me about its services (wording ${LISTING_CONSENT_VERSION}).`,
    phoneConsent && form.phone ? `I also agree that ${site.partner.name} may call or text me.` : "Please do not call or text me."
  ];
  return `mailto:${to}?subject=${encodeURIComponent(`New listing: ${form.companyName}`)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
