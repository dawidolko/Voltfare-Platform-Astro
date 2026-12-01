# Voltfare

> ⚡ **What charging an electric car really costs**

Voltfare does for electric cars what fuel price sites do for petrol: it shows where charging is cheapest right now and what a trip really costs. In Poland it reads the alternative fuel infrastructure register (EIPA) kept by the Office of Technical Inspection, which publishes prices per charging point. Elsewhere it shows the stations from Open Charge Map and compares the cost of driving on electricity with the petrol prices of the EU Weekly Oil Bulletin.

![Status](https://img.shields.io/badge/status-planning-orange) ![Version](https://img.shields.io/badge/version-0.1.0-blue) ![Astro 5](https://img.shields.io/badge/Astro_5-2f3b52) ![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-2f3b52) ![License](https://img.shields.io/badge/License-MIT-green)

**Status:** planning. This release (v0.1.0) holds the plan, the structure and the data sources; the application is built in the next releases. Planned address: [voltfare.dawidolko.pl](https://voltfare.dawidolko.pl).

---

## 🎯 Planned Features

- **Cheapest kWh near you**: AC and DC prices per station, filtered by connector and power
- **Electric vs petrol**: the cost of 100 km for your car on public charging, home charging and petrol, with your own consumption
- **Trip cost**: a route split into charging stops with the price of each stop
- **Price history**: how the price at a station and the national average changed over time
- **City pages**: a prerendered page per city with its cheapest stations, good for search

## 🌍 Poland First, Then Everywhere

Polish prices come from EIPA. Station locations for the rest of Europe come from Open Charge Map, and petrol prices for every EU country from the Weekly Oil Bulletin, so the electric-versus-petrol comparison works across the EU.

## 📡 Data Sources

| Source                 | What it gives                                           | Access                                                                   | Terms                                                |
| ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- |
| EIPA (UDT)             | Polish charging stations, points, connectors and prices | To confirm: public map; third-party API access is being checked with UDT | Public register                                      |
| Open Charge Map API    | Charging station locations worldwide                    | Free key                                                                 | Open data, attribution required (licence per source) |
| EU Weekly Oil Bulletin | Petrol and diesel prices per EU country                 | Public download                                                          | European Commission reuse policy                     |

Data refresh: **every three hours**. Every screen names its source and the time of the last update. The terms of each source are checked again before launch.

The jobs read these keys from the environment (GitHub Actions secrets). Their names are in `.env.example`; no value is ever committed.

- `OPEN_CHARGE_MAP_API_KEY`

## 🏗️ Architecture

A scheduled job reads station data and prices, keeps a price history and writes snapshots into `data/`. Astro prerenders the city pages; the map and the calculators are Svelte islands that read the snapshots in the browser.

## 🛠️ Technology Stack

| Area      | Choice                                    |
| --------- | ----------------------------------------- |
| Framework | Astro 5 with Svelte 5 islands, TypeScript |
| Map       | MapLibre GL with clustering               |
| Data jobs | Node 24 scripts, scheduled GitHub Actions |
| Hosting   | GitHub Pages                              |

## 🎨 Design

Clean and electric: white space, a single neon-green accent, a price ticker and a big kWh number per station like a fuel price pylon.

## 📁 Project Structure

```
Voltfare-Platform-Astro/
├── .docs/                 Architecture, data sources and roadmap notes
├── .github/FUNDING.yml    GitHub Sponsors button
├── data/                  Snapshots written by the fetch jobs (JSON), committed
├── docs/readme/           Banner and screenshots for this README
├── lang/                  pl.json and en.json, every visible string
├── public/                Static files served as they are
├── scripts/fetch/         One job per data source, run on a schedule
├── src/                   The application
├── .env.example           Names of the keys the jobs need (values never in git)
├── AGENTS.md              Rules for coding agents working in this repository
├── CHANGELOG.md
├── CNAME                  voltfare.dawidolko.pl
└── LICENSE
```

## 🗺️ Roadmap

- [x] **v0.1.0**: plan, data sources, structure
- [ ] **v0.2.0**: data jobs and the first snapshots in `data/`
- [ ] **v0.3.0**: the main screens in Polish and English
- [ ] **v0.4.0**: accessibility pass, tests, SEO
- [ ] **v1.0.0**: public launch at [voltfare.dawidolko.pl](https://voltfare.dawidolko.pl)

## 🔗 Related Projects

- **[Fleetscope](https://fleetscope.dawidolko.pl)**: what the roads really drive
- **[Revline](https://revline.dawidolko.pl)**: motoring news and recalls

## 💖 Support

Voltfare will be free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko).

## 📄 License

MIT, see [LICENSE](LICENSE). The data belongs to its sources and is used under their terms listed above.

## 👨‍💻 Author

**Dawid Olko**: [dawidolko.pl](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
