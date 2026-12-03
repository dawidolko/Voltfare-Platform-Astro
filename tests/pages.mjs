/*
 * The pages every browser test visits: read from the built sitemap so a new
 * route is covered without editing the tests, plus the 404 page. City pages
 * share one template and run into the hundreds once EIPA is connected, so
 * the browser suites visit only the first few per language; the link crawl
 * still reaches every one of them.
 */
import { readFileSync } from 'node:fs';

export const BASE = process.env.TEST_BASE_URL ?? 'http://localhost:4321';

const CITY_SAMPLE = 3;

export function pagePaths() {
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  const paths = [
    ...new Set(
      [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname),
    ),
  ];
  const seen = new Map();
  return paths.filter((path) => {
    const city = path.match(/^(\/en)?\/(cities|miasta)\/[^/]+\/$/);
    if (!city) return true;
    const key = city[1] ?? 'pl';
    seen.set(key, (seen.get(key) ?? 0) + 1);
    return seen.get(key) <= CITY_SAMPLE;
  });
}
