/*
 * Road distances from a starting point to chargers. The nearest stations in
 * a straight line are picked first (two register entries of one site count
 * once, the stronger one), then one request to the public OSRM
 * server measures them by road, and a second one draws the chosen route.
 * Both servers are free and need no key; they see only the coordinates, and
 * only after the visitor sets a starting point. Addresses are looked up in
 * Nominatim once per press of the button, never while typing, as its usage
 * policy asks.
 */
import { distanceKm } from './geo.ts';
import type { Station } from './types.ts';

export const OSRM_URL = 'https://router.project-osrm.org';
export const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
export const CANDIDATES = 40;

export interface Point {
  lat: number;
  lon: number;
}

export interface Leg {
  station: Station;
  straightKm: number;
  roadKm: number | null;
  minutes: number | null;
}

export interface Route {
  km: number;
  minutes: number;
  line: [number, number][];
}

export interface Place extends Point {
  label: string;
}

export function nearest(stations: Station[], from: Point, limit = CANDIDATES): Leg[] {
  const sites = new Map<string, Station>();
  for (const station of stations) {
    const site = `${station.lat.toFixed(3)},${station.lon.toFixed(3)},${station.name}`;
    const known = sites.get(site);
    if (!known || (station.maxPower ?? 0) > (known.maxPower ?? 0)) sites.set(site, station);
  }
  return [...sites.values()]
    .map((station) => ({
      station,
      straightKm: distanceKm(from.lat, from.lon, station.lat, station.lon),
      roadKm: null,
      minutes: null,
    }))
    .sort((a, b) => a.straightKm - b.straightKm)
    .slice(0, limit);
}

const pair = (point: Point) => `${point.lon.toFixed(5)},${point.lat.toFixed(5)}`;

export function tableUrl(from: Point, legs: Leg[]) {
  const points = [from, ...legs.map((leg) => leg.station)].map(pair).join(';');
  return `${OSRM_URL}/table/v1/driving/${points}?sources=0&annotations=distance,duration`;
}

export function routeUrl(from: Point, to: Point) {
  return `${OSRM_URL}/route/v1/driving/${pair(from)};${pair(to)}?overview=full&geometries=geojson`;
}

export function searchUrl(query: string, locale: string) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    countrycodes: 'pl',
    limit: '1',
    'accept-language': locale,
    q: query,
  });
  return `${NOMINATIM_URL}/search?${params}`;
}

export function withRoad(
  legs: Leg[],
  answer: { code?: string; distances?: (number | null)[][]; durations?: (number | null)[][] },
): Leg[] {
  if (answer.code !== 'Ok' || !answer.distances?.[0]) throw new Error('no table');
  const metres = answer.distances[0];
  const seconds = answer.durations?.[0] ?? [];
  return legs
    .map((leg, index) => {
      const road = metres[index + 1];
      const time = seconds[index + 1];
      return {
        ...leg,
        roadKm: typeof road === 'number' ? road / 1000 : null,
        minutes: typeof time === 'number' ? time / 60 : null,
      };
    })
    .sort((a, b) => (a.roadKm ?? Infinity) - (b.roadKm ?? Infinity));
}

async function read(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, referrerPolicy: 'strict-origin-when-cross-origin' });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

export async function measure(from: Point, legs: Leg[], signal: AbortSignal): Promise<Leg[]> {
  return legs.length === 0 ? legs : withRoad(legs, await read(tableUrl(from, legs), signal));
}

export async function findRoute(from: Point, to: Point, signal: AbortSignal): Promise<Route> {
  const route = (await read(routeUrl(from, to), signal)).routes?.[0];
  if (!route) throw new Error('no route');
  return {
    km: route.distance / 1000,
    minutes: route.duration / 60,
    line: route.geometry.coordinates,
  };
}

export function placeLabel(name: string) {
  const [first, second, ...rest] = name.split(', ');
  const parts =
    /^\d/.test(first) && second ? [`${second} ${first}`, ...rest] : [first, second, ...rest];
  return parts.filter(Boolean).slice(0, 3).join(', ');
}

export async function findPlace(
  query: string,
  locale: string,
  signal: AbortSignal,
): Promise<Place | null> {
  const found = (await read(searchUrl(query, locale), signal))[0];
  if (!found) return null;
  return {
    lat: Number(found.lat),
    lon: Number(found.lon),
    label: placeLabel(String(found.display_name)),
  };
}

export function navigationUrl(from: Point, to: Point) {
  const params = new URLSearchParams({
    api: '1',
    origin: `${from.lat.toFixed(5)},${from.lon.toFixed(5)}`,
    destination: `${to.lat.toFixed(5)},${to.lon.toFixed(5)}`,
    travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${params}`;
}
