# Turma Signal

A US directory and interactive map of startups and businesses founded or owned by immigrants. It started with
founders from the former Soviet republics and now accepts immigrant founders from any country, with filters by
founders' country and by language.

Visitors can explore listings on a map, filter them, read source-backed profiles, browse verified jobs, tell a company
they'd like to work there even when no job is posted, and suggest additions or corrections.

The directory is deliberately **a growing, hand-reviewed collection, not a complete list**. Every listing records the
public sources for its founder or owner connection; nothing is inferred from names, appearance or language.

## Stack

- Next.js 15 (App Router), TypeScript (strict), Tailwind CSS. Deploys to Vercel as before.
- Directory data: JSON files in `data/businesses/`, validated with zod at build time. Every directory page is
  statically generated.
- Map: a full-screen MapLibre GL map with clustering, using free OpenFreeMap vector tiles by default (no key or
  account). `NEXT_PUBLIC_MAP_STYLE_URL` switches provider, or `none` forces the built-in SVG map of the US (us-atlas +
  d3-geo, no third-party requests), which is also the automatic fallback if tiles fail to load.
- Layout inspired by map-first directories: floating search bar, filter chips, a horizontal card rail and a list
  view. Branding, text and assets are original; company "logos" are generated monograms, not copied images.
- Private submissions (interest notes, suggestions): Supabase Postgres via server-only API routes.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Full-screen map with a card rail and list view, search and filter chips (category, sector, founder/owner country, city/state, stage, hiring, work arrangement, YC) and sorting. Filters are kept in the URL so views can be shared. |
| `/businesses/[slug]` | Profile: description, category, location, founder/owner connection with sources, public contact channels, jobs, "Express interest" form, sources, last-verified date, report-a-problem link. |
| `/jobs` | Verified openings with source, apply link and last-checked date; companies with no listings for expressing interest. |
| `/suggest` | Suggest a business, report incorrect information or request removal. |
| `/about` | Category definitions, inclusion rules and review process. |
| `/privacy` | What is stored, who can see it, retention. |
| `POST /api/interest`, `POST /api/suggestions` | Validated, rate-limited, spam-protected inserts into private tables. |

## Getting started

```bash
npm install
cp .env.example .env.local   # every variable is optional for local browsing
npm run dev                  # http://localhost:3000
npm run validate:data        # check data/businesses/*.json
npm run typecheck
npm run build                # validates data, then builds
```

With no environment variables the whole directory works; the two forms show a clear "not connected" notice and send
nothing.

## Environment variables

| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Metadata | Your production URL. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Mapbox 3D basemap (optional) | A public `pk.` token switches the map to Mapbox GL with the "Standard" style: textured 3D buildings, landmarks and day/night lighting that follows the site theme. Free up to Mapbox's monthly limit, then paid. Restrict the token to your domain. |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Map tiles (optional) | Empty = OpenFreeMap (free, no key). Any MapLibre style URL switches provider; `none` = built-in SVG map only. |
| `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) | Forms | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Forms | Server-only. Never expose with a `NEXT_PUBLIC_` prefix. |
| `SUBMISSION_HASH_SALT` | Rate limiting | Random secret, e.g. `openssl rand -hex 32`. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Spam protection (recommended) | Cloudflare Turnstile. Set both or neither. |
| `RESEND_API_KEY`, `SUBMISSION_NOTIFY_EMAIL`, `SUBMISSION_FROM_EMAIL` | Maintainer alerts (optional) | Heads-up emails without personal data. |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | Privacy page (optional) | Inbox for deletion requests. |

## Database setup (for the forms)

Use a **new** Supabase project, then apply the single migration:

```bash
supabase link --project-ref <ref>
supabase db push
# or paste supabase/migrations/20261204000001_directory_submissions.sql into the SQL editor
```

The old Signal migrations (profiles, topics, signals…) were removed from this branch; they remain in Git history. If
you reuse the old Signal project instead, run `supabase migration repair --status reverted 202603210001 202603220001
202603220002` before `db push`, and drop the old tables manually if you no longer need them.

How submissions are protected, reviewed and forwarded: [`docs/PRIVACY_AND_SUBMISSIONS.md`](docs/PRIVACY_AND_SUBMISSIONS.md).

## Adding and verifying a business

Short version: copy `docs/business-template.json` to `data/businesses/<slug>.json`, cite a public source for the
business, its US location and the founder/owner connection, run `npm run validate:data`, and open a pull request for a
second maintainer to check. Full rules, category guidance, jobs and re-verification:
[`docs/ADDING_A_BUSINESS.md`](docs/ADDING_A_BUSINESS.md).

Ways to populate the directory responsibly:

- Work from published sources: company About pages, founder interviews, diaspora and regional tech press (e.g. Digital
  Business, Forbes Kazakhstan, The Kyiv Independent, The Times of Central Asia), accelerator cohorts, local news
  features on restaurants and shops.
- Invite businesses to add themselves via `/suggest` with a link, then verify independently.
- Don't bulk-scrape sites, bypass logins or collect personal data. Don't add anyone whose origin you'd only be guessing.

## Starting data

The repository ships with 46 listings researched from public sources on 2026-12-04: 15 startups (e.g. Higgsfield AI,
Preply, Krisp, SuperAnnotate, Leaping AI, Biodock), 11 large companies (e.g. GitLab, EPAM, CrowdStrike, DigitalOcean,
PayPal, Google, WhatsApp, Veeam) and 20 stores and restaurants across 11 states (Georgian, Uzbek, Kazakh, Ukrainian and
Armenian-owned). Each cites the sources for its founder/owner connection and location and is marked
`reviewedBy: "AI-assisted research - pending maintainer confirmation"`. A maintainer should open each source, confirm
the claims and replace `reviewedBy` with their own name, or set `status` to `draft`/delete the file. No jobs are listed
and every hiring status is `unknown` until someone checks the companies' own careers pages.

Some well-known names were deliberately left out because no source confirmed a post-Soviet founder: for example
Robinhood (Vlad Tenev was born in Bulgaria) and Discord, WorkFusion and Miro (no reliable source found for the
founders' origin, or no clear US base). Surnames were used only as search starting points, never as evidence.

## Project layout

```
app/                    pages and API routes
components/             UI (explorer, filters, map/, forms/)
data/businesses/        one JSON file per listing (the directory's source of truth)
docs/                   contributor and privacy documentation, record template
lib/directory/          schema, loading, filters, categories, countries, map projection
lib/submissions/        form validation, spam/rate-limit guards, notifications
supabase/migrations/    private submission tables
scripts/validate-data.ts
```
