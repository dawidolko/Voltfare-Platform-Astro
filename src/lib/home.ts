/*
 * The numbers behind the home page widgets, all read from the committed
 * snapshots: the Polish petrol and electricity series for the sparklines, the
 * four-week change of each Polish fuel price, and the five cheapest Euro-super
 * 95 prices in the EU. Nothing here is estimated; a value that the snapshot
 * lacks comes back as null and the widget says so.
 */
import { electricitySeries, oil, toNational } from './data';
import { fuelHistory } from './history';

export interface Change {
  now: number | null;
  before: number | null;
  percent: number | null;
  beforeDate: string | null;
}

export function petrolSeries(weeks = 26): number[] {
  return fuelHistory('PL')
    .rows.slice(-weeks)
    .map((row) => row[1])
    .filter((value): value is number => value !== null);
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

export function polandVersusEu(): {
  poland: number | null;
  eu: number | null;
  percent: number | null;
} {
  const latest = oil().latest ?? {};
  const poland = latest.PL?.euro95 ?? null;
  const eu = latest.EU?.euro95 ?? null;
  return {
    poland,
    eu,
    percent: poland !== null && eu ? ((poland - eu) / eu) * 100 : null,
  };
}
