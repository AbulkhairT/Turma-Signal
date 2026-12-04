-- Turma Signal directory: private inbound submissions.
--
-- The public directory itself is not stored here: records live in data/businesses/*.json
-- and are reviewed through pull requests. These tables hold what visitors send us.
--
-- Access model
--   * RLS is enabled and there are NO policies, and anon/authenticated have no grants.
--     The public API keys therefore cannot read or write these tables at all.
--   * The Next.js API routes insert rows with the service-role key, server-side only.
--   * Maintainers read and update rows in the Supabase dashboard (project members only).

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ===== "Express interest" submissions =====
create table if not exists public.interest_submissions (
  id uuid primary key default gen_random_uuid(),
  business_slug text not null check (char_length(business_slug) between 1 and 120),
  business_name text not null check (char_length(business_name) between 1 and 120),
  full_name text not null check (char_length(full_name) between 2 and 100),
  email text not null check (char_length(email) between 5 and 254),
  location text check (char_length(location) <= 100),
  profile_url text check (char_length(profile_url) <= 300),
  preferred_role text not null check (char_length(preferred_role) between 2 and 120),
  skills text not null check (char_length(skills) between 2 and 500),
  message text not null check (char_length(message) between 20 and 1500),
  consent_text_version text not null,
  consented_at timestamptz not null,
  -- workflow: new -> forwarded | declined | spam; deleted on request or after retention period
  status text not null default 'new' check (status in ('new', 'forwarded', 'declined', 'spam')),
  forwarded_at timestamptz,
  reviewer_notes text,
  ip_hash text,
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.interest_submissions is
  'Private. Visitor interest in a listed company. Reviewed by maintainers and forwarded to the company''s public business contact.';
comment on column public.interest_submissions.ip_hash is
  'SHA-256 of the client IP with SUBMISSION_HASH_SALT. Used only for rate limiting; raw IPs are never stored.';

create index if not exists interest_submissions_created_at_idx on public.interest_submissions (created_at desc);
create index if not exists interest_submissions_status_idx on public.interest_submissions (status);
create index if not exists interest_submissions_ip_hash_idx on public.interest_submissions (ip_hash, created_at desc);

drop trigger if exists trg_interest_submissions_updated_at on public.interest_submissions;
create trigger trg_interest_submissions_updated_at
before update on public.interest_submissions
for each row execute function public.set_updated_at();

-- ===== Suggestions and corrections =====
create table if not exists public.directory_suggestions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('new_business', 'correction', 'removal')),
  business_slug text check (char_length(business_slug) <= 120),
  business_name text not null check (char_length(business_name) between 2 and 120),
  website text check (char_length(website) <= 300),
  city text check (char_length(city) <= 80),
  state text check (char_length(state) <= 2),
  details text not null check (char_length(details) between 20 and 3000),
  source_urls text[] not null default '{}',
  submitter_relationship text check (submitter_relationship in ('owner', 'employee', 'customer', 'other')),
  submitter_email text check (char_length(submitter_email) <= 254),
  status text not null default 'new' check (status in ('new', 'accepted', 'rejected', 'needs_info', 'spam')),
  reviewer_notes text,
  ip_hash text,
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint directory_suggestions_sources_limit check (cardinality(source_urls) <= 10)
);

comment on table public.directory_suggestions is
  'Private. Suggested additions, corrections and removal requests. Accepted items are applied by pull request to data/businesses.';

create index if not exists directory_suggestions_created_at_idx on public.directory_suggestions (created_at desc);
create index if not exists directory_suggestions_status_idx on public.directory_suggestions (status);
create index if not exists directory_suggestions_ip_hash_idx on public.directory_suggestions (ip_hash, created_at desc);

drop trigger if exists trg_directory_suggestions_updated_at on public.directory_suggestions;
create trigger trg_directory_suggestions_updated_at
before update on public.directory_suggestions
for each row execute function public.set_updated_at();

-- ===== Lock down =====
alter table public.interest_submissions enable row level security;
alter table public.directory_suggestions enable row level security;
alter table public.interest_submissions force row level security;
alter table public.directory_suggestions force row level security;

revoke all on public.interest_submissions from anon, authenticated;
revoke all on public.directory_suggestions from anon, authenticated;

-- ===== Retention =====
-- Interest submissions are deleted 12 months after creation, suggestions after 24 months.
-- Schedule with pg_cron if available:
--   select cron.schedule('purge-submissions', '17 3 * * *', 'select public.purge_expired_submissions()');
create or replace function public.purge_expired_submissions()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.interest_submissions where created_at < timezone('utc', now()) - interval '12 months';
  delete from public.directory_suggestions where created_at < timezone('utc', now()) - interval '24 months';
$$;

revoke all on function public.purge_expired_submissions() from public, anon, authenticated;
