/*
 * Shapes of the snapshots in data/ as the site reads them, shared by the
 * Astro pages at build time and the Svelte islands in the browser.
 */

export type SourceStatus = 'connected' | 'not-connected';

export interface FuelLatest {
  date: string;
  currency: string;
  eurPerUnit: number;
  euro95: number | null;
  diesel: number | null;
  lpg: number | null;
}

export type FuelRow = [string, number | null, number | null, number | null, number];

export interface OilSnapshot {
  source: string;
  sourceUrl: string;
  licence: string;
  status: SourceStatus;
  fetchedAt: string;
  bulletinDate: string;
  latest: Record<string, FuelLatest>;
  history: Record<string, FuelRow[]>;
}

export interface ElectricityCountry {
  period: string;
  eur: number;
  national: number | null;
  provisional: boolean;
  series: [string, number, number | null][];
}

export interface ElectricitySnapshot {
  source: string;
  sourceUrl: string;
  licence: string;
  status: SourceStatus;
  fetchedAt: string;
  updated: string | null;
  countries: Record<string, ElectricityCountry>;
}

export interface Station {
  id: string;
  name: string;
  operator: string;
  address: string;
  city: string;
  citySlug: string;
  province: string;
  lat: number;
  lon: number;
  points: number;
  available: number | null;
  maxPower: number | null;
  connectors: string[];
  acPrice: number | null;
  dcPrice: number | null;
  costText?: string;
  provider?: string;
  updated: string | null;
}

export interface StationSummary {
  stations: number;
  pricedAc: number;
  pricedDc: number;
  acMedian: number | null;
  dcMedian: number | null;
  acMin: number | null;
  dcMin: number | null;
}

export interface StationSnapshot {
  source: string;
  sourceUrl: string;
  licence: string;
  status: SourceStatus;
  missing?: string;
  fetchedAt: string | null;
  generated?: string | null;
  summary?: StationSummary;
  providers?: { id: number; title: string; licence: string; url: string }[];
  stations: Station[];
}

export interface EipaHistory {
  rows: [string, number | null, number | null, number][];
}

export interface CountryPrices {
  code: string;
  currency: string;
  fuelDate: string | null;
  euro95: number | null;
  diesel: number | null;
  lpg: number | null;
  electricityPeriod: string | null;
  electricity: number | null;
  electricityProvisional: boolean;
}
