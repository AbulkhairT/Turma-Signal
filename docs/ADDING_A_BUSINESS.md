# Adding and verifying a business

Every listing is a JSON file in `data/businesses/<slug>.json`. Changes go through a pull request, so Git history is the
audit trail for who added or changed what, and when. `npm run validate:data` (also run by `npm run build` and CI)
rejects any record that breaks the rules below.

## Inclusion rules

Include a business only when **all** of these are true:

1. **It exists and operates in the US.** A source shows the business and a US location (HQ, office or premises).
2. **The connection is stated publicly.** At least one founder or owner is described by a public source as being from,
   or born in, a country other than the United States (any ISO country code in `lib/directory/countries.ts`).
   Never record visa types (E-2, L-1, O-1 and so on) or anyone's immigration status.
3. **Nothing is inferred.** Never use a surname, photo, language, cuisine or community involvement as evidence of
   anyone's origin. Surnames can be a search starting point, but only a source's explicit statement counts. If the source doesn't say it, it doesn't go in.
4. **People are named only as the source names them,** and only in their role as founder or owner. Never add personal
   phone numbers, personal emails, home addresses or family details.

Good sources: the company's own About/team page, news articles and interviews, official profiles (Wikipedia with
citations, accelerator or award pages), press releases (acceptable, but pair with an independent source if possible).
Avoid: scraped data brokers, anything behind a login, social posts you can't link to publicly. Don't scrape sites in
ways their terms forbid.

## Choosing the category

| Field | Use when |
| --- | --- |
| `"category": "startup"`, `"storefront": false` | Venture-scale or innovation-led product/technology company (software, AI, biotech, fintech…). Being new or small is **not** enough. |
| `"category": "smb"`, `"storefront": false` | Established or local business that isn't a startup: agencies, trades, professional services, distributors… |
| `"category": "smb"`, `"storefront": true` | A customer-facing place: shop, restaurant, café, bakery, salon… |

| `"category": "large"`, `"storefront": false` | Established company at scale: publicly traded, acquired by a major company, or private with a large global workforce. |

Optional fields: `stage` (`bootstrapped`, `pre-seed`, `seed`, `series-a`, `series-b`, `series-c-plus`, `private`,
`public`, `acquired`) and `programs` (e.g. `["Y Combinator"]`); fill them only when a source supports them.

Startups can never be storefronts (the validator enforces this). Use up to five `industries` from
`lib/directory/industries.ts` to describe what the business does.

## Step by step

1. Copy `docs/business-template.json` to `data/businesses/<slug>.json`. The slug is lowercase words joined by dashes
   and must match the file name.
2. Fill in `sources` first. Give each an `id`, the exact `url`, its `title`, `publisher`, the date you read it
   (`accessed`) and what it `supports`: `existence`, `connection`, `location`, `category`, `hiring`. At least one
   source must support `connection` and one must support `location`.
3. Add `connections`: one entry per founder/owner with a public link. `basis` is one or two sentences, **in your own
   words**, of what the source says. List the supporting `sourceIds`.
4. Add `locations`. Coordinates are decimal degrees. Use `"precision": "city"` with the city centre unless the
   business publishes a street address for customers (restaurants, shops); then add `address` and use `"address"`.
   For home-based businesses always use city precision and no address.
5. `publicContact` may contain only channels the business itself publishes for the public (contact page, info@,
   main business phone, careers page). Leave it empty when in doubt; the website link is usually enough.
6. Write `summary` (≤200 characters) and `description` (≤1500) in your own words. Don't copy marketing text.
7. Set `hiring` (see below), `lastVerified` to today, `reviewedBy` to your name or handle, and `status`:
   `"draft"` keeps it out of the site while you work, `"published"` lists it.
8. Run `npm run validate:data`, open a pull request with the sources in the description, and get a second maintainer
   to check the connection claim before merging.

## Jobs and hiring status

- `"hiring": { "status": "unknown" }` is the honest default. The site says "Hiring status unknown".
- Add a job only after seeing it on the employer's own careers page or a job post they published. Each job needs
  `applyUrl`, `sourceUrl` and `lastChecked`. Listings older than 30 days show a "May be out of date" label in the UI
  and a warning from the validator. Remove closed roles promptly.
- `"not_hiring"` needs `checkedOn`: the date you looked and found no openings.

## Re-verifying

Re-check each listing at least once a year (the validator warns after 365 days): open every source, confirm the
business still operates at that location, update `accessed` and `lastVerified`, or remove the record.

## Handling suggestions, corrections and removals

Submissions from `/suggest` land in the private `directory_suggestions` table in Supabase (see
[`PRIVACY_AND_SUBMISSIONS.md`](./PRIVACY_AND_SUBMISSIONS.md)).

1. Filter by `status = 'new'`.
2. Verify any claim against public sources yourself. Never add a business on the submitter's word alone.
3. Apply accepted changes by pull request, then set `status` to `accepted`, `rejected` or `needs_info` and leave
   `reviewer_notes`.
4. Removal requests from a listed business or a named person should be honoured promptly unless there is a strong
   public-interest reason not to; when in doubt, remove.

## Logos and map position

- Run `node scripts/fetch-logos.mjs` after adding a record. It saves the site's own icon to `public/logos/<slug>.png`
  (same origin, so visitors' browsers never contact a logo service). With no usable icon, the map shows initials.
  A company can ask for its logo to be changed or removed through the suggestion form; delete the file to remove it.
- Prefer `precision: "address"` with the street address the business itself publishes (contact page, SEC filing,
  its own listing). Never use a home address, a registered-agent address or a virtual-mailbox suite.
  Add the page that shows the address as a source with `"supports": ["location"]`.

## Founder-submitted listings (/list)

Founders list their own company at `/list`. No database is needed: each listing arrives by email with a consent
record and a JSON record. To publish one:

1. Read it. Check the website works and the company looks real; reply to the founder if anything is unclear.
2. Save the JSON block as `data/businesses/<slug>.json`.
3. Run `node scripts/add-listing.mjs data/businesses/<slug>.json` (places it on the map), then
   `node scripts/fetch-logos.mjs` and `npm run validate:data`.
4. Commit and deploy. Keep the email: it is the record that the founder agreed to publish the listing and to be
   emailed by Compass Accounting and Tax. Honor any "stop" reply.

A founder's own statement is the source for where they come from; the listing shows a "Founder-listed" badge.
