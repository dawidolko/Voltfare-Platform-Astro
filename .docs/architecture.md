# Architecture

A scheduled job reads station data and prices, keeps a price history and writes snapshots into `data/`. Astro prerenders the city pages; the map and the calculators are Svelte islands that read the snapshots in the browser.

## Stack

- **Framework:** Astro 5 with Svelte 5 islands, TypeScript
- **Map:** MapLibre GL with clustering
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages

## Installable app

- **Manifests:** `public/manifest.webmanifest` (Polish, start `/`) and `public/manifest-en.webmanifest` (English, start `/en/`), both with `id` and `scope` `/`. `src/layouts/Base.astro` links the one of the page's language.
- **Service worker:** `public/sw.js`, registered by `public/pwa.js` on every page. Files under `/_astro/` carry a content hash, so they are served cache-first; everything else on the same origin (pages, JSON snapshots, images) is network-first, with the cached copy used only offline and the language start page as the fallback for an uncached page. Cross-origin requests (map tiles) are never touched. The start pages, `pwa.js` and the support button are cached at install.
- **Versions:** `npm run build` ends with `.tools/scripts/stamp-sw.mjs dist`, which writes the commit SHA (a timestamp locally) into the cache name and strips the header comments of `sw.js` and `pwa.js`. A new worker deletes older caches once it takes over; it waits until the reader accepts the "new version" notice.
- **Install button:** `pwa.js` sets `<html data-pwa="prompt">` when the browser offers installation (or `ios`, where a click explains Share, then Add to Home Screen), and only then the footer's install button is shown.

## Support placements

- Footer: `src/components/SupportLinks.astro`, GitHub Sponsors and Buy Coffee as two equal buttons with `data-support` attributes.
- Header: `src/components/NavSupport.astro`, a heart pill with a panel (hover, focus or click; Escape, a click elsewhere or focus leaving closes it); icon only from 1001 to 1279 px, and at 1000 px and below the same options end the open menu.
- Support page: both buttons in `src/views/SupportView.astro`.
- Floating button: `public/support/` is a byte-identical copy of the shared master (ignored by Prettier and ESLint), loaded next to the accessibility panel; the footer keeps 8rem of bottom padding below 1260 px so neither button covers it.
- The links live in `src/config.ts` (`SPONSORS_URL`, `COFFEE_URL`); Patronite appears only once `PATRONITE_URL` is set.
