/*
 * Checks the snapshots in data/ before a build: each file has the fields the
 * site reads, connected sources carry real rows, and nothing is older than the
 * source's own rhythm allows. A source that changed its shape therefore fails
 * the build instead of quietly rendering empty tables.
 *
 *   node scripts/check-data.mjs
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DATA_DIR = process.env.VOLTFARE_DATA_DIR ?? 'data';
const problems = [];

async function load(name) {
  try {
    return JSON.parse(await readFile(join(DATA_DIR, name), 'utf8'));
  } catch (error) {
    problems.push(`${name}: cannot be read (${error.message})`);
    return null;
  }
}

function expect(condition, message) {
  if (!condition) problems.push(message);
}

function isPrice(value, max) {
  return typeof value === 'number' && value > 0 && value < max;
}

const oil = await load('oil-bulletin.json');
if (oil) {
  expect(oil.status === 'connected', 'oil-bulletin.json: status is not connected');
  expect(/^\d{4}-\d{2}-\d{2}$/.test(oil.bulletinDate ?? ''), 'oil-bulletin.json: no bulletin date');
  expect(Object.keys(oil.latest ?? {}).length >= 25, 'oil-bulletin.json: fewer than 25 series');
  expect(isPrice(oil.latest?.PL?.euro95, 5), 'oil-bulletin.json: no Polish petrol price');
  expect(oil.latest?.PL?.currency === 'PLN', 'oil-bulletin.json: Poland is not in PLN');
  expect((oil.history?.PL ?? []).length > 100, 'oil-bulletin.json: Polish history is too short');
  const age = (Date.now() - Date.parse(oil.bulletinDate)) / 86_400_000;
  expect(age < 45, `oil-bulletin.json: bulletin is ${Math.round(age)} days old`);
}

const electricity = await load('electricity.json');
if (electricity) {
  expect(electricity.status === 'connected', 'electricity.json: status is not connected');
  expect(
    Object.keys(electricity.countries ?? {}).length >= 20,
    'electricity.json: too few countries',
  );
  expect(isPrice(electricity.countries?.PL?.national, 10), 'electricity.json: no Polish price');
}

for (const name of ['eipa.json', 'open-charge-map.json']) {
  const snapshot = await load(name);
  if (!snapshot) continue;
  expect(['connected', 'not-connected'].includes(snapshot.status), `${name}: unknown status`);
  expect(Array.isArray(snapshot.stations), `${name}: stations is not a list`);
  if (snapshot.status === 'connected') {
    expect(snapshot.stations.length > 0, `${name}: connected but without stations`);
    const bad = snapshot.stations.find(
      (station) => !Number.isFinite(station.lat) || !Number.isFinite(station.lon) || !station.id,
    );
    expect(!bad, `${name}: a station without id or position`);
  } else {
    expect(typeof snapshot.missing === 'string', `${name}: not connected without the missing key`);
  }
}

if (problems.length) {
  console.error(`Data check failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('Data snapshots look right.');
