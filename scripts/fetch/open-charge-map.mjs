/*
 * Job: charging station locations from Open Charge Map, used where EIPA is
 * not connected and as the base for countries outside Poland.
 *
 *   OPEN_CHARGE_MAP_API_KEY=... node scripts/fetch/open-charge-map.mjs
 *
 * The API needs a free key, sent in the X-API-Key header so it never lands in
 * a URL or a log. Without the key the job logs that, writes a "not connected"
 * snapshot once, and the site labels the station map as waiting for its
 * source. One country query and one reference data query per run, every three
 * hours, is well inside fair use. Data is CC BY 4.0 or the data provider's own
 * licence, and the provider is shown next to every station.
 */
import { getJson } from './lib/http.mjs';
import { normaliseOcm, providerLicences } from './lib/ocm.mjs';
import { log, readSnapshot, writeSnapshot } from './lib/snapshot.mjs';

const JOB = 'open-charge-map';
const FILE = 'open-charge-map.json';
const API = 'https://api.openchargemap.io/v3';
const COUNTRY = process.env.OCM_COUNTRY ?? 'PL';
const META = {
  source: 'Open Charge Map',
  sourceUrl: 'https://openchargemap.org/',
  licence: 'CC BY 4.0 or the licence of each data provider, attribution required',
};

export async function run() {
  const key = process.env.OPEN_CHARGE_MAP_API_KEY?.trim();
  if (!key) {
    log(JOB, 'OPEN_CHARGE_MAP_API_KEY is not set, skipping');
    const previous = await readSnapshot(FILE);
    if (!previous) {
      await writeSnapshot(FILE, {
        ...META,
        status: 'not-connected',
        missing: 'OPEN_CHARGE_MAP_API_KEY',
        fetchedAt: null,
        country: COUNTRY,
        stations: [],
      });
    }
    return false;
  }

  const headers = { 'X-API-Key': key };
  const reference = await getJson(`${API}/referencedata/`, { headers });
  const query = new URLSearchParams({
    output: 'json',
    countrycode: COUNTRY,
    maxresults: '10000',
    compact: 'true',
    verbose: 'false',
  });
  const pois = await getJson(`${API}/poi/?${query}`, { headers, timeout: 180_000 });
  const stations = normaliseOcm(pois, reference);
  if (stations.length === 0) throw new Error('Open Charge Map returned no stations');

  const changed = await writeSnapshot(FILE, {
    ...META,
    status: 'connected',
    fetchedAt: new Date().toISOString(),
    country: COUNTRY,
    providers: providerLicences(reference),
    stations,
  });
  log(JOB, `${stations.length} stations, ${changed ? 'written' : 'no change'}`);
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch((error) => {
    console.error(`::error::[${JOB}] ${error.message}`);
    process.exit(1);
  });
}
