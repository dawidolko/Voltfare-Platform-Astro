/*
 * Helpers for the texts the islands receive: reader() fills {placeholders} in
 * the strings a page passed down, and fold() reduces a text to plain lower
 * case letters so a search for "lodz" finds Łódź.
 */

export type Reader = (key: string, params?: Record<string, string | number>) => string;

export function reader(strings: Record<string, string>): Reader {
  return (key, params = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );
}

export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[łŁ]/g, 'l')
    .toLowerCase()
    .trim();
}
