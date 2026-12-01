/*
 * Parser for the European Commission's Weekly Oil Bulletin history workbook.
 *
 * The sheet "Prices with taxes" is wide: one block of columns per country,
 * headed by codes such as PL_price_with_tax_euro95. Prices are in euro per
 * 1000 litres. For countries outside the euro area the column just before the
 * Euro-super 95 column holds that week's exchange rate as euro per unit of the
 * national currency, which is how the national price is recovered without a
 * second source. Rows are weeks, newest first, until the notes at the bottom.
 */
import { COUNTRIES } from './countries.mjs';
import { round } from './snapshot.mjs';

function cellValue(value) {
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value;
    if ('result' in value) return value.result;
    if ('richText' in value) return value.richText.map((part) => part.text).join('');
  }
  return value;
}

function toIsoDate(value) {
  const cell = cellValue(value);
  if (cell instanceof Date) return cell.toISOString().slice(0, 10);
  if (typeof cell === 'string' && /^\d{4}-\d{2}-\d{2}/.test(cell)) return cell.slice(0, 10);
  return null;
}

function perLitre(value) {
  const cell = cellValue(value);
  return typeof cell === 'number' && cell > 0 ? round(cell / 1000, 4) : null;
}

export function sheetRows(worksheet) {
  const rows = [];
  worksheet.eachRow({ includeEmpty: true }, (row) => {
    rows.push(row.values.slice(1).map(cellValue));
  });
  return rows;
}

export function parseOilHistory(rows, { since = '2021-01-01' } = {}) {
  const header = rows[0] ?? [];
  const blocks = [];
  header.forEach((name, index) => {
    const match = typeof name === 'string' && /^([A-Z]{2,3})_price_with_tax_euro95$/.exec(name);
    if (!match) return;
    const code = match[1] === 'EU' ? 'EU' : match[1];
    if (code !== 'EU' && !(code in COUNTRIES)) return;
    const find = (suffix) => header.indexOf(`${match[1]}_price_with_tax_${suffix}`);
    blocks.push({ code, euro95: index, diesel: find('diesel'), lpg: find('LPG'), rate: index - 1 });
  });
  if (blocks.length < 20) {
    throw new Error(`Oil Bulletin layout changed: found ${blocks.length} country blocks`);
  }

  const history = {};
  let latestDate = null;
  for (const row of rows.slice(1)) {
    const date = toIsoDate(row[0]);
    if (!date) continue;
    if (date < since) continue;
    latestDate = latestDate && latestDate > date ? latestDate : date;
    for (const block of blocks) {
      const euro95 = perLitre(row[block.euro95]);
      const diesel = block.diesel >= 0 ? perLitre(row[block.diesel]) : null;
      const lpg = block.lpg >= 0 ? perLitre(row[block.lpg]) : null;
      if (euro95 === null && diesel === null) continue;
      const rawRate = cellValue(row[block.rate]);
      const rate = typeof rawRate === 'number' && rawRate > 0 ? Number(rawRate.toPrecision(6)) : 1;
      (history[block.code] ??= []).push([date, euro95, diesel, lpg, rate]);
    }
  }
  if (!latestDate) throw new Error('Oil Bulletin layout changed: no dated rows');

  for (const series of Object.values(history)) {
    series.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }

  const latest = {};
  for (const [code, series] of Object.entries(history)) {
    const [date, euro95, diesel, lpg, rate] = series[series.length - 1];
    latest[code] = {
      date,
      currency: code === 'EU' ? 'EUR' : rate === 1 ? 'EUR' : COUNTRIES[code],
      eurPerUnit: rate,
      euro95,
      diesel,
      lpg,
    };
  }
  return { bulletinDate: latestDate, latest, history };
}

export function latestBulletinDate(rows) {
  for (const row of rows.slice(0, 5)) {
    const date = toIsoDate(row[0]);
    if (date) return date;
  }
  return null;
}
