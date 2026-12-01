/*
 * Job: petrol, diesel and LPG pump prices for every EU country from the
 * European Commission's Weekly Oil Bulletin.
 *
 *   node scripts/fetch/oil-bulletin.mjs
 *
 * The small "latest prices" workbook is read first; the 4 MB history workbook
 * is only downloaded when the bulletin date moved on, so the three-hourly
 * schedule costs the Commission almost nothing between weekly releases.
 * Reproduction is authorised provided the source is acknowledged, and every
 * screen that shows these prices names the bulletin and its date.
 */
import ExcelJS from 'exceljs';
import { getBuffer } from './lib/http.mjs';
import { latestBulletinDate, parseOilHistory, sheetRows } from './lib/oil.mjs';
import { log, readSnapshot, writeSnapshot } from './lib/snapshot.mjs';

const JOB = 'oil-bulletin';
const FILE = 'oil-bulletin.json';
const LATEST_URL =
  'https://energy.ec.europa.eu/document/download/264c2d0f-f161-4ea3-a777-78faae59bea0_en';
const HISTORY_URL =
  'https://energy.ec.europa.eu/document/download/906e60ca-8b6a-44e7-8589-652854d2fd3f_en';

async function workbook(url) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await getBuffer(url, { timeout: 180_000 }));
  return book;
}

export async function run() {
  const previous = await readSnapshot(FILE);
  const latestBook = await workbook(LATEST_URL);
  const announced = latestBulletinDate(sheetRows(latestBook.worksheets[0]));
  if (announced && previous?.bulletinDate === announced) {
    log(JOB, `bulletin of ${announced} already in the snapshot, nothing to do`);
    return false;
  }

  const historyBook = await workbook(HISTORY_URL);
  const sheet = historyBook.getWorksheet('Prices with taxes');
  if (!sheet) throw new Error('Oil Bulletin layout changed: no "Prices with taxes" sheet');
  const parsed = parseOilHistory(sheetRows(sheet));

  const changed = await writeSnapshot(FILE, {
    source: 'European Commission, Weekly Oil Bulletin',
    sourceUrl: 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en',
    licence: 'Reproduction is authorised provided the source is acknowledged.',
    status: 'connected',
    fetchedAt: new Date().toISOString(),
    unit: 'EUR per litre, consumer prices with all taxes',
    columns: ['date', 'euro95', 'diesel', 'lpg', 'eurPerUnit'],
    ...parsed,
  });
  log(
    JOB,
    changed
      ? `bulletin of ${parsed.bulletinDate} written, ${Object.keys(parsed.latest).length} series`
      : 'no change',
  );
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch((error) => {
    console.error(`::error::[${JOB}] ${error.message}`);
    process.exit(1);
  });
}
