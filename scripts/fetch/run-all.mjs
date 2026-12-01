/*
 * Runs every data job one after another and reports which changed a snapshot.
 *
 *   node scripts/fetch/run-all.mjs
 *
 * A failing source does not stop the others: its snapshot stays as it was and
 * the run exits with an error at the end, so the scheduled workflow still
 * commits what did refresh and then shows the failure.
 */
import { run as eipa } from './eipa.mjs';
import { run as electricity } from './eurostat-electricity.mjs';
import { run as oil } from './oil-bulletin.mjs';
import { run as openChargeMap } from './open-charge-map.mjs';

const jobs = {
  'oil-bulletin': oil,
  'eurostat-electricity': electricity,
  eipa,
  'open-charge-map': openChargeMap,
};
const failed = [];
for (const [name, job] of Object.entries(jobs)) {
  try {
    const changed = await job();
    console.log(`${name}: ${changed ? 'updated' : 'unchanged'}`);
  } catch (error) {
    failed.push(name);
    console.error(`::error::[${name}] ${error.message}`);
  }
}
process.exit(failed.length ? 1 : 0);
