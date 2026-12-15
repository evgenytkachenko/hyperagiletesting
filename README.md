# Hyper-Agile Testing — hyperagiletesting.com

Official website for the Apress book **Hyper-Agile Testing:
Delivering Software in an AI-Accelerated World** by Evgeny Tkachenko, and for
the **Hyper-Agile Quality Engineering™** framework introduced in the book.

Built with Next.js (App Router), TypeScript, and Tailwind CSS v4. Every route
is statically rendered.

## Developer resources

Explore the [public project directory](https://hyperagiletesting.com/projects) for the existing source repositories behind the framework, operational quality examples, Trust Calendar and Judge Lab. Each repository has its own setup instructions and usage terms.

Within this repository, the release evidence benchmark and scorer live in `research/release-evidence/`; browser tools live in `src/app/tools/`; the marketplace catalog lives in `src/app/skills/`. Run `npm run test:tools` for the deterministic checks. The benchmark uses labeled synthetic cases, not measured model performance.

## Install and run locally

```bash
npm install
npm run dev
```

Visit http://localhost:3000.

## Production build

```bash
npm run build
npm run start
```

`npm run lint` runs ESLint; `npm run build` runs the TypeScript compiler as
part of the Next.js build.

After building, run `npm run check:seo` to check all exported pages for
unique titles and descriptions, canonical URLs, indexability, headings,
JSON-LD, breadcrumbs, and sponsored affiliate links. It also checks sitemap
coverage and the 404 page's `noindex` directive. Deployment CI runs this
check before uploading the site. These checks validate the generated HTML;
After deployment, `node scripts/check-live-brand.mjs` verifies the public custom domain, canonical routes, expected content, sitemap, RSS feed and downloadable research JSON. It retries briefly for propagation delays; it is not a browser interaction or accessibility test. The Pages workflow runs it after deployment.
Google Search Console and Bing Webmaster Tools are still needed to confirm
actual indexing and search performance after deployment.

## Where things live

### Central configuration

`src/lib/config.ts` is the single source of truth for:

- Site name, domain, and description
- Book metadata (title, subtitle, author, publisher, status, cover path,
  **optional publication date**)
- The book purchase URLs (`book.amazonUrl`, `book.springerUrl`) — every
  Amazon / Springer Nature button on the site reads these values. Change the
  URLs here only.
- Carunel LLC details (`carunel.url`, `carunel.contactEmail`)
- Navigation items and CTA label strings
- `contactLinks` — the `mailto:` links used by Training/Speaking/Consulting/
  General CTAs across the site

Framework and Quality Loop copy (the four pillars, the ten loop activities,
the four "problem" challenges) lives in `src/lib/content.ts`. The author
biography paragraphs live in `src/lib/bio.ts`.

### Publication date

`book.publicationDate` in `src/lib/config.ts` is an ISO 8601 date string
(currently year-month only, `"2026-10"`, until Apress confirms a day) used for `datePublished` in the Book structured data. The
visible "Status" line reads `book.statusYear`; keep it and
`book.publicationDateDisplay` in sync with the ISO date. Setting
`publicationDate` to `null` omits `datePublished`.

### Replacing images and assets

- Book cover: `public/images/book-cover.png` (referenced via
  `book.coverImage` / `book.coverWidth` / `book.coverHeight` in
  `src/lib/config.ts` — update all three together if you replace the file
  with one of different dimensions). The cover is rendered unmodified via
  `src/components/BookCover.tsx` — do not crop, re-typeset, or overlay it.
- Author headshot: `public/images/evgeny-headshot.jpg`, referenced via
  `author.headshot` in `src/lib/config.ts`. Rendered on `/about` and
  `/speaking` via `src/components/Headshot.tsx`, which falls back to
  `src/components/HeadshotPlaceholder.tsx` (a restrained initials monogram)
  whenever `author.headshot` is `null`. To swap in a different photo, just
  replace the file at that path (or update `author.headshot` to a new path)
  — no layout or component change is required.
- Speaking page photo: `public/images/evgeny-eurostar-2026.jpg` — event
  photography from EuroSTAR Conference 2026, used on `/speaking`'s Past
  Events list with a "Photo courtesy of EuroSTAR" credit line. Confirm
  reuse rights with EuroSTAR before using additional photos from that
  gallery elsewhere on the site.
- Speaking page photo: `public/images/evgeny-sqs-raleigh-2026.jpg` — from
  Software Quality Summit Raleigh 2026, used on `/speaking`'s Past
  Events list (no credit line).
- Speaking page photo: `public/images/evgeny-eurostar-global-series-2026.jpg`
  — stream screenshot from EuroSTAR Global Series 2026, used on `/speaking`'s
  Past Events list. Edited: background blurred and "ServiceTrade" removed
  from the slide; canvas extended top/bottom to 3:2.
- Favicon: generated dynamically at build time from
  `src/app/icon.tsx` (32×32) and `src/app/apple-icon.tsx` (180×180) using
  `next/og`. No static image asset is required; edit those files to change
  the mark.

### Carunel business email

`carunel.contactEmail` in `src/lib/config.ts` is the confirmed address
**`business@carunel.com`**. It's used for the Training and General inquiry
`mailto:` links (`src/lib/config.ts` → `contactLinks`), and as the
notification/reply address for the `/contact` inquiry form (see below) and
its direct-email fallback. A dedicated `consulting@carunel.com` alias may
exist in the future — do not switch anything to it until that alias is
confirmed as live.

### Inquiry form (Formspree)

`/contact`'s primary organizational-inquiry form (`src/components/InquiryForm.tsx`)
submits to [Formspree](https://formspree.io/) via `fetch`, using the public
build-time env var `NEXT_PUBLIC_FORMSPREE_FORM_ID` (see `.env.example`; read
in `src/lib/formspree.ts`). This is a public endpoint identifier, not a
secret, but it's still not hardcoded so it can be rotated without touching
page code.

- **Local development**: copy `.env.example` to `.env.local` and set the
  real form ID to see the live form; leave it unset to see the graceful
  direct-email fallback (with a dev-only console warning and on-page
  notice — both are stripped from production builds automatically).
- **Production**: the value comes from the GitHub Actions repository
  variable `NEXT_PUBLIC_FORMSPREE_FORM_ID` (wired into
  `.github/workflows/pages.yml`), not from a committed file.
- If the variable is ever unset in production, the site does not break —
  `/contact` shows the direct-email option instead of a form pointing at
  an invalid endpoint.
- Inquiry-type routing (`?topic=...#inquiry-form` links from the
  Consulting and Speaking pages) is defined in `src/lib/inquiry.ts`.

### Editing page content

Each route's copy lives directly in its page component under `src/app/`:

| Route | File |
|---|---|
| Home | `src/app/page.tsx` |
| Book | `src/app/book/page.tsx` |
| Framework | `src/app/framework/page.tsx` |
| Quality Loop | `src/app/quality-loop/page.tsx` |
| Training | `src/app/training/page.tsx` |
| Speaking | `src/app/speaking/page.tsx` |
| Consulting | `src/app/consulting/page.tsx` |
| About | `src/app/about/page.tsx` |
| Contact | `src/app/contact/page.tsx` |
| Privacy | `src/app/privacy/page.tsx` |

Shared UI (header, footer, buttons, book cover, pillar grid, quality loop
diagram) lives in `src/components/`.

## Unresolved content placeholders

1. **`book.publicationDate`** (`src/lib/config.ts`) — `null` until Apress
   confirms a date.
2. **Privacy policy** (`src/app/privacy/page.tsx`) — reflects the site as
   built today (Google Ads tag `siteConfig.googleTagId`, loaded from
   `src/app/layout.tsx` except for EEA/UK/CH visitors by browser time zone —
   see `src/lib/googleTag.ts`; no consent banner; no accounts; no
   server-side form storage). If analytics, a real contact-form backend, or accounts are
   added later, update this page to match before relying on it.
3. **`consulting@carunel.com`** — not in use. `business@carunel.com` is used
   for consulting inquiries for now; switch `contactLinks.consulting` in
   `src/lib/config.ts` to a dedicated consulting alias only once it's
   confirmed live.
4. **EuroSTAR event photo** (`public/images/evgeny-eurostar-2026.jpg`) —
   confirm commercial reuse rights with EuroSTAR/their event photographer
   before adding further photos from that gallery elsewhere on the site.

`carunel.contactEmail` (`business@carunel.com`) is confirmed and already in
use — it is not a placeholder.

Everything else on the site (book facts, framework/loop terminology, author
bio, consulting positioning) reflects information supplied in the project
brief.

## SEO

`src/app/sitemap.ts` and `src/app/robots.ts` generate `/sitemap.xml` and
`/robots.txt` from the route list and `siteConfig.domain`. Per-page metadata
(title/description/canonical) is set in each page's `export const metadata`.
JSON-LD (`Book`, `Person`, `Organization`, `BreadcrumbList`) is emitted via
`src/components/JsonLd.tsx` and `src/lib/jsonld.ts`.
The shared `WebSite`, author, organization, and book entities use stable
`@id` references. Keep book facts in `src/lib/config.ts`; the home and book
pages share the same Book structured data. Publisher affiliate links carry
`rel="sponsored"` as well as their visible disclosure.

## Deployment

This is a standard static/server-rendered Next.js app with no database or
external API dependency, so it deploys to any Next.js-compatible host
(Vercel, or any Node host running `npm run build && npm run start`). Set
`NODE_ENV=production` and ensure the deployed domain matches
`siteConfig.domain` in `src/lib/config.ts` (used for canonical URLs, Open
Graph URLs, and structured data) before going live.

## Temporary removal of service offers — October 2026

Consulting and training sales pages and their social images have been removed from the static export. Their URLs return the existing noindex 404 page. The sitemap, cross-links, contact choices, metadata, and reference-pattern copy now focus on leadership, books, and speaking. The speaking page is retained. Robots.txt deliberately allows crawling so search engines can observe the removed URLs.

To restore the services later, recover the original files from commit `7f4f737ebc423a8a783453fe9ca0ab5a5ccf3390`, then review links, inquiry types, sitemap, metadata, and conversion tracking together before deployment. Do not publish an archive of the old sales copy.

For quicker Google cleanup, use the verified Search Console property's Removals tool for the URL prefixes `https://hyperagiletesting.com/consulting` and `https://hyperagiletesting.com/training`. Do not remove the whole domain. Temporary removal lasts about six months; the deployed 404s provide the ongoing removal signal. Request reindexing of updated retained pages such as the homepage and contact page.
