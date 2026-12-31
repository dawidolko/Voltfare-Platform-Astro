/*
 * Takes the README screenshots from the built site served by serve.mjs:
 * the home page, the calculator and the sources page, on desktop and on a
 * phone, in the light and the dark theme, into docs/readme/. Motion is off, so
 * the tiles show their final numbers and not a step of the count-up.
 *
 *   node .tools/scripts/serve.mjs & node .tools/scripts/screenshots.mjs
 */
import { chromium } from 'playwright';

const base = process.env.TEST_BASE_URL ?? 'http://localhost:4321';
const shots = [
  ['home', '/'],
  ['compare', '/compare/'],
  ['history', '/history/'],
  ['sources', '/sources/'],
];
const sizes = { desktop: { width: 1366, height: 860 }, mobile: { width: 390, height: 844 } };

const browser = await chromium.launch();
for (const theme of ['light', 'dark']) {
  for (const [size, viewport] of Object.entries(sizes)) {
    const context = await browser.newContext({
      colorScheme: theme,
      viewport,
      reducedMotion: 'reduce',
    });
    for (const [name, path] of shots) {
      const page = await context.newPage();
      await page.goto(base + path, { waitUntil: 'networkidle' });
      await page.screenshot({ path: `docs/readme/${name}-${size}-${theme}.png` });
      await page.close();
    }
    await context.close();
  }
}
await browser.close();
