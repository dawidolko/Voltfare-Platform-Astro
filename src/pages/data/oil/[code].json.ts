/*
 * Static endpoints /data/oil/<code>.json: one country's weekly petrol and
 * diesel prices in its own currency, loaded by the history page when the
 * visitor switches country.
 */
import { countryCodes } from '../../../lib/data';
import { fuelHistory } from '../../../lib/history';

export function getStaticPaths() {
  return countryCodes().map((code) => ({ params: { code } }));
}

export function GET({ params }: { params: { code: string } }) {
  return new Response(JSON.stringify(fuelHistory(params.code)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
