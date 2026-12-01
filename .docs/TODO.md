# Voltfare: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-01)

Part of the application is built and **not verified**: review `git status` first, some files may be uncommitted on the owner's machine and not yet on GitHub. Committed: data jobs (Oil Bulletin and Eurostat connected), the site shell and the electric-or-petrol calculator. EIPA data needs a registered end-user account (https://eipa.udt.gov.pl/reader/register) and the `EIPA_DATA_URL` secret; do not scrape. Open Charge Map waits for `OPEN_CHARGE_MAP_API_KEY`. The `voltfare` DNS record was missing on 2026-12-01.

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
- [ ] HTTPS: the `voltfare` DNS CNAME is still missing (owner), then `gh api -X PUT repos/dawidolko/Voltfare-Platform-Astro/pages -F https_enforced=true`.

## Tasks

### 1. Application

- [x] **Review** of the station finder, price history, city and support pages (2026-12-01).
- [ ] **EIPA** job adjusted to the real download address once the owner has the account.
- [ ] **Stations and city pages** verified with Open Charge Map once its key is set.

### 2. Quality

- [x] **Scripts.** `check:secrets`, `typecheck`, `lint`, `format:check`, `test`, `build` and `verify` all exist and pass.
- [x] **Tests.** Unit tests of the data jobs and Playwright tests of the main flows and both themes.
- [x] **Accessibility, WCAG 2.2 AA.** Landmarks, one h1, skip link, visible focus, full keyboard use (a table alternative for every map and chart), contrast, reduced motion, form labels, 360 px layout. An axe test passes on the main pages.
- [x] **SEO.** Title, description, canonical, hreflang PL and EN, Open Graph and Twitter image (1200 x 630), JSON-LD, `robots.txt`, `sitemap.xml`, `llms.txt`.
- [x] **Design.** Matches the Design section of the README, differs from the other apps, light and dark, reviewed on screenshots.

### 3. Support

- [ ] **GitHub Sponsors** link in the footer and in a Support section, PL and EN.
- [ ] **Patronite.** Read from one `PATRONITE_URL` constant, hidden while empty. The owner gives the address; then add the `custom:` entry to `.github/FUNDING.yml`.

### 4. Publication

- [ ] **Deploy workflow.** GitHub Pages behind the quality gates; the build output contains `CNAME`. A scheduled workflow refreshes the data.
- [ ] **Go live.** Pages with the workflow source, custom domain `voltfare.dawidolko.pl`, HTTPS enforced, the live site checked.
- [ ] **README** in the ZbudujKompa shape with a banner and real screenshots; `.docs/` and `CHANGELOG.md` up to date.
- [ ] **Release.** Version bump, tag and GitHub release with user-facing notes.
