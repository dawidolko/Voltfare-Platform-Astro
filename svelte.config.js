/*
 * Svelte configuration for the islands, using Astro's preprocessor so
 * TypeScript works inside <script lang="ts"> blocks.
 */
import { vitePreprocess } from '@astrojs/svelte';

export default {
  preprocess: vitePreprocess(),
};
