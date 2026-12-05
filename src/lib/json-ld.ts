/*
 * Serialises a structured data object for a <script type="application/ld+json">
 * tag. JSON.stringify alone leaves "<", ">" and "&" as they are, so a value
 * such as a station or city name holding "</script>" would close the tag;
 * these characters and the two JavaScript line separators are written as
 * \u escapes, which JSON parsers read back as the same text.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
