# Submissions: storage, access and handling

Two forms collect data from visitors:

| Form | API route | Table |
| --- | --- | --- |
| Express interest (on each business profile) | `POST /api/interest` | `public.interest_submissions` |
| Suggest / correct / remove (`/suggest`) | `POST /api/suggestions` | `public.directory_suggestions` |

## Where it is stored and who can see it

- Both tables live in your Supabase Postgres project, created by
  `supabase/migrations/20261204000001_directory_submissions.sql`.
- Row-level security is enabled and **forced**, there are **no policies**, and all privileges are revoked from the
  `anon` and `authenticated` roles. The public anon key cannot read or write either table.
- Only the server-side API routes write rows, using `SUPABASE_SERVICE_ROLE_KEY`. That key is read only in
  `lib/supabase/server.ts`, which is imported only by API routes. Never prefix it with `NEXT_PUBLIC_`.
- Reading submissions: Supabase project members, via the dashboard Table Editor or SQL editor. Keep project
  membership to the maintainers who review submissions.
- Raw IP addresses are never stored. A salted SHA-256 hash (`SUBMISSION_HASH_SALT`) is kept for rate limiting.

## If storage isn't configured

When `SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing, both forms render with a
visible "This form isn't connected yet" notice and a disabled submit button, and the API routes answer
`503 not_configured`. Nothing is silently dropped or pretended to be delivered.

## Validation and spam protection

- Server-side validation with zod (`lib/submissions/schemas.ts`): lengths, email and URL formats, explicit consent
  (the consent wording version is stored with each row) and, for new businesses, at least one source link.
- Database `check` constraints duplicate the length limits.
- Same-origin check on every POST.
- Honeypot field and minimum fill time; obvious bots receive a fake success and nothing is stored.
- Rate limit: 5 submissions per hashed IP per hour, per table (needs `SUBMISSION_HASH_SALT`).
- Optional Cloudflare Turnstile (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`), recommended in production.

## Forwarding an expression of interest

The site does not email companies automatically: a human checks each note first.

1. In `interest_submissions`, filter `status = 'new'`. Mark junk as `spam`.
2. Send the note to the company using only the public business contact on its profile (contact page, info@ address,
   careers inbox). Include the visitor's name, email, profile link, skills, preferred role and message, which are the
   fields the consent text lists, and say it came through the directory.
3. Set `status = 'forwarded'` and `forwarded_at = now()`, or `declined` with `reviewer_notes` if it shouldn't be sent.

Optional: set `RESEND_API_KEY`, `SUBMISSION_NOTIFY_EMAIL` and `SUBMISSION_FROM_EMAIL` to get a short heads-up email
(containing no personal data) whenever something new arrives.

## Retention and deletion

- `public.purge_expired_submissions()` deletes interest submissions older than 12 months and suggestions older than
  24 months. Schedule it with pg_cron (see the migration) or run it monthly by hand.
- Deletion requests arrive through `/suggest` ("Request removal") or `NEXT_PUBLIC_PRIVACY_EMAIL` if set. Delete matching
  rows by email:
  ```sql
  delete from public.interest_submissions where lower(email) = lower('person@example.com');
  delete from public.directory_suggestions where lower(submitter_email) = lower('person@example.com');
  ```

Update `/privacy` (`app/privacy/page.tsx`) and bump the consent version constants in `lib/submissions/schemas.ts` if
any of this changes.

## Running the suggestion form without a database

Set `RESEND_API_KEY`, `SUBMISSION_FROM_EMAIL` and `SUGGESTIONS_INBOX`. Each suggestion is then emailed in full to the
inbox, with the reply-to set to the submitter's email if given. The email states whether the person agreed to be
contacted by Compass Accounting and Tax, the consent wording version and the time. Keep these emails as the record
of consent, and honor any later "stop" request. The express-interest form still needs Supabase.
