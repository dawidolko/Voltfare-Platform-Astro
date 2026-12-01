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
  build: { format: 'directory' },
  integrations: [svelte()],
  devToolbar: { enabled: false },
  vite: {
    build: { chunkSizeWarningLimit: 1200 },
  },
});
