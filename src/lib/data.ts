/*
 * Build-time access to the snapshots in data/. Pages call these functions in
 * their frontmatter; nothing here runs in the browser. VOLTFARE_DATA_DIR can
 * point the build at another folder, which the tests use to render the station
 * screens from a fixture without touching the real snapshots.
 *
 * Prices are converted to the country's own currency with the exchange rate
 * the Oil Bulletin publishes for the same week, and electricity uses
 * Eurostat's national-currency series, so no rate is invented here.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  CountryPrices,
  EipaHistory,
  ElectricitySnapshot,
  OilSnapshot,
  Station,
  StationSnapshot,
} from './types';

const DATA_DIR = process.env.VOLTFARE_DATA_DIR ?? join(process.cwd(), 'data');
const cache = new Map<string, unknown>();

function load<T>(name: string, fallback: T): T {
  if (cache.has(name)) return cache.get(name) as T;
  const path = join(DATA_DIR, name);
  const value = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback;
  cache.set(name, value);
  return value;
}

const NOT_CONNECTED = (source: string, missing: string): StationSnapshot => ({
  source,
  sourceUrl: '',
  licence: '',
  status: 'not-connected',
  missing,
  fetchedAt: null,
  stations: [],
});

export function oil(): OilSnapshot {
  return load<OilSnapshot>('oil-bulletin.json', {} as OilSnapshot);
}

export function electricity(): ElectricitySnapshot {
  return load<ElectricitySnapshot>('electricity.json', {} as ElectricitySnapshot);
}

export function eipa(): StationSnapshot {
  return load('eipa.json', NOT_CONNECTED('EIPA', 'EIPA_DATA_URL'));
}

export function openChargeMap(): StationSnapshot {
  return load('open-charge-map.json', NOT_CONNECTED('Open Charge Map', 'OPEN_CHARGE_MAP_API_KEY'));
}

export function eipaHistory(): EipaHistory {
  return load<EipaHistory>('eipa-history.json', { rows: [] });
}

export function stationSource(): StationSnapshot | null {
  if (eipa().status === 'connected') return eipa();
  if (openChargeMap().status === 'connected') return openChargeMap();
  return null;
}

export function stations(): Station[] {
  return stationSource()?.stations ?? [];
}

export function toNational(eurValue: number | null, eurPerUnit: number) {
  if (eurValue === null) return null;
  return Math.round((eurValue / eurPerUnit) * 1000) / 1000;
}

function electricityIn(currency: string, eur: number, national: number | null, rate: number) {
  if (currency === 'EUR') return eur;
  return national ?? toNational(eur, rate);
}

export function electricitySeries(code: string) {
  const currency = oil().latest?.[code]?.currency ?? 'EUR';
  const power = electricity().countries?.[code];
  if (!power) return null;
  const series = power.series
    .map(([period, eur, national]) => [period, currency === 'EUR' ? eur : national])
    .filter((row): row is [string, number] => typeof row[1] === 'number');
  return { currency, series };
}

export function countryCodes(): string[] {
  return Object.keys(oil().latest ?? {}).filter((code) => code !== 'EU');
}

export function countryPrices(code: string): CountryPrices {
  const fuel = oil().latest?.[code];
  const power = electricity().countries?.[code];
  const rate = fuel?.eurPerUnit ?? 1;
  const currency = fuel?.currency ?? 'EUR';
  return {
    code,
    currency,
    fuelDate: fuel?.date ?? null,
    euro95: fuel ? toNational(fuel.euro95, rate) : null,
    diesel: fuel ? toNational(fuel.diesel, rate) : null,
    lpg: fuel ? toNational(fuel.lpg, rate) : null,
    electricityPeriod: power?.period ?? null,
    electricity: power ? electricityIn(currency, power.eur, power.national, rate) : null,
    electricityProvisional: power?.provisional ?? false,
  };
}

export function allCountryPrices(): Record<string, CountryPrices> {
  return Object.fromEntries(countryCodes().map((code) => [code, countryPrices(code)]));
}

export interface CityGroup {
  slug: string;
  name: string;
  province: string;
  stations: Station[];
}

export function cities(minimum = 3): CityGroup[] {
  const groups = new Map<string, CityGroup>();
  for (const station of stations()) {
    if (!station.citySlug) continue;
    const group = groups.get(station.citySlug) ?? {
      slug: station.citySlug,
      name: station.city,
      province: station.province,
      stations: [],
    };
    group.stations.push(station);
    groups.set(station.citySlug, group);
  }
  return [...groups.values()]
    .filter((group) => group.stations.length >= minimum)
    .sort((a, b) => b.stations.length - a.stations.length || a.name.localeCompare(b.name, 'pl'));
}
