/*
 * Crawl of the built site in dist/: every internal link and every sitemap URL
 * resolves to a file, every old Polish path is a redirect page that points at
 * the English-slug page and is not indexed, and the hreflang pairs are
 * reciprocal. Every sitemap page also passes the search checks: a unique
 * title of 50 to 60 characters and description of 140 to 160, one h1, a
 * self-referencing canonical, no noindex, Open Graph tags with an absolute
 * image, JSON-LD that parses with the schema.org context, a BreadcrumbList on
 * inner pages whose names match the visible trail, and FAQPage questions that
 * are shown on the page. Needs only the build, no server.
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
const titles = new Map();
const descriptions = new Map();
const ldTypes = new Map();
const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const metaContent = (page, key) => {
  const match = page.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
  return match ? decode(match[1]) : null;
};

function checkSeo(path, page) {
  const title = decode(page.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (title.length < 50 || title.length > 60) fail(`${path} title is ${title.length} chars`);
  titles.set(title, [...(titles.get(title) ?? []), path]);
  const description = metaContent(page, 'description') ?? '';
  if (description.length < 140 || description.length > 160)
    fail(`${path} description is ${description.length} chars`);
  descriptions.set(description, [...(descriptions.get(description) ?? []), path]);
  const h1 = (page.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) fail(`${path} has ${h1} h1 elements`);
  if (!page.includes(`<link rel="canonical" href="${ORIGIN}${path}">`))
    fail(`${path} canonical is not self-referencing`);
  if (page.includes('name="robots" content="noindex"'))
    fail(`${path} is in the sitemap but noindex`);
  for (const key of ['og:title', 'og:description', 'og:url', 'og:type', 'og:locale']) {
    if (!metaContent(page, key)) fail(`${path} has no ${key}`);
  }
  if (!metaContent(page, 'og:image')?.startsWith(`${ORIGIN}/`))
    fail(`${path} og:image is not absolute`);
  const items = [];
  for (const match of page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const item = JSON.parse(match[1]);
      if (item['@context'] !== 'https://schema.org')
        fail(`${path} JSON-LD context is ${item['@context']}`);
      if (!item['@type']) fail(`${path} JSON-LD item without @type`);
      items.push(item);
      ldTypes.set(item['@type'], (ldTypes.get(item['@type']) ?? 0) + 1);
    } catch (error) {
      fail(`${path} JSON-LD does not parse: ${error.message}`);
    }
  }
  if (items.length === 0) fail(`${path} has no JSON-LD`);
  const crumbs = items.find((item) => item['@type'] === 'BreadcrumbList');
  const inner = path !== '/' && path !== '/en/';
  if (inner && !crumbs) fail(`${path} has no BreadcrumbList`);
  if (crumbs) {
    const trail = page.match(/<nav class="wrap crumbs[^"]*"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
    const visible = [...trail.matchAll(/<(?:a|span)[^>]*>([^<]*)<\/(?:a|span)>/g)].map((m) =>
      decode(m[1]).trim(),
    );
    const names = crumbs.itemListElement.map((entry) => entry.name);
    if (names.join('|') !== visible.join('|'))
      fail(`${path} BreadcrumbList ${names.join(' > ')} does not match the visible trail`);
    crumbs.itemListElement.forEach((entry, index) => {
      if (entry.position !== index + 1 || !entry.item?.startsWith(`${ORIGIN}/`))
        fail(`${path} breadcrumb ${index + 1} is malformed`);
    });
    if (crumbs.itemListElement.at(-1)?.item !== `${ORIGIN}${path}`)
      fail(`${path} breadcrumb does not end at the page`);
  }
  const faq = items.find((item) => item['@type'] === 'FAQPage');
  for (const question of faq?.mainEntity ?? []) {
    const shown = new RegExp(
      `<summary[^>]*>\\s*${question.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</summary>`,
    );
    if (!shown.test(decode(page)))
      fail(`${path} FAQPage question "${question.name}" is not on the page`);
  }
}

for (const path of urls) {
  if (!exists(path)) fail(`sitemap URL ${path} has no file`);
  const page = html(path);
  checkSeo(path, page);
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

for (const [title, paths] of titles) {
  if (paths.length > 1) fail(`title "${title}" is shared by ${paths.join(', ')}`);
}
for (const [description, paths] of descriptions) {
  if (paths.length > 1)
    fail(`description "${description.slice(0, 40)}..." is shared by ${paths.join(', ')}`);
}
if (!readFileSync(join(DIST, 'robots.txt'), 'utf8').includes(`Sitemap: ${ORIGIN}/sitemap.xml`))
  fail('robots.txt does not name the sitemap');
console.log(`JSON-LD: ${[...ldTypes].map(([type, count]) => `${type} ${count}`).join(', ')}`);
console.log(
  `${urls.length} pages, ${links} internal links, ${Object.keys(legacy).length} legacy redirects checked`,
);
if (failures > 0) {
  console.log(`${failures} crawl failure(s)`);
  process.exit(1);
}
console.log('PASS  crawl');
