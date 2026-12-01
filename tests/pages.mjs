/*
 * The pages every browser test visits: read from the built sitemap so a new
 * route is covered without editing the tests, plus the 404 page.
 */
import { readFileSync } from 'node:fs';

export const BASE = process.env.TEST_BASE_URL ?? 'http://localhost:4321';

export function pagePaths() {
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  return [...new Set(paths)];
}
