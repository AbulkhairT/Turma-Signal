-- Optional, separate consent for Compass Accounting and Tax to contact a person who submits a suggestion.
-- Never required to be listed. Withdrawal: set marketing_consent = false and record marketing_withdrawn_at.
alter table public.directory_suggestions
  add column if not exists marketing_consent boolean not null default false,
  add column if not exists marketing_consent_text_version text check (char_length(marketing_consent_text_version) <= 20),
  add column if not exists marketing_consented_at timestamptz,
  add column if not exists marketing_withdrawn_at timestamptz,
  add column if not exists submitter_phone text check (char_length(submitter_phone) <= 30);

alter table public.directory_suggestions
  drop constraint if exists directory_suggestions_marketing_consent_complete;
alter table public.directory_suggestions
  add constraint directory_suggestions_marketing_consent_complete check (
    marketing_consent = false
    or (marketing_consented_at is not null and marketing_consent_text_version is not null and submitter_email is not null)
  );

comment on column public.directory_suggestions.marketing_consent is
  'True only when the submitter ticked the optional box agreeing that Compass Accounting and Tax may contact them.';
