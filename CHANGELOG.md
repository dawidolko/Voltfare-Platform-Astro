# Changelog

## Unreleased

- Search: every page has a title of 50 to 60 characters and a description of 140 to 160 that ends with what to do next, in both languages; city pages pick the wording that fits the city's name.
- Inner pages show a breadcrumb trail above the header and carry the same trail as BreadcrumbList data; the home page adds the author (Person) and its visible FAQ (FAQPage) to the structured data.
- The crawl test checks titles, descriptions, one h1, canonicals, Open Graph tags, JSON-LD parsing and breadcrumb and FAQ data against the page on every sitemap URL.
- Type: Archivo with its width axis sets text and expanded, heavy headings like a charger's nameplate; Oxanium stays for prices, power and the wordmark. One six-step type scale and one spacing scale replace about thirty ad hoc sizes.
- Inner pages: the page header carries the data date and source on a small display, and the section sidebar becomes a sticky strip of tabs, so forms, the map and tables get the full width.
- Forms align on shared label, control and hint rows, so a long label or hint never pushes a neighbouring control out of line; fieldset titles sit inside their panel.
- Results of the calculator and the trip plan, the station details panel and a city's cheapest prices are drawn as charger displays.
- Header controls share one border and height; the theme toggle lost its accent border.
- Home: the 100 km comparison is a full card with the yearly cost of each option and the yearly saving, the tool list fills its rows, the FAQ lines up with the rest, the live label is sentence case.
- City pages name each plug (Type 2, CCS2) instead of printing the register's connector code.

## 0.11.0 (2026-12-03)

- New identity around the charging point: a charger display replaces the fuel pylon, with the EIPA median DC and AC prices per kWh, home electricity and fuel for comparison, and the size and power of the network.
- Hero tiles now show the DC and AC medians, the number of 150 kW stations with the most powerful charger, and home electricity, each with its plug.
- Connector codes from EIPA and Open Charge Map are named (CCS2, Type 2, CHAdeMO and others) and drawn as plug icons in the station list, the details panel and the connector filter.
- Charge-blue accent, Oxanium and IBM Plex Sans, one 44px control height and radius, padded select chevrons, accent theme toggle, new logo, icons and sharing image.
- Browser tests visit a sample of the city pages, so the deploy finishes now that EIPA fills in hundreds of cities; the crawl still checks every page.
- No source mentions keys or accounts any more.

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
