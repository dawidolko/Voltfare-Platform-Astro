/*
 * sitemap.xml with every page in both languages and their hreflang pairs.
 * Written by hand rather than with the sitemap integration because the Polish
 * and English slugs differ (/porownanie/ and /en/compare/).
 */
import type { APIRoute } from 'astro';
import { SITE_URL } from '../config';
import { cityPath, LOCALES, ROUTES } from '../i18n';
import { cities, oil } from '../lib/data';

export const GET: APIRoute = () => {
  const lastmod = oil().bulletinDate;
  const pairs: { pl: string; en: string }[] = [
    ...Object.values(ROUTES),
    ...cities().map((group) => ({
      pl: cityPath('pl', group.slug),
      en: cityPath('en', group.slug),
    })),
  ];
  const entries = pairs.flatMap((pair) =>
    LOCALES.map(
      (locale) => `  <url>
    <loc>${SITE_URL}${pair[locale]}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}${pair.pl}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}${pair.en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${pair.pl}"/>
  </url>`,
    ),
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
