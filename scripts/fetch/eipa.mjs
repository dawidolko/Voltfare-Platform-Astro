/*
 * Job: Polish public charging stations with their ad hoc prices from EIPA, the
 * alternative fuel infrastructure register kept by UDT.
 *
 *   EIPA_DATA_URL=... node scripts/fetch/eipa.mjs
 *
 * EIPA data is free for commercial and non-commercial use and may be shown on
 * other websites, but the files are only handed out to a registered end-user
 * account (https://eipa.udt.gov.pl/reader/register), with an hourly download
 * limit. The account's download address is the secret EIPA_DATA_URL, with
 * {file} where the file name goes, for example .../{file}.json. Without it
 * the job logs that and writes a "not connected" snapshot, and the site says
 * so instead of showing prices. Six files every three hours stays far inside
 * the limit. The register is never scraped from the public map.
 */
import { getJson } from './lib/http.mjs';
import { normaliseEipa } from './lib/eipa.mjs';
import { log, readSnapshot, writeSnapshot } from './lib/snapshot.mjs';
import { appendHistory, summarise } from './lib/stations.mjs';

const JOB = 'eipa';
const FILE = 'eipa.json';
const HISTORY = 'eipa-history.json';
const FILES = ['dictionary', 'operator', 'pool', 'station', 'point', 'dynamic'];
const META = {
  source: 'EIPA, Ewidencja Infrastruktury Paliw Alternatywnych (UDT)',
  sourceUrl: 'https://eipa.udt.gov.pl/',
  licence: 'Public register; data free to reuse, UDT is not responsible for operator data',
};

function fileUrl(template, file) {
  return template.includes('{file}')
    ? template.replaceAll('{file}', file)
    : `${template.replace(/\/+$/, '')}/${file}.json`;
}

export async function run() {
  const template = process.env.EIPA_DATA_URL?.trim();
  if (!template) {
    log(JOB, 'EIPA_DATA_URL is not set, skipping (register an end-user account at EIPA first)');
    const previous = await readSnapshot(FILE);
    if (!previous) {
      await writeSnapshot(FILE, {
        ...META,
        status: 'not-connected',
        missing: 'EIPA_DATA_URL',
        fetchedAt: null,
        stations: [],
      });
    }
    return false;
  }

  const files = {};
  for (const name of FILES) {
    files[name] = await getJson(fileUrl(template, name), { timeout: 180_000 });
  }
  const stations = normaliseEipa(files);
  if (stations.length === 0) throw new Error('EIPA layout changed: no electric stations');

  const now = new Date().toISOString();
  const summary = summarise(stations);
  const changed = await writeSnapshot(FILE, {
    ...META,
    status: 'connected',
    fetchedAt: now,
    generated: files.dynamic.generated ?? null,
    currency: 'PLN',
    summary,
    stations,
  });
  const history = await readSnapshot(HISTORY);
  await writeSnapshot(HISTORY, {
    ...META,
    fetchedAt: now,
    columns: ['date', 'acMedian', 'dcMedian', 'stations'],
    rows: appendHistory(history, now.slice(0, 10), summary),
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
