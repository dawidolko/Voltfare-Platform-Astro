/*
 * Job: household electricity prices per EU country from Eurostat (nrg_pc_204),
 * the price behind "charging at home" in the comparison and trip calculators.
 *
 *   node scripts/fetch/eurostat-electricity.mjs
 *
 * Eurostat needs no key and allows reuse with attribution (CC BY 4.0). Two
 * small requests are made, one in euro and one in national currency, and the
 * snapshot only changes when Eurostat publishes a new half-year.
 */
import { getJson } from './lib/http.mjs';
import { eurostatUrl, mergeCurrencies, parseJsonStat } from './lib/eurostat.mjs';
import { log, writeSnapshot } from './lib/snapshot.mjs';

const JOB = 'eurostat-electricity';
const FILE = 'electricity.json';
const SINCE = '2019-S1';

export async function run() {
  const eurJson = await getJson(eurostatUrl('EUR', SINCE));
  const nacJson = await getJson(eurostatUrl('NAC', SINCE));
  const countries = mergeCurrencies(parseJsonStat(eurJson), parseJsonStat(nacJson));
  if (Object.keys(countries).length < 20) {
    throw new Error(`Eurostat layout changed: only ${Object.keys(countries).length} countries`);
  }
  const changed = await writeSnapshot(FILE, {
    source: 'Eurostat, electricity prices for household consumers (nrg_pc_204)',
    sourceUrl: 'https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table',
    licence: 'CC BY 4.0, source: Eurostat',
    status: 'connected',
    fetchedAt: new Date().toISOString(),
    updated: eurJson.updated ?? null,
    unit: 'price per kWh, all taxes and levies, consumption band 2 500 to 4 999 kWh a year',
    columns: ['period', 'eur', 'national'],
    countries,
  });
  log(JOB, changed ? `written, ${Object.keys(countries).length} countries` : 'no change');
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch((error) => {
    console.error(`::error::[${JOB}] ${error.message}`);
    process.exit(1);
  });
}
