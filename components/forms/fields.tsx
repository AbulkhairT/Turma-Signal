"use client";

import { useId } from "react";

type BaseProps = {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  required?: boolean;
};

export function TextField({
  label,
  name,
  error,
  hint,
  required,
  type = "text",
  ...rest
}: BaseProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {required ? <span aria-hidden="true" className="text-store-700">*</span> : <span className="font-normal text-ink-muted">(optional)</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`field ${error ? "border-red-600" : ""}`}
        {...rest}
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export function TextArea({
  label,
  name,
  error,
  hint,
  required,
  ...rest
}: BaseProps & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {required ? <span aria-hidden="true" className="text-store-700">*</span> : <span className="font-normal text-ink-muted">(optional)</span>}
      </label>
      <textarea
        id={id}
        name={name}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`field min-h-[7rem] ${error ? "border-red-600" : ""}`}
        {...rest}
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

/** Off-screen field that people never see; bots that fill it are dropped server-side. */
export function Honeypot({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
      <label>
        Website (leave empty)
        <input type="text" name="website_url" tabIndex={-1} autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
    </div>
  );
}

export function FormStatus({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </div>
  );
}

export function NotConnectedNotice({ what }: { what: string }) {
  return (
    <div role="note" className="rounded-lg border border-store-200 bg-store-50 px-3 py-2 text-sm text-store-700">
      <strong className="font-semibold">This form isn&apos;t connected yet.</strong> The site has no secure storage configured,
      so {what} can&apos;t be sent and the submit button is turned off. Nothing you type here leaves your browser.
    </div>
  );
}
