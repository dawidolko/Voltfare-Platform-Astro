/*
 * Reading and writing the JSON snapshots in data/.
 *
 * A snapshot is only rewritten when its data changed, so a scheduled run that
 * finds nothing new leaves git clean and commits nothing. The fetchedAt stamp
 * is excluded from that comparison: it records when the data last changed, not
 * when the job last looked.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA_DIR =
  process.env.VOLTFARE_DATA_DIR ??
  join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');

export async function readSnapshot(name) {
  try {
    return JSON.parse(await readFile(join(DATA_DIR, name), 'utf8'));
  } catch {
    return null;
  }
}

function withoutStamp(snapshot) {
  if (!snapshot) return null;
  const { fetchedAt: _fetchedAt, ...rest } = snapshot;
  return JSON.stringify(rest);
}

export function serialise(snapshot) {
  return JSON.stringify(snapshot, null, 1).replace(
    /\[\n\s*([^[\]{}]*?)\n\s*\]/g,
    (_match, body) => `[${body.split(/,\n\s*/).join(',')}]`,
  );
}

export async function writeSnapshot(name, snapshot) {
  const previous = await readSnapshot(name);
  if (withoutStamp(previous) === withoutStamp(snapshot)) {
    return false;
  }
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(join(DATA_DIR, name), `${serialise(snapshot)}\n`);
  return true;
}

export function round(value, digits = 4) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function log(job, message) {
  console.log(`[${job}] ${message}`);
}
