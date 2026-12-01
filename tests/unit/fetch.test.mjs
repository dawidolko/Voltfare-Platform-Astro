/*
 * Unit tests for the data job parsers: the Weekly Oil Bulletin workbook rows,
 * Eurostat JSON-stat, the EIPA file join and the Open Charge Map normaliser.
 * They run on small in-memory inputs, so no network is used.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normaliseEipa } from '../../scripts/fetch/lib/eipa.mjs';
import { mergeCurrencies, parseJsonStat } from '../../scripts/fetch/lib/eurostat.mjs';
import { normaliseOcm } from '../../scripts/fetch/lib/ocm.mjs';
import { latestBulletinDate, parseOilHistory } from '../../scripts/fetch/lib/oil.mjs';
import { serialise } from '../../scripts/fetch/lib/snapshot.mjs';
import { appendHistory, median, slugify, summarise } from '../../scripts/fetch/lib/stations.mjs';
import { eipaFiles } from '../fixtures/eipa.mjs';

const CODES = [
  'EU',
  'AT',
  'BE',
  'BG',
  'CY',
  'CZ',
  'DE',
  'DK',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'HU',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SE',
  'SI',
  'SK',
];

function oilRows() {
  const header = ['Consumer prices'];
  const week1 = [new Date('2026-11-16T00:00:00Z')];
  const week2 = [new Date('2026-11-23T00:00:00Z')];
  for (const code of CODES) {
    header.push(`${code}_`);
    week1.push(code === 'PL' ? 0.25 : code);
    week2.push(code === 'PL' ? 0.2 : code);
    for (const suffix of ['euro95', 'diesel', 'heating_oil', 'fuel_oil_1', 'fuel_oil_2', 'LPG']) {
      header.push(`${code}_price_with_tax_${suffix}`);
      week1.push(1500);
      week2.push(suffix === 'euro95' ? 1600 : 1700);
    }
  }
  return [header, ['', ''], ['Date'], week2, week1, ['Notes:']];
}

test('oil bulletin: latest week, litres and national rate', () => {
  const parsed = parseOilHistory(oilRows());
  assert.equal(parsed.bulletinDate, '2026-11-23');
  assert.equal(parsed.latest.PL.euro95, 1.6);
  assert.equal(parsed.latest.PL.diesel, 1.7);
  assert.equal(parsed.latest.PL.eurPerUnit, 0.2);
  assert.equal(parsed.latest.PL.currency, 'PLN');
  assert.equal(parsed.latest.DE.currency, 'EUR');
  assert.deepEqual(
    parsed.history.PL.map((row) => row[0]),
    ['2026-11-16', '2026-11-23'],
  );
  assert.equal(latestBulletinDate([['x'], [new Date('2026-11-23T00:00:00Z')]]), '2026-11-23');
});

test('oil bulletin: a changed layout fails loudly', () => {
  assert.throws(() => parseOilHistory([['Date'], [new Date()]]), /layout changed/);
});

test('eurostat: JSON-stat positions map to country and half-year', () => {
  const json = {
    id: ['freq', 'currency', 'geo', 'time'],
    size: [1, 1, 2, 2],
    dimension: {
      geo: { category: { index: { EL: 0, PL: 1 } } },
      time: { category: { index: { '2025-S2': 0, '2026-S1': 1 } } },
    },
    value: { 0: 0.2, 1: 0.21, 2: 0.27, 3: 0.3 },
    status: { 3: 'p' },
  };
  const eur = parseJsonStat(json);
  assert.equal(eur.GR['2026-S1'].value, 0.21);
  const merged = mergeCurrencies(eur, parseJsonStat({ ...json, value: { 2: 1.15, 3: 1.27 } }));
  assert.equal(merged.PL.period, '2026-S1');
  assert.equal(merged.PL.eur, 0.3);
  assert.equal(merged.PL.national, 1.27);
  assert.equal(merged.PL.provisional, true);
});

test('eipa: stations join pools, points and ad hoc kWh prices', () => {
  const stations = normaliseEipa(eipaFiles);
  assert.equal(stations.length, 1);
  const [station] = stations;
  assert.equal(station.city, 'Łódź');
  assert.equal(station.citySlug, 'lodz');
  assert.equal(station.operator, 'Test Operator');
  assert.equal(station.acPrice, 1.89);
  assert.equal(station.dcPrice, 2.59);
  assert.equal(station.maxPower, 150);
  assert.equal(station.available, 1);
  assert.deepEqual(station.connectors, ['CHADEMO', 'IEC-62196-T2-COMBO', 'IEC-62196-T2-F-NOCABLE']);
});

test('stations: summary and daily history', () => {
  const summary = summarise([
    { acPrice: 1, dcPrice: 3 },
    { acPrice: 2, dcPrice: null },
    { acPrice: 4, dcPrice: 2 },
  ]);
  assert.equal(summary.acMedian, 2);
  assert.equal(summary.dcMedian, 2.5);
  assert.equal(median([]), null);
  const rows = appendHistory({ rows: [['2026-11-30', 1, 2, 3]] }, '2026-11-30', summary);
  assert.equal(rows.length, 1);
  assert.equal(rows[0][1], 2);
  assert.equal(slugify('Gorzów Wielkopolski'), 'gorzow-wielkopolski');
});

test('open charge map: compact POIs with reference titles', () => {
  const stations = normaliseOcm(
    [
      {
        ID: 7,
        OperatorID: 3,
        DataProviderID: 1,
        UsageCost: '2 PLN/kWh',
        AddressInfo: { Title: 'Lot', Town: 'Kraków', Latitude: 50.06, Longitude: 19.94 },
        Connections: [{ ConnectionTypeID: 33, PowerKW: 50 }],
      },
      { ID: 8, AddressInfo: { Title: 'No position' } },
    ],
    {
      Operators: [{ ID: 3, Title: 'Op' }],
      ConnectionTypes: [{ ID: 33, Title: 'CCS (Type 2)' }],
      DataProviders: [{ ID: 1, Title: 'Open Charge Map Contributors' }],
    },
  );
  assert.equal(stations.length, 1);
  assert.equal(stations[0].citySlug, 'krakow');
  assert.equal(stations[0].maxPower, 50);
  assert.equal(stations[0].acPrice, null);
  assert.equal(stations[0].provider, 'Open Charge Map Contributors');
});

test('snapshot: arrays of values stay on one line and parse back', () => {
  const text = serialise({ rows: [['2026-01-01', 1, null]], a: { b: [1, 2] } });
  assert.match(text, /\["2026-01-01",1,null\]/);
  assert.deepEqual(JSON.parse(text).rows[0], ['2026-01-01', 1, null]);
});
