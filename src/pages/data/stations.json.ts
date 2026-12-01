/*
 * Static JSON endpoint with the stations of the connected source (EIPA
 * first, Open Charge Map otherwise), read by the station finder in the
 * browser. With no source connected it is an empty list.
 */
import type { APIRoute } from 'astro';
import { stationSource } from '../../lib/data';

export const GET: APIRoute = () => {
  const source = stationSource();
  return new Response(
    JSON.stringify({
      source: source?.source ?? null,
      fetchedAt: source?.fetchedAt ?? null,
      stations: source?.stations ?? [],
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );
};
