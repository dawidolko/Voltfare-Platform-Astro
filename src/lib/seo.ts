/*
 * Structured data builders for JSON-LD: the site, the web application and
 * the datasets behind the price pages. Each returns a plain object that the
 * base layout serialises into a script tag.
 */
import { AUTHOR_NAME, AUTHOR_URL, SITE_NAME, SITE_URL } from '../config';
import type { Locale } from '../i18n';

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
