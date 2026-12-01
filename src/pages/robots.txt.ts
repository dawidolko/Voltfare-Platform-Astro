/*
 * robots.txt: everything may be crawled; the sitemap address is absolute.
 */
import type { APIRoute } from 'astro';
import { SITE_URL } from '../config';

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain' },
  });
