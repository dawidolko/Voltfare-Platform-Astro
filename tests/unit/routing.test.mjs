/*
 * Unit tests for src/lib/routing.ts: which stations are measured, how the
 * OSRM answer is joined back to them, and what the request addresses carry.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  nearest,
  navigationUrl,
  placeLabel,
  routeUrl,
  searchUrl,
  tableUrl,
  withRoad,
} from '../../src/lib/routing.ts';

const from = { lat: 50.041, lon: 21.999 };
const station = (id, lat, lon) => ({ id, lat, lon });
const far = station('far', 52.2, 21);
const near = station('near', 50.05, 22.01);
const middle = station('middle', 50.1, 22.1);

test('the nearest stations come first and the rest is left out', () => {
  assert.deepEqual(
    nearest([far, middle, near], from, 2).map((leg) => leg.station.id),
    ['near', 'middle'],
  );
});

test('two entries of one site are listed once, with the stronger charger', () => {
  const twin = (id, maxPower) => ({ ...near, id, name: 'Auchan', maxPower });
  const legs = nearest([twin('a', 22), twin('b', 50)], from);
  assert.deepEqual(
    legs.map((leg) => leg.station.id),
    ['b'],
  );
});

test('a house number stands after its street', () => {
  assert.equal(
    placeLabel('10, Lwowska, Wilkowyja, Rzeszów, Polska'),
    'Lwowska 10, Wilkowyja, Rzeszów',
  );
  assert.equal(placeLabel('Rzeszów, Polska'), 'Rzeszów, Polska');
});

test('road distances reorder the list and unreachable stations go last', () => {
  const legs = nearest([near, middle, far], from);
  const road = withRoad(legs, {
    code: 'Ok',
    distances: [[0, 9000, 4000, null]],
    durations: [[0, 600, 300, null]],
  });
  assert.deepEqual(
    road.map((leg) => [leg.station.id, leg.roadKm, leg.minutes]),
    [
      ['middle', 4, 5],
      ['near', 9, 10],
      ['far', null, null],
    ],
  );
});

test('a refused answer is an error, not an empty distance', () => {
  assert.throws(() => withRoad(nearest([near], from), { code: 'NoTable' }));
});

test('requests carry longitude before latitude and an encoded query', () => {
  assert.match(tableUrl(from, nearest([near], from)), /driving\/21\.99900,50\.04100;22\.01000,50/);
  assert.match(routeUrl(from, near), /21\.99900,50\.04100;22\.01000,50\.05000\?/);
  assert.equal(
    new URL(searchUrl('Lwowska 10, Rzeszów', 'pl')).searchParams.get('countrycodes'),
    'pl',
  );
  assert.equal(
    new URL(navigationUrl(from, near)).searchParams.get('destination'),
    '50.05000,22.01000',
  );
});
