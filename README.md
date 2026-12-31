<p align="center">
  <a href="https://voltfare.dawidolko.pl"><img src="docs/readme/banner.webp" alt="Voltfare: what charging an electric car really costs" width="100%"></a>
</p>

# Voltfare

> What charging an electric car really costs

Voltfare answers one question: how much does 100 km cost on electricity, and how much on petrol? It puts the fuel prices of the EU Weekly Oil Bulletin next to the household electricity price from Eurostat and, as soon as the registers are connected, the prices of public chargers in Poland. Every number shows its source and the date of its data. It is free, has no ads and no tracking, and is published in Polish and English.

[![Deploy](https://github.com/dawidolko/Voltfare-Platform-Astro/actions/workflows/deploy.yml/badge.svg)](https://github.com/dawidolko/Voltfare-Platform-Astro/actions/workflows/deploy.yml)
![Astro 7](https://img.shields.io/badge/Astro-7-2f3b52) ![Svelte 5](https://img.shields.io/badge/Svelte-5-2f3b52) ![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-2f3b52) ![WCAG 2.2 AA](https://img.shields.io/badge/WCAG_2.2-AA-16A34A) ![Version](https://img.shields.io/github/v/release/dawidolko/Voltfare-Platform-Astro?label=version&color=blue) ![License](https://img.shields.io/badge/License-MIT-green)

**[Live site](https://voltfare.dawidolko.pl)** · [Screenshots](#screenshots) · [Getting started](#getting-started)

## Features

- **Electric or petrol**: the cost of 100 km on home charging, public AC and DC charging and petrol, with your own consumption, price and yearly distance
- **Trip cost**: a long route split into charging stops with the cost of each stop
- **Price history**: the Polish and EU electricity price by half-year and the fuel price by week
- **Charger finder**: the cheapest kWh near you on a map with a table alternative, filtered by city, connector and power, with every search kept in the address
- **City pages**: a prerendered page per city with its cheapest chargers and a link to the city on the map
- **Every country in the EU**: petrol, diesel and LPG prices in a ticker, converted to the national currency
- **A photographic home page**: a charger in Poland (public domain, credited on the Sources page) with four live tiles, the price board, a sortable European comparison, how it works and an FAQ
- **Made for a phone too**: the list of chargers before the map, tables that fold into rows with every price in view, the result of a calculator in sight while its fields change, a drawer for the menu, floating buttons that slide away while the page is read
- **Inner pages that navigate**: a sticky strip of section tabs on the long pages, sortable and paginated lists with the page in the URL, a map with large zoom, reset and full-screen buttons and a details panel
- **Accessible and bilingual**: WCAG 2.2 AA in both themes, full keyboard use, Polish at `/` and English at `/en/`, the same English slugs in both (`/compare/`, `/en/compare/`); the old Polish paths redirect

## Screenshots

| Home, light                                                   | Home, dark                                                  |
| ------------------------------------------------------------- | ----------------------------------------------------------- |
| ![Home page, light theme](docs/readme/home-desktop-light.png) | ![Home page, dark theme](docs/readme/home-desktop-dark.png) |

| Electric or petrol                                       | Price history                                          |
| -------------------------------------------------------- | ------------------------------------------------------ |
| ![The calculator](docs/readme/compare-desktop-light.png) | ![Price history](docs/readme/history-desktop-dark.png) |

| Data sources, light                                    | Data sources, dark                                    |
| ------------------------------------------------------ | ----------------------------------------------------- |
| ![Data sources](docs/readme/sources-desktop-light.png) | ![Data sources](docs/readme/sources-desktop-dark.png) |

| Phone, light                                                            | Phone, dark                                                           |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![Home page on a phone, light theme](docs/readme/home-mobile-light.png) | ![Home page on a phone, dark theme](docs/readme/home-mobile-dark.png) |

## Data Sources

| Source                 | What it gives                                                | State     |
| ---------------------- | ------------------------------------------------------------ | --------- |
| EU Weekly Oil Bulletin | Petrol, diesel and LPG prices with taxes in every EU country | Connected |
| Eurostat `nrg_pc_204`  | Household electricity price, half-yearly                     | Connected |
| EIPA (UDT)             | Polish charging stations and ad hoc prices                   | Connected |
| Open Charge Map        | Charger locations and connectors                             | Connected |

The jobs in `scripts/fetch/` write JSON snapshots into `data/`; a scheduled GitHub Actions workflow runs them every three hours, validates their shape, commits what changed and redeploys. A source that changes its layout fails the run instead of publishing wrong numbers, and a snapshot older than three refresh intervals is labelled as stale on the site. The terms of each source are in [`.docs/data-sources.md`](.docs/data-sources.md). Names of the keys are in `.env.example`; no value is ever committed.

## Technology Stack

| Area      | Choice                                                           |
| --------- | ---------------------------------------------------------------- |
| Framework | Astro 7, fully static, with Svelte 5 islands, TypeScript         |
| Controls  | Bits UI (headless), styled in `src/styles/controls.css`          |
| Map       | MapLibre GL on OpenFreeMap tiles                                 |
| Data jobs | Node 24 scripts, scheduled GitHub Actions                        |
| Tests     | Node test runner, Playwright with axe-core                       |
| Hosting   | GitHub Pages, custom domain, Content-Security-Policy by meta tag |

## Design

A public charging point. The home page draws a navy charger whose display shows today's median DC and AC prices per kWh from the EIPA register in a pale LCD cyan, with home electricity and fuel below for comparison; the hero tiles are small charger displays with the plug each price belongs to (CCS2, Type 2) and the number of 150 kW stations. Every connector code in the registers is named and drawn as its plug. Charge blue, the colour of the European charging sign, is the one accent; green only marks a live source. Archivo, a grotesque with a width axis, sets the text and, expanded and heavy, the headings, like the lettering on a charger's nameplate; Oxanium, a squared face close to a segment display, sets prices, power and the wordmark. Results, the station details and city prices are drawn as charger displays. Inner pages put the data date and source on a small display in the page header and, where there are four sections or more, the sections in a sticky strip of tabs. Form fields share label, control and hint rows, controls share one 44px height and one radius, and both themes set `color-scheme`.

## Getting Started

```bash
nvm use 24
npm ci
npm run dev            # http://localhost:4321
npm run fetch:all      # refresh the snapshots in data/
npm run verify         # secrets scan, typecheck, lint, formatting, tests, build
node .tools/scripts/serve.mjs &   # serve dist/ on 4321
npm run test:browser   # theme, flows and overflow, axe on every page, the controls
```

## Accessibility

Landmarks, a single h1, a skip link, visible focus, keyboard use for every control (the map has a table beside it), reduced motion and a mobile menu in a modal dialog that keeps focus and closes on Escape. The selects, the search fields, the choice buttons, the sliders, the tabs and the hints stand on Bits UI and follow the WAI-ARIA patterns. axe-core runs on every page in both themes in CI. The shared accessibility panel adjusts text size and contrast; it does not make a site WCAG compliant and this one does not claim it does. The statement is at `/accessibility/`.

## Project Structure

```
Voltfare-Platform-Astro/
├── .docs/               Architecture, data sources, roadmap, TODO
├── .github/workflows/   deploy.yml and update-data.yml
├── .tools/scripts/      check-secrets, serve, screenshots, brand assets
├── data/                Snapshots written by the fetch jobs
├── docs/readme/         Banner and screenshots
├── lang/                pl.json and en.json
├── public/              Icons, social image, a11y panel, llms.txt
├── scripts/fetch/       One job per data source
├── src/                 Pages, views, components, libraries
└── tests/               Unit, theme, flow, control and axe tests
```

## Deployment

Pushes to `main` run the quality gates and publish to GitHub Pages at the domain in `CNAME` (DNS: CNAME `voltfare` to `dawidolko.github.io`).

## Support

Voltfare is free, without ads and without tracking. You can support it through [GitHub Sponsors](https://github.com/sponsors/dawidolko) (monthly or one-time) or [Buy Coffee](https://buycoffee.to/dawidolko) (one-time, BLIK or card).

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl). The data belongs to its sources and is used under their terms.

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
