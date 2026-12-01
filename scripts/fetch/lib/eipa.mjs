/*
 * Normaliser for the EIPA register files published by the Office of Technical
 * Inspection (UDT): dictionary, operator, pool, station, point and dynamic, as
 * documented at https://eipa.udt.gov.pl/reader/docs.
 *
 * It joins them into one record per public electric charging station with its
 * address, operator, connectors, maximum power and the lowest ad hoc price per
 * kWh for AC and for DC charging. Prices in dynamic.json are the ones that apply
 * to drivers without a contract with the operator. A point counts as DC when one
 * of its charging modes is named DC in the dictionary.
 */
import { round } from './snapshot.mjs';
import { slugify } from './stations.mjs';

function byId(list) {
  return new Map((list ?? []).map((item) => [item.id, item]));
}

function kwhPrice(prices) {
  const values = (prices ?? [])
    .filter((entry) => String(entry.unit).toLowerCase() === 'kwh')
    .map((entry) => Number.parseFloat(entry.price))
    .filter((value) => Number.isFinite(value) && value > 0 && value < 20);
  return values.length ? Math.min(...values) : null;
}

function minOf(current, value) {
  if (value === null) return current;
  return current === null ? value : Math.min(current, value);
}

export function normaliseEipa({ dictionary, operator, pool, station, point, dynamic }) {
  const modes = new Map((dictionary.charging_mode ?? []).map((mode) => [mode.id, mode.name]));
  const interfaces = new Map(
    (dictionary.connector_interface ?? []).map((item) => [item.id, item.name]),
  );
  const operators = byId(operator.data);
  const pools = byId(pool.data);
  const dynamicByPoint = new Map((dynamic.data ?? []).map((entry) => [entry.point_id, entry]));
  const pointsByStation = new Map();
  for (const item of point.data ?? []) {
    if (!pointsByStation.has(item.station_id)) pointsByStation.set(item.station_id, []);
    pointsByStation.get(item.station_id).push(item);
  }

  const stations = [];
  for (const item of station.data ?? []) {
    if (item.type !== 'E') continue;
    const base = pools.get(item.pool_id) ?? {};
    const owner = operators.get(base.operator_id) ?? {};
    const latitude = item.latitude ?? base.latitude;
    const longitude = item.longitude ?? base.longitude;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;

    let acPrice = null;
    let dcPrice = null;
    let maxPower = 0;
    let available = 0;
    let latest = item.ts ?? null;
    const connectors = new Set();
    const points = pointsByStation.get(item.id) ?? [];
    for (const entry of points) {
      const isDc = (entry.charging_solutions ?? []).some((solution) =>
        /DC/i.test(modes.get(solution.mode) ?? ''),
      );
      for (const solution of entry.charging_solutions ?? []) {
        maxPower = Math.max(maxPower, Number(solution.power) || 0);
      }
      for (const connector of entry.connectors ?? []) {
        maxPower = Math.max(maxPower, Number(connector.power) || 0);
        for (const id of connector.interfaces ?? []) {
          if (interfaces.has(id)) connectors.add(interfaces.get(id));
        }
      }
      const live = dynamicByPoint.get(entry.id);
      const price = kwhPrice(live?.prices);
      if (isDc) dcPrice = minOf(dcPrice, price);
      else acPrice = minOf(acPrice, price);
      if (live?.status?.availability === 1 && live?.status?.status === 1) available += 1;
      for (const entryPrice of live?.prices ?? []) {
        if (entryPrice.ts && (!latest || entryPrice.ts > latest)) latest = entryPrice.ts;
      }
    }

    const city = item.location?.city ?? base.city ?? '';
    stations.push({
      id: `eipa-${item.id}`,
      name: base.name || owner.short_name || owner.name || '',
      operator: base.operator_name || owner.name || '',
      address: [base.street, base.house_number].filter(Boolean).join(' '),
      city,
      citySlug: slugify(city),
      province: item.location?.province ?? '',
      lat: round(latitude, 5),
      lon: round(longitude, 5),
      points: points.length,
      available,
      maxPower: maxPower || null,
      connectors: [...connectors].sort(),
      acPrice: round(acPrice, 2),
      dcPrice: round(dcPrice, 2),
      updated: latest,
    });
  }
  stations.sort((a, b) => (a.id < b.id ? -1 : 1));
  return stations;
}
