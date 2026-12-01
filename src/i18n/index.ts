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
  stations: { pl: '/stacje/', en: '/en/stations/' },
  compare: { pl: '/porownanie/', en: '/en/compare/' },
  trip: { pl: '/trasa/', en: '/en/trip/' },
  history: { pl: '/historia/', en: '/en/history/' },
  cities: { pl: '/miasta/', en: '/en/cities/' },
  sources: { pl: '/zrodla/', en: '/en/sources/' },
  support: { pl: '/wsparcie/', en: '/en/support/' },
  accessibility: { pl: '/dostepnosc/', en: '/en/accessibility/' },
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
