/*
 * Parser for Eurostat's JSON-stat answers, used for household electricity
 * prices (dataset nrg_pc_204: band 2 500 to 4 999 kWh a year, all taxes and
 * levies included). That band is the one Eurostat treats as the typical home,
 * and it is the price a driver pays when charging from a home wallbox.
 *
 * The dataset is cut by country and half-year; values come back as a flat map
 * keyed by position, which is turned into one series per country here.
 */
import { COUNTRIES, EUROSTAT_TO_WOB } from './countries.mjs';
import { round } from './snapshot.mjs';

export const EUROSTAT_BASE =
  'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_204';

export function eurostatUrl(currency, since) {
  const query = new URLSearchParams({
    format: 'JSON',
    lang: 'en',
    nrg_cons: 'KWH2500-4999',
    unit: 'KWH',
    tax: 'I_TAX',
    currency,
    sinceTimePeriod: since,
  });
  return `${EUROSTAT_BASE}?${query}`;
}

export function parseJsonStat(json) {
  const ids = json.id;
  const sizes = json.size;
  const geoIndex = json.dimension.geo.category.index;
  const timeIndex = json.dimension.time.category.index;
  const geoPos = ids.indexOf('geo');
  const timePos = ids.indexOf('time');
  if (geoPos < 0 || timePos < 0) throw new Error('Eurostat layout changed: no geo or time');

  const stride = (position) => sizes.slice(position + 1).reduce((acc, size) => acc * size, 1);
  const geoStride = stride(geoPos);
  const timeStride = stride(timePos);
  const result = {};
  for (const [geo, g] of Object.entries(geoIndex)) {
    const code = EUROSTAT_TO_WOB[geo] ?? geo;
    if (!(code in COUNTRIES)) continue;
    for (const [period, t] of Object.entries(timeIndex)) {
      const key = String(g * geoStride + t * timeStride);
      const value = json.value[key];
      if (typeof value !== 'number') continue;
      const flag = json.status?.[key] ?? null;
      (result[code] ??= {})[period] = { value, flag };
    }
  }
  return result;
}

export function mergeCurrencies(eur, national) {
  const countries = {};
  for (const code of Object.keys(COUNTRIES)) {
    const periods = new Set([
      ...Object.keys(eur[code] ?? {}),
      ...Object.keys(national[code] ?? {}),
    ]);
    const series = [...periods]
      .sort()
      .map((period) => [
        period,
        round(eur[code]?.[period]?.value ?? null, 4),
        round(national[code]?.[period]?.value ?? null, 4),
      ])
      .filter((row) => row[1] !== null);
    if (series.length === 0) continue;
    const last = series[series.length - 1];
    countries[code] = {
      period: last[0],
      eur: last[1],
      national: last[2],
      provisional: Boolean(eur[code]?.[last[0]]?.flag?.includes('p')),
      series,
    };
  }
  return countries;
}
