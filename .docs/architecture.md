# Architecture

A scheduled job reads station data and prices, keeps a price history and writes snapshots into `data/`. Astro prerenders the city pages; the map and the calculators are Svelte islands that read the snapshots in the browser.

## Stack

- **Framework:** Astro 5 with Svelte 5 islands, TypeScript
- **Map:** MapLibre GL with clustering
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages
