/*
 * Number, money and date formatting per language, shared by pages and
 * islands. Country names come from Intl.DisplayNames so they follow the
 * visitor's language without a hand-written list; countryAliases() gives the
 * names in both languages and the code, for the search in a country field.
 */

export function daysSince(iso: string | null | undefined, now = new Date()): number | null {
  if (!iso) return null;
  const then = new Date(iso.length === 7 ? `${iso}-01` : iso).getTime();
  return Number.isNaN(then) ? null : (now.getTime() - then) / 86_400_000;
}

export function isStale(
  iso: string | null | undefined,
  refreshDays: number,
  now = new Date(),
): boolean {
  const age = daysSince(iso, now);
  return age !== null && age > refreshDays * 3;
}

export type Lang = 'pl' | 'en';

const tags: Record<Lang, string> = { pl: 'pl-PL', en: 'en-GB' };

export function money(lang: Lang, value: number | null, currency: string, digits = 2) {
  if (value === null || !Number.isFinite(value)) return '–';
  return new Intl.NumberFormat(tags[lang], {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function number(lang: Lang, value: number | null, digits = 2) {
  if (value === null || !Number.isFinite(value)) return '–';
  return new Intl.NumberFormat(tags[lang], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function integer(lang: Lang, value: number | null) {
  if (value === null || !Number.isFinite(value)) return '–';
  return new Intl.NumberFormat(tags[lang], { maximumFractionDigits: 0 }).format(value);
}

export function currencySymbol(lang: Lang, currency: string) {
  const part = new Intl.NumberFormat(tags[lang], { style: 'currency', currency })
    .formatToParts(0)
    .find((item) => item.type === 'currency');
  return part?.value ?? currency;
}

export function date(lang: Lang, iso: string | null) {
  if (!iso) return '–';
  return new Intl.DateTimeFormat(tags[lang], {
    dateStyle: 'long',
    timeZone: 'Europe/Warsaw',
  }).format(new Date(iso));
}

export function dateMedium(lang: Lang, iso: string | null) {
  if (!iso) return '–';
  return new Intl.DateTimeFormat(tags[lang], {
    dateStyle: 'medium',
    timeZone: 'Europe/Warsaw',
  }).format(new Date(iso));
}

export function dateTime(lang: Lang, iso: string | null) {
  if (!iso) return '–';
  return new Intl.DateTimeFormat(tags[lang], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Warsaw',
  }).format(new Date(iso));
}

export function halfYear(period: string | null, template: string) {
  if (!period) return '–';
  const [year, half] = period.split('-S');
  return template
    .replace('{roman}', half === '1' ? 'I' : 'II')
    .replace('{half}', half)
    .replace('{year}', year);
}

export function countryName(lang: Lang, code: string, euLabel = 'EU') {
  if (code === 'EU') return euLabel;
  try {
    return new Intl.DisplayNames([tags[lang]], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function countryAliases(code: string) {
  return [code, countryName('pl', code), countryName('en', code)];
}
