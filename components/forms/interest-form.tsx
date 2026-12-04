"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/lib/site";
import { INTEREST_CONSENT_VERSION } from "@/lib/submissions/schemas";
import { FormStatus, Honeypot, NotConnectedNotice, TextArea, TextField } from "./fields";
import { Turnstile } from "./turnstile";
import { useSubmit } from "./use-submit";

type Props = {
  businessSlug: string;
  businessName: string;
  enabled: boolean;
  turnstileSiteKey: string | null;
};

const EMPTY = { fullName: "", email: "", location: "", profileUrl: "", preferredRole: "", skills: "", message: "" };

export function InterestForm({ businessSlug, businessName, enabled, turnstileSiteKey }: Props) {
  const [values, setValues] = useState(EMPTY);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const { state, setState, fieldErrors, submit } = useSubmit("/api/interest");

  const update = (key: keyof typeof EMPTY) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  if (state.status === "success") {
    return (
      <div role="status" className="space-y-3 rounded-2xl border border-smb-200 bg-smb-50 p-5">
        <p className="font-display text-xl font-semibold text-smb-700">Thanks, your note is saved.</p>
        <p className="text-sm text-ink-soft">
          A {site.name} maintainer will review it and pass it on to {businessName} through the company&apos;s public
          business contact. We don&apos;t email you automatically, and {businessName} decides whether to reply.
        </p>
        <button
          type="button"
          className="text-sm underline decoration-line-strong underline-offset-4"
          onClick={() => {
            setValues(EMPTY);
            setConsent(false);
            setState({ status: "idle" });
          }}
        >
          Send another note
        </button>
      </div>
    );
  }

  const submitting = state.status === "submitting";
  const blockedByChallenge = Boolean(turnstileSiteKey) && !token;

  return (
    <form
      noValidate
      className="relative space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!enabled) return;
        await submit({
          ...values,
          businessSlug,
          consent,
          consentVersion: INTEREST_CONSENT_VERSION,
          website_url: honeypot,
          turnstileToken: token ?? undefined
        });
      }}
    >
      {!enabled && <NotConnectedNotice what="your interest" />}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" name="fullName" required autoComplete="name" maxLength={100} value={values.fullName} onChange={update("fullName")} error={fieldErrors.fullName} />
        <TextField label="Email" name="email" type="email" required autoComplete="email" maxLength={254} value={values.email} onChange={update("email")} error={fieldErrors.email} />
        <TextField label="Preferred role" name="preferredRole" required maxLength={120} placeholder="e.g. Backend engineer, line cook, sales" value={values.preferredRole} onChange={update("preferredRole")} error={fieldErrors.preferredRole} />
        <TextField label="Where you're based" name="location" maxLength={100} placeholder="City, state, or remote" value={values.location} onChange={update("location")} error={fieldErrors.location} />
      </div>
      <TextField label="Relevant skills" name="skills" required maxLength={500} placeholder="e.g. TypeScript, Postgres, Russian and English" value={values.skills} onChange={update("skills")} error={fieldErrors.skills} />
      <TextField label="LinkedIn, portfolio or résumé link" name="profileUrl" type="url" maxLength={300} placeholder="https://" value={values.profileUrl} onChange={update("profileUrl")} error={fieldErrors.profileUrl} />
      <TextArea
        label={`Short message to ${businessName}`}
        name="message"
        required
        minLength={20}
        maxLength={1500}
        hint={`${values.message.length}/1500 · Don't include sensitive personal details such as ID numbers or immigration documents.`}
        value={values.message}
        onChange={update("message")}
        error={fieldErrors.message}
      />

      <Honeypot value={honeypot} onChange={setHoneypot} />

      <fieldset className="space-y-2 rounded-xl border border-line bg-paper p-4 text-sm">
        <legend className="px-1 font-medium">What happens to this</legend>
        <ul className="list-disc space-y-1 pl-5 text-ink-soft">
          <li>
            We store your details privately. They are never shown on this site and only {site.name} maintainers can read them.
          </li>
          <li>
            A maintainer reviews the note and forwards your name, email, link, skills, preferred role and message to{" "}
            {businessName} using the company&apos;s public business contact.
          </li>
          <li>
            {site.name} is an independent directory, not affiliated with {businessName}. Sending a note is not a job
            application and doesn&apos;t guarantee a reply.
          </li>
          <li>
            We delete submissions after 12 months, or sooner if you ask. See the <Link href="/privacy">privacy notice</Link>.
          </li>
        </ul>
        <label className="mt-2 flex items-start gap-3">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-line-strong"
            aria-invalid={Boolean(fieldErrors.consent)}
          />
          <span>
            I agree that {site.name} may store these details and share them with {businessName} as described above.
          </span>
        </label>
        {fieldErrors.consent && <p className="field-error">{fieldErrors.consent}</p>}
      </fieldset>

      {turnstileSiteKey && enabled && <Turnstile siteKey={turnstileSiteKey} onToken={setToken} />}

      {state.status === "error" && <FormStatus message={state.message} />}

      <button type="submit" className="btn-primary" disabled={!enabled || submitting || !consent || blockedByChallenge}>
        {submitting ? "Sending…" : `Express interest in ${businessName}`}
      </button>
    </form>
  );
}
