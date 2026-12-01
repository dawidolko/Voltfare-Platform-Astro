/*
 * Unit tests for the calculator formulas in src/lib/calc.ts: cost per
 * 100 km, the yearly figure and the charging stop plan of a trip.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evCostPer100, fuelCostPer100, planTrip, yearly } from '../../src/lib/calc.ts';

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test('cost per 100 km counts charging losses', () => {
  close(evCostPer100(20, 1, 10), 22);
  close(fuelCostPer100(6, 6), 36);
  close(yearly(22, 15000), 3300);
});

const base = {
  distanceKm: 500,
  batteryKwh: 60,
  consumptionKwh: 20,
  startPercent: 100,
  chargeToPercent: 80,
  reservePercent: 10,
  lossesPercent: 0,
  stopPrice: 2,
  homePrice: 1,
};

test('a short trip needs no stop', () => {
  const plan = planTrip({ ...base, distanceKm: 200 });
  assert.equal(plan.stops.length, 0);
  close(plan.homeCost, 40);
  close(plan.totalCost, 40);
});

test('a long trip stops at the reserve and tops up only what is left', () => {
  const plan = planTrip(base);
  assert.equal(plan.stops.length, 2);
  close(plan.stops[0].atKm, 270);
  close(plan.stops[0].energyKwh, 42);
  close(plan.stops[1].atKm, 480);
  close(plan.stops[1].energyKwh, 4);
  close(plan.stopsCost, 92);
  close(plan.homeCost, 54);
  close(plan.totalCost, 146);
});

test('without a stop price the stop costs stay unknown', () => {
  const plan = planTrip({ ...base, stopPrice: null });
  assert.equal(plan.stopsCost, null);
  assert.equal(plan.totalCost, null);
  assert.equal(plan.stops[0].cost, null);
});

test('a charge-to level below the reserve cannot finish a long trip', () => {
  assert.equal(planTrip({ ...base, chargeToPercent: 10 }).feasible, false);
});
