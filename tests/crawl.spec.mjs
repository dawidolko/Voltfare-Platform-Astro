/*
 * Crawl of the built site in dist/: every internal link and every sitemap URL
 * resolves to a file, every old Polish path is a redirect page that points at
 * the English-slug page and is not indexed, and the hreflang pairs are
 * reciprocal. Needs only the build, no server.
 *
 *   npm run build && node tests/crawl.spec.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = process.env.CRAWL_DIR ?? 'dist';
const ORIGIN = 'https://voltfare.dawidolko.pl';
let failures = 0;
const fail = (message) => {
  failures += 1;
  console.log(`FAIL  ${message}`);
};

const fileFor = (pathname) => {
  const clean = decodeURIComponent(pathname);
  if (clean.endsWith('/')) return join(DIST, clean, 'index.html');
  return join(DIST, clean);
};
const exists = (pathname) => existsSync(fileFor(pathname));
const html = (pathname) => readFileSync(fileFor(pathname), 'utf8');

const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
let links = 0;

for (const path of urls) {
  if (!exists(path)) fail(`sitemap URL ${path} has no file`);
  const page = html(path);
  for (const match of page.matchAll(/<a [^>]*href="([^"#]*)(#[^"]*)?"/g)) {
    const href = match[1];
    if (!href || /^(https?:|mailto:|tel:)/.test(href)) continue;
    links += 1;
    const target = new URL(href, ORIGIN + path).pathname;
    if (!exists(target)) fail(`${path} links to ${href} which does not exist`);
  }
  const alternates = new Map(
    [...page.matchAll(/<link rel="alternate" hreflang="(\w[\w-]*)" href="([^"]+)"/g)].map((m) => [
      m[1],
      new URL(m[2]).pathname,
    ]),
  );
  for (const lang of ['pl', 'en']) {
    const other = alternates.get(lang);
    if (!other || !exists(other)) {
      fail(`${path} hreflang ${lang} -> ${other} missing`);
      continue;
    }
    const back = new Map(
      [...html(other).matchAll(/<link rel="alternate" hreflang="(\w[\w-]*)" href="([^"]+)"/g)].map(
        (m) => [m[1], new URL(m[2]).pathname],
      ),
    );
    if (back.get('pl') !== alternates.get('pl') || back.get('en') !== alternates.get('en')) {
      fail(`${path} hreflang pair with ${other} is not reciprocal`);
    }
  }
}

const legacy = {
  '/stacje/': '/stations/',
  '/porownanie/': '/compare/',
  '/trasa/': '/trip/',
  '/historia/': '/history/',
  '/miasta/': '/cities/',
  '/zrodla/': '/sources/',
  '/wsparcie/': '/support/',
  '/dostepnosc/': '/accessibility/',
};
for (const [from, to] of Object.entries(legacy)) {
  if (!exists(from)) {
    fail(`old path ${from} has no redirect page`);
    continue;
  }
  const page = html(from);
  if (!page.includes(`http-equiv="refresh" content="0; url=${to}"`))
    fail(`${from} does not redirect to ${to}`);
  if (!page.includes(`rel="canonical" href="${ORIGIN}${to}"`))
    fail(`${from} canonical is not ${to}`);
  if (!page.includes('name="robots" content="noindex"')) fail(`${from} is not noindex`);
  if (urls.includes(from)) fail(`${from} is in the sitemap`);
}
for (const match of urls.filter((path) => /^\/cities\/[^/]+\/$/.test(path))) {
  const old = match.replace('/cities/', '/miasta/');
  if (!exists(old) || !html(old).includes(`url=${match}`))
    fail(`old city path ${old} does not redirect`);
}

console.log(
  `${urls.length} pages, ${links} internal links, ${Object.keys(legacy).length} legacy redirects checked`,
);
if (failures > 0) {
  console.log(`${failures} crawl failure(s)`);
  process.exit(1);
}
console.log('PASS  crawl');
