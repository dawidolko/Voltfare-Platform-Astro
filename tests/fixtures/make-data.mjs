/*
 * Writes a fixture data folder for testing the connected station screens:
 * the real fuel and electricity snapshots copied from data/, plus an EIPA
 * snapshot and history built by the real normaliser from test stations in
 * three cities. The prices are test values; this folder is only used for a
 * separate test build and never for the published site.
 *
 *   node tests/fixtures/make-data.mjs .tmp/fixture-data
 *
 * FIXTURE_CITIES=40 adds that many synthetic cities and as many history
 * rows, to exercise pagination.
 */
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { normaliseEipa } from '../../scripts/fetch/lib/eipa.mjs';
import { serialise } from '../../scripts/fetch/lib/snapshot.mjs';
import { summarise } from '../../scripts/fetch/lib/stations.mjs';
import { eipaFiles } from './eipa.mjs';

const out = process.argv[2] ?? '.tmp/fixture-data';
await mkdir(out, { recursive: true });
for (const name of ['oil-bulletin.json', 'electricity.json']) {
  await copyFile(join('data', name), join(out, name));
}

const places = [
  ['Warszawa', 'mazowieckie', 52.23, 21.01],
  ['Kraków', 'małopolskie', 50.06, 19.94],
  ['Gdańsk', 'pomorskie', 54.35, 18.65],
];
const extra = Number(process.env.FIXTURE_CITIES ?? 0);
for (let index = 0; index < extra; index += 1) {
  places.push([
    `Testowo ${index + 1}`,
    'mazowieckie',
    51 + (index % 10) * 0.2,
    17 + Math.floor(index / 10) * 0.5,
  ]);
}
const files = structuredClone(eipaFiles);
files.pool.data = [];
files.station.data = [];
files.point.data = [];
files.dynamic.data = [];
let id = 1;
for (const [city, province, lat, lon] of places) {
  for (let n = 0; n < 4; n += 1) {
    const pool = id * 10;
    files.pool.data.push({
      id: pool,
      operator_id: 1,
      name: `Test ${city} ${n + 1}`,
      street: 'Testowa',
      house_number: String(n + 1),
      city,
      latitude: lat + n * 0.01,
      longitude: lon + n * 0.01,
    });
    files.station.data.push({ id, pool_id: pool, type: 'E', location: { city, province } });
    files.point.data.push({
      id: id * 100,
      station_id: id,
      charging_solutions: [{ mode: 3, power: 22 }],
      connectors: [{ interfaces: [6], power: 22 }],
    });
    files.point.data.push({
      id: id * 100 + 1,
      station_id: id,
      charging_solutions: [{ mode: 4, power: 50 + n * 50 }],
      connectors: [{ interfaces: [5], power: 50 + n * 50 }],
    });
    files.dynamic.data.push({
      point_id: id * 100,
      prices: [{ price: (1.5 + n * 0.1).toFixed(2), unit: 'kWh', ts: '2026-11-30T10:00:00+01:00' }],
      status: { availability: 1, status: 1 },
    });
    files.dynamic.data.push({
      point_id: id * 100 + 1,
      prices: [{ price: (2.2 + n * 0.2).toFixed(2), unit: 'kWh', ts: '2026-11-30T10:00:00+01:00' }],
      status: { availability: 1, status: 0 },
    });
    id += 1;
  }
}
const stations = normaliseEipa(files);
const summary = summarise(stations);
const meta = {
  source: 'EIPA, Ewidencja Infrastruktury Paliw Alternatywnych (UDT)',
  sourceUrl: 'https://eipa.udt.gov.pl/',
  licence: 'test fixture',
};
await writeFile(
  join(out, 'eipa.json'),
  serialise({
    ...meta,
    status: 'connected',
    fetchedAt: '2026-11-30T12:00:00.000Z',
    currency: 'PLN',
    summary,
    stations,
  }),
);
await writeFile(
  join(out, 'eipa-history.json'),
  serialise({
    ...meta,
    rows: [
      ...Array.from({ length: extra }, (_, index) => [
        `2026-10-${String((index % 28) + 1).padStart(2, '0')}`,
        1.5,
        2.3,
        12,
      ]),
      ['2026-11-29', 1.6, 2.4, 12],
      ['2026-11-30', summary.acMedian, summary.dcMedian, stations.length],
    ],
  }),
);
await writeFile(
  join(out, 'open-charge-map.json'),
  serialise({
    source: 'Open Charge Map',
    status: 'not-connected',
    missing: 'OPEN_CHARGE_MAP_API_KEY',
    fetchedAt: null,
    stations: [],
  }),
);
console.log(`Fixture data with ${stations.length} stations in ${out}`);
