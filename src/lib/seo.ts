/*
 * Search metadata helpers. Structured data builders for JSON-LD (the site,
 * its author, the web application, the datasets behind the price pages, the
 * home FAQ and the breadcrumb trail), each a plain object that the base
 * layout serialises into a script tag; the breadcrumb trail of a route, which
 * the layout also renders as a visible list; and fit(), which picks the first
 * of several wordings whose length suits a title or a description.
 */
import { AUTHOR_NAME, AUTHOR_URL, REPO_URL, SITE_NAME, SITE_URL } from '../config';
import { type Locale, ROUTES, type RouteKey, t } from '../i18n';

export interface Crumb {
  name: string;
  path: string;
}

const author = { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_URL };

export function websiteLd(locale: Locale, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: locale === 'pl' ? `${SITE_URL}/` : `${SITE_URL}/en/`,
    inLanguage: locale === 'pl' ? 'pl-PL' : 'en',
    description,
    author,
  };
}

export function appLd(locale: Locale, name: string, url: string, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    url,
    description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    inLanguage: locale === 'pl' ? 'pl-PL' : 'en',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    author,
  };
}

export interface DatasetInput {
  name: string;
  description: string;
  url: string;
  sourceName: string;
  sourceUrl: string;
  licence?: string;
  dateModified?: string | null;
  temporalCoverage?: string;
  spatialCoverage: string;
}

export function datasetLd(input: DatasetInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: input.name,
    description: input.description,
    url: input.url,
    isAccessibleForFree: true,
    creator: author,
    isBasedOn: { '@type': 'CreativeWork', name: input.sourceName, url: input.sourceUrl },
    ...(input.licence ? { license: input.licence } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    ...(input.temporalCoverage ? { temporalCoverage: input.temporalCoverage } : {}),
    spatialCoverage: { '@type': 'Place', name: input.spatialCoverage },
  };
}

export function personLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${AUTHOR_URL}/#person`,
    name: AUTHOR_NAME,
    url: AUTHOR_URL,
    jobTitle: 'Fullstack / AI Developer',
    sameAs: ['https://github.com/dawidolko', REPO_URL],
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function crumbsFor(locale: Locale, route?: RouteKey, extra: Crumb[] = []): Crumb[] {
  if (!route || route === 'home') return [];
  const label = route === 'accessibility' ? 'footer.accessibility' : `nav.${route}`;
  return [
    { name: t(locale, 'crumbs.home'), path: ROUTES.home[locale] },
    { name: t(locale, label), path: ROUTES[route][locale] },
    ...extra,
  ];
}

export function breadcrumbLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: new URL(crumb.path, SITE_URL).href,
    })),
  };
}

export function fit(candidates: string[], min: number, max: number) {
  const inRange = candidates.find((text) => text.length >= min && text.length <= max);
  if (inRange) return inRange;
  return candidates.find((text) => text.length <= max) ?? candidates[candidates.length - 1];
}
