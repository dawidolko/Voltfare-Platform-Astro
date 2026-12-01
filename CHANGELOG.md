# Changelog

## 0.10.0 (2026-12-02)

- Home page with a licensed photograph of a charger in Poland, four live tiles with sparklines, the price board, a European comparison, how it works, who it is for, an FAQ and a closing call to action.
- Section sidebar with scroll-spy on every inner page, page headers with data date and source, and a next-steps strip.
- Pagination (10, 25, 50, page in the URL), sorting and search for the station list, city list, city pages and price tables.
- Map with large zoom, reset and full-screen buttons, a legend and a details panel; the map style sheet now loads (it was missing from the build).
- Chart readout on hover and keyboard for the price history.
- Motion: reveal on scroll, count-up, page transitions and hover states, all off under reduced motion.
- English URL slugs in both languages (`/stations/`, `/compare/`, `/trip/`, `/history/`, `/cities/`, `/sources/`, `/support/`, `/accessibility/`); the old Polish paths redirect.
- Image credits on the Sources page and in `credits.json`; fonts preloaded and styles inlined.
- New tests: crawl of the built site, inner-page behaviour, and a generated fixture for the station screens.

## 0.9.0 (2026-12-01)

- Electric-or-petrol calculator, trip cost planner, charger finder with map and table, price history, city pages, sources, support and accessibility pages, in Polish and English.
- Fuel prices from the EU Weekly Oil Bulletin and electricity prices from Eurostat; EIPA and Open Charge Map wait for their credentials and are labelled as such.
- Scheduled data refresh and GitHub Pages deploy workflows with quality gates.
- Content-Security-Policy, focus-trapping mobile menu, back to top, stale-data labels, axe, theme and layout tests.

## 0.1.0 (2026-11-30)

- The plan: features, data sources with their terms, architecture, technology stack, design direction and roadmap.
- The repository structure, the domain (voltfare.dawidolko.pl) and the GitHub Sponsors button.
