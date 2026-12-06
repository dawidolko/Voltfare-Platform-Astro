/*
 * Finishes the installable-app files in the build output: stamps the build
 * version into the service worker, so every deploy gets a fresh cache name
 * and old caches are cleaned up, and drops the header comments of sw.js and
 * pwa.js, so no source comments reach the browser.
 *
 *   node .tools/scripts/stamp-sw.mjs <output folder>
 *
 * The version is the commit SHA in CI and a timestamp locally.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
if (!folder) {
  console.error('Usage: node .tools/scripts/stamp-sw.mjs <output folder>');
  process.exit(1);
}
const version = (process.env.GITHUB_SHA ?? '').slice(0, 12) || Date.now().toString(36);
const worker = join(folder, 'sw.js');
const source = readFileSync(worker, 'utf8');
if (!source.includes('__PWA_VERSION__')) {
  console.error(`${worker} has no version placeholder`);
  process.exit(1);
}
writeFileSync(worker, source.replace('__PWA_VERSION__', version));
for (const name of ['sw.js', 'pwa.js']) {
  const file = join(folder, name);
  if (existsSync(file))
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^\/\*[\s\S]*?\*\/\s*/, ''));
}
console.log(`Stamped ${worker} with version ${version}`);
