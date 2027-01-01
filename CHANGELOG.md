# Changelog

## 0.14.1 (2027-01-01)

- On phones the support and accessibility buttons stand in the right corner, where lines of text end, instead of on the left, where every line begins. They slide away while the page is scrolled down and come back on scrolling up, at the top, at the end and on keyboard focus. The result bar, the notice about a new version and the last rows of the footer leave that corner free, and the footer is shorter. On wider screens nothing changes.
- Support has two choices, GitHub Sponsors and Buy Coffee. The empty place kept for a Patronite link is gone, together with its texts.

## 0.14.0 (2026-12-31)

Fields that are quicker to use, prices in full view on a phone, shorter pages.

- Charger finder: the city is typed, not looked for among more than a thousand places in a list, and "lodz" finds Łódź. Choosing a city moves the map there. The filters, the order and the page stay in the address, so a search can be saved or sent.
- Charger finder on a phone: the list comes first and shows the DC price, the AC price and the power of every charger without scrolling sideways; one tap switches to the map.
- The panel beside the map lists the best stations of the current order until one is chosen, instead of standing empty. Column headers sort the list.
- Electric or petrol and trip cost: the unit stands inside its field, the fuel is a choice of three buttons, percentages are sliders, countries are found by typing in Polish, English or their own language. On a phone the result stays at the bottom of the screen while the fields change.
- The trip plan says after how many kilometres each stop comes.
- Price history: every chart has its table one tap away, the axis is readable on a phone and uses the decimal comma in Polish, and the range is a choice of three buttons. The page buttons under the tables show their names again.
- Distance to chargers: six cities to start from, so the list beside the map is not empty.
- Home: the EU comparison is one table that sorts by petrol, diesel or home electricity, with Poland always in it. The page is a fifth shorter on a computer and a sixth on a phone.
- City pages: the same charger registered several times takes one row with the count, the cheapest price names its station, and a link opens the city on the map.
- Tables: rows without a price stay at the end in both directions, and the search ignores Polish letters.
- The phone menu is a drawer that keeps the page behind it in place; it closes with its button, Escape, a tap beside it or a swipe.
- Sections no longer fade in while the page is scrolled.

## 0.13.1 (2026-12-26)

New pictures for shared links.

- Shared links have a new picture: the page itself above a band with the logo, the name and the address.

## 0.13.0 (2026-12-25)

How far it is to the nearest charger.

- New page "Ile km do ładowarki" / "Distance to chargers": an address, your position or a click on the map sets the start; the ten closest chargers are measured by road (OSRM), with driving time, price and the route drawn on the map. A range left in the battery marks what is out of reach, and a link hands the route to Google Maps. If the routing server is silent, distances fall back to a straight line and the page says so.
- The update notice fits a phone: the words and the close button on one row, "Refresh" over the full width below, so nothing runs out of the box at 320 px.
- The support button hides while the accessibility panel is open, so the two no longer stand on each other.

## 0.12.0 (2026-12-07)

- Support: the footer has a support block with GitHub Sponsors and Buy Coffee as two equal buttons, the header a heart pill that opens a small panel with both (the open menu ends with the same two options), the support page offers Buy Coffee next to GitHub Sponsors, and the shared floating support button sits above the accessibility button. `.github/FUNDING.yml` lists both.
- Installable app: per-language web app manifests (`manifest.webmanifest` replaces `site.webmanifest`, plus `manifest-en.webmanifest`) with a maskable icon, a hand-written service worker (`public/sw.js`, content-hashed `/_astro/` files cache-first, pages and data network-first, offline fallback to the start pages) stamped with the build version after the build, a notice when a new version is ready, and an install button in the footer that appears only when the browser offers installation.
- Header: from 1001 to 1279 px the theme toggle and the support pill show only their icons and the links sit closer, so the bar stays on one line; before, it wrapped onto two lines between 1001 and about 1045 px in Polish.
- The footer ends with room for the floating buttons below 1260 px, and its buttons are 44 px high.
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
