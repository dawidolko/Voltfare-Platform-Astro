# Voltfare: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-31)

Version 0.14.0, live at https://voltfare.dawidolko.pl. EIPA is the station source (7,564 stations in the snapshot of 2026-12-31), Open Charge Map the fallback (530), both through the `EIPA_DATA_URL` and `OPEN_CHARGE_MAP_API_KEY` secrets and refreshed by `update-data.yml` every three hours.

Progress: 81% (17 of 21 tasks of this list are done, each counts as one).

## Who can take what

| Who                              | Open tasks | Start with                                                                  |
| -------------------------------- | ---------- | --------------------------------------------------------------------------- |
| An agent alone                   | 3          | Floating buttons on phones (0.14.1).<br>Terms of the sources.<br>npm audit. |
| An agent, then a person reads it | 0          | nothing                                                                     |
| Any person                       | 0          | nothing                                                                     |
| The owner                        | 1          | Patronite.                                                                  |
| The lawyer                       | 0          | nothing                                                                     |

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
- [x] **EIPA** job adjusted to the real download address: `data/eipa.json` says "connected" and holds 7,564 stations (2026-12-31).
- [x] **Open Charge Map** connected: `data/open-charge-map.json` holds 530 stations (2026-12-31). The station and city pages stand on EIPA, Open Charge Map is the fallback.

### 2. Quality

- [x] **Scripts.** `check:secrets`, `typecheck`, `lint`, `format:check`, `test`, `build` and `verify` all exist and pass.
- [x] **Tests.** Unit tests of the data jobs and Playwright tests of the main flows and both themes.
- [x] **Accessibility, WCAG 2.2 AA.** Landmarks, one h1, skip link, visible focus, full keyboard use (a table alternative for every map and chart), contrast, reduced motion, form labels, 360 px layout. An axe test passes on the main pages.
- [x] **SEO.** Title, description, canonical, hreflang PL and EN, Open Graph and Twitter image (1200 x 630), JSON-LD (WebSite, WebApplication, Person, FAQPage, Dataset, BreadcrumbList with a visible trail), `robots.txt`, `sitemap.xml`, `llms.txt`; length and structured-data checks in `tests/crawl.spec.mjs`.
- [x] **Design.** Matches the Design section of the README, differs from the other apps, light and dark, reviewed on screenshots.

### 3. Support

- [x] **GitHub Sponsors** link in the footer and in a Support section, PL and EN.
- [ ] **Patronite.** The owner gives the profile address, or decides that GitHub Sponsors and Buy Coffee are enough. Then set `PATRONITE_URL` in `src/config.ts` and add the `custom:` entry to `.github/FUNDING.yml`, or remove the constant. Who: person (the owner).

### 4. Publication

- [x] **Deploy workflow.** GitHub Pages behind the quality gates; the build output contains `CNAME`. A scheduled workflow refreshes the data.
- [x] **Go live.** Pages with the workflow source, custom domain `voltfare.dawidolko.pl`, HTTPS enforced, live site verified (HTTP 200, 2026-12-17).
- [x] **README** in the ZbudujKompa shape with a banner and real screenshots; `.docs/` and `CHANGELOG.md` up to date.
- [x] **Release.** Version bump, tag and GitHub release with user-facing notes.

### Found on 2026-12-31

- [ ] **Floating buttons on phones (0.14.1).** The branch `fix/float-buttons` (commit `d8b5b5b`) puts them in the right corner and slides them away; it has its test and no pull request. Run the gates, look at a phone width, merge. Who: agent.
- [ ] **Terms of the sources.** `.docs/data-sources.md` asks for a new check before v1.0.0; the last one is from 2026-11-30. Its row on EIPA still says that access is to be confirmed, although the source is connected. Who: agent.
- [ ] **npm audit.** On 2026-12-31 it reports high or critical advisories in css-select, domutils, exceljs and unzipper. No page ships them: the CSS packages come in with the build of static pages, exceljs and unzipper with the data jobs. Who: agent.
