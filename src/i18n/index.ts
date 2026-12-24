/*
 * Languages and routes. Polish is served at the root and English under /en/.
 * Every visible string lives in lang/pl.json and lang/en.json under the same
 * keys; t() reads one and fills {placeholders}. The route table pairs each
 * Polish path with its English twin, which drives the language switch,
 * hreflang links and the sitemap.
 */
import en from '../../lang/en.json';
import pl from '../../lang/pl.json';

export type Locale = 'pl' | 'en';
export type Strings = Record<string, string>;
export const LOCALES: Locale[] = ['pl', 'en'];
export const DICTIONARIES: Record<Locale, Strings> = { pl, en };

export const ROUTES = {
  home: { pl: '/', en: '/en/' },
  stations: { pl: '/stations/', en: '/en/stations/' },
  distance: { pl: '/distance/', en: '/en/distance/' },
  compare: { pl: '/compare/', en: '/en/compare/' },
  trip: { pl: '/trip/', en: '/en/trip/' },
  history: { pl: '/history/', en: '/en/history/' },
  cities: { pl: '/cities/', en: '/en/cities/' },
  sources: { pl: '/sources/', en: '/en/sources/' },
  support: { pl: '/support/', en: '/en/support/' },
  accessibility: { pl: '/accessibility/', en: '/en/accessibility/' },
} as const;

export type RouteKey = keyof typeof ROUTES;

export function t(locale: Locale, key: string, params: Record<string, string | number> = {}) {
  const template = DICTIONARIES[locale][key] ?? DICTIONARIES.pl[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function pick(locale: Locale, ...prefixes: string[]): Strings {
  const out: Strings = {};
  for (const [key, value] of Object.entries(DICTIONARIES[locale])) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) out[key] = value;
  }
  return out;
}

export function cityPath(locale: Locale, slug: string) {
  return `${ROUTES.cities[locale]}${slug}/`;
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'pl' ? 'en' : 'pl';
}

export const LEGACY_PATHS: Record<string, RouteKey> = {
  '/stacje/': 'stations',
  '/porownanie/': 'compare',
  '/trasa/': 'trip',
  '/historia/': 'history',
  '/miasta/': 'cities',
  '/zrodla/': 'sources',
  '/wsparcie/': 'support',
  '/dostepnosc/': 'accessibility',
};
export const LEGACY_CITY_PREFIX = '/miasta/';
