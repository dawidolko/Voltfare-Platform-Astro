/*
 * The numbers behind the home page widgets, all read from the committed
 * snapshots: the Polish electricity series for the sparkline, the four-week
 * change of each Polish fuel price, the five cheapest Euro-super 95 prices in
 * the EU, and the size and power of the Polish charging network in the EIPA
 * register. Nothing here is estimated; a value that the snapshot
 * lacks comes back as null and the widget says so.
 */
import { eipa, electricitySeries, oil, toNational } from './data';

export interface Change {
  now: number | null;
  before: number | null;
  percent: number | null;
  beforeDate: string | null;
}

export function electricityPoints(): number[] {
  return (electricitySeries('PL')?.series ?? []).slice(-12).map((row) => row[1]);
}

export function change(index: 1 | 2 | 3, weeks = 4): Change {
  const rows = oil().history?.PL ?? [];
  const last = rows.at(-1);
  const prior = rows.at(-1 - weeks);
  if (!last || !prior) return { now: null, before: null, percent: null, beforeDate: null };
  const now = toNational(last[index], last[4]);
  const before = toNational(prior[index], prior[4]);
  const percent = now !== null && before ? ((now - before) / before) * 100 : null;
  return { now, before, percent, beforeDate: prior[0] };
}

export function cheapestPetrol(count = 5): { code: string; price: number }[] {
  return Object.entries(oil().latest ?? {})
    .filter(([code, value]) => code !== 'EU' && value.euro95 !== null)
    .map(([code, value]) => ({ code, price: value.euro95 as number }))
    .sort((a, b) => a.price - b.price)
    .slice(0, count);
}

export interface Network {
  stations: number;
  points: number;
  fast: number;
  maxPower: number;
  pricedAc: number;
  pricedDc: number;
  acMedian: number | null;
  dcMedian: number | null;
  fetchedAt: string | null;
}

export function chargingNetwork(fastFrom = 150): Network | null {
  const register = eipa();
  if (register.status !== 'connected' || !register.summary) return null;
  const list = register.stations;
  return {
    stations: list.length,
    points: list.reduce((sum, item) => sum + (item.points ?? 0), 0),
    fast: list.filter((item) => (item.maxPower ?? 0) >= fastFrom).length,
    maxPower: list.reduce((max, item) => Math.max(max, item.maxPower ?? 0), 0),
    pricedAc: register.summary.pricedAc,
    pricedDc: register.summary.pricedDc,
    acMedian: register.summary.acMedian,
    dcMedian: register.summary.dcMedian,
    fetchedAt: register.fetchedAt,
  };
}
