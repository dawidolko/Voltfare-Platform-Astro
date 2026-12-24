/*
 * Astro configuration: a fully static build for GitHub Pages at the custom
 * domain in CNAME, Svelte for the interactive islands, and directory-style
 * URLs with a trailing slash so every route is a folder with index.html.
 */
import svelte from '@astrojs/svelte';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://voltfare.dawidolko.pl',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  security: {
    csp: {
      scriptDirective: { resources: ["'self'"] },
      styleDirective: { resources: ["'self'"] },
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob: https://tiles.openfreemap.org",
        "font-src 'self' data:",
        "connect-src 'self' https://tiles.openfreemap.org https://router.project-osrm.org https://nominatim.openstreetmap.org",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
  integrations: [svelte()],
  devToolbar: { enabled: false },
  vite: {
    build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 },
  },
});
