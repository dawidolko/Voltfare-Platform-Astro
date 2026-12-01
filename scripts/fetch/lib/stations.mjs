/*
 * Small helpers shared by the station sources (EIPA and Open Charge Map):
 * a median, a URL-safe city slug and the national price summary that the
 * price history appends to once a day.
 */

export function median(values) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function slugify(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'l')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function summarise(stations) {
  const ac = stations.map((station) => station.acPrice).filter((price) => price !== null);
  const dc = stations.map((station) => station.dcPrice).filter((price) => price !== null);
  return {
    stations: stations.length,
    pricedAc: ac.length,
    pricedDc: dc.length,
    acMedian: median(ac),
    dcMedian: median(dc),
    acMin: ac.length ? Math.min(...ac) : null,
    dcMin: dc.length ? Math.min(...dc) : null,
  };
}

export function appendHistory(history, date, summary) {
  const rows = (history?.rows ?? []).filter((row) => row[0] !== date);
  rows.push([date, summary.acMedian, summary.dcMedian, summary.stations]);
  rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return rows.slice(-730);
}
