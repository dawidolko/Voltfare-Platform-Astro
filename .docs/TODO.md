# Voltfare: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-31)

`v0.14.0`: fields on Bits UI (`src/components/islands/ui/`), list-first station finder on a phone, shorter pages; see [architecture](architecture.md). EIPA and Open Charge Map connected through the `EIPA_DATA_URL` and `OPEN_CHARGE_MAP_API_KEY` secrets and refreshed by `update-data.yml`; EIPA is the station source, Open Charge Map the fallback.

## Rules

- Code, docs and commit messages in English, Conventional Commits, no `Co-Authored-By` or "generated with" trailers.
- One multi-line header comment at the top of each source file, no comments inside function bodies.
- Every visible string in `lang/pl.json` and `lang/en.json`, same keys.
- Only real data from the sources in [data sources](data-sources.md). A source without its key is skipped cleanly and labelled "not connected yet" in the UI. Never commit or print a key.
- No new paid service, no account creation. Stage files by name, never force push, never skip a hook or weaken a test.
- One agent per repository at a time.

## References

- Structure, quality gates, deploy workflow, README shape: the public repository `dawidolko/ZbudujKompa`.
- Accessibility panel: `public/a11y/` (the same copy as in `dawidolko/CVForge-Platform`). Never claim it makes a site WCAG compliant.

## Done 2026-12-02 (v0.10.0)

- [x] Photo hero, live tiles, home sections, image credits.
- [x] English slugs and redirects, section sidebar with scroll-spy, pagination, visible map controls, motion with reduced-motion support.
- [x] Crawl, inner-page and fixture tests; axe clean; Lighthouse 95 or more locally.
- [x] HTTPS: `voltfare.dawidolko.pl` DNS CNAME is active (`dawidolko.github.io`), TLS certificate issued and `https_enforced=true` verified live (HTTP 200, 2026-12-17).

## Tasks

### 1. Application

- [x] **Review** of the station finder, price history, city and support pages (2026-12-01).
- [ ] **EIPA** job adjusted to the real download address once the owner has the account.
- [ ] **Stations and city pages** verified with Open Charge Map once its key is set.

### 2. Quality

- [x] **Scripts.** `check:secrets`, `typecheck`, `lint`, `format:check`, `test`, `build` and `verify` all exist and pass.
- [x] **Tests.** Unit tests of the data jobs and Playwright tests of the main flows and both themes.
- [x] **Accessibility, WCAG 2.2 AA.** Landmarks, one h1, skip link, visible focus, full keyboard use (a table alternative for every map and chart), contrast, reduced motion, form labels, 360 px layout. An axe test passes on the main pages.
- [x] **SEO.** Title, description, canonical, hreflang PL and EN, Open Graph and Twitter image (1200 x 630), JSON-LD (WebSite, WebApplication, Person, FAQPage, Dataset, BreadcrumbList with a visible trail), `robots.txt`, `sitemap.xml`, `llms.txt`; length and structured-data checks in `tests/crawl.spec.mjs`.
- [x] **Design.** Matches the Design section of the README, differs from the other apps, light and dark, reviewed on screenshots.

### 3. Support

- [x] **GitHub Sponsors** link in the footer and in a Support section, PL and EN.
- [ ] **Patronite.** Read from one `PATRONITE_URL` constant, hidden while empty. The owner gives the address; then add the `custom:` entry to `.github/FUNDING.yml`.

### 4. Publication

- [x] **Deploy workflow.** GitHub Pages behind the quality gates; the build output contains `CNAME`. A scheduled workflow refreshes the data.
- [x] **Go live.** Pages with the workflow source, custom domain `voltfare.dawidolko.pl`, HTTPS enforced, live site verified (HTTP 200, 2026-12-17).
- [x] **README** in the ZbudujKompa shape with a banner and real screenshots; `.docs/` and `CHANGELOG.md` up to date.
- [x] **Release.** Version bump, tag and GitHub release with user-facing notes.
