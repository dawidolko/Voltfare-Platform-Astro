/*
 * Turns the Oil Bulletin history of one country into weekly rows in the
 * country's own currency, using the exchange rate the bulletin published for
 * the same week. Shared by the static JSON endpoint and the history page.
 */
import { oil } from './data';

export type FuelHistoryRow = [string, number | null, number | null];

export interface FuelHistory {
  code: string;
  currency: string;
  rows: FuelHistoryRow[];
}

const toNational = (value: number | null, rate: number) =>
  value === null ? null : Math.round((value / rate) * 1000) / 1000;

export function fuelHistory(code: string): FuelHistory {
  const snapshot = oil();
  const series = snapshot.history?.[code] ?? [];
  return {
    code,
    currency: snapshot.latest?.[code]?.currency ?? 'EUR',
    rows: series.map(([day, euro95, diesel, , rate]) => [
      day,
      toNational(euro95, rate),
      toNational(diesel, rate),
    ]),
  };
}
