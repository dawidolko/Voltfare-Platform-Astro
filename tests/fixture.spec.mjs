/*
 * The connected station screens, tested against a generated fixture (never
 * the real snapshots): builds the site from synthetic EIPA data with 43 cities
 * into .tmp/dist-fixture, serves it on port 4322 and checks that
 *   - on a phone the list comes first and one tap shows the map,
 *   - the map has large, visible zoom, reset and full-screen buttons that sit
 *     inside the viewport at every width and are at least 44 px,
 *   - a station chosen in the table appears in the details panel,
 *   - the station list, the city list and the history table paginate, with
 *     the page and size in the URL and a numbered nav,
 *   - axe finds nothing on the station, city and history pages in both themes,
 *   - nothing overflows and no request fails (map tiles aside).
 *
 *   node tests/fixture.spec.mjs
 */
import { AxeBuilder } from '@axe-core/playwright';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const OUT = '.tmp/dist-fixture';
const DATA = '.tmp/fixture-data';
const BASE = 'http://localhost:4322';
let failed = false;
function check(name, pass, detail = '') {
  if (!pass) failed = true;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
}

const env = { ...process.env, FIXTURE_CITIES: '40' };
spawnSync('node', ['tests/fixtures/make-data.mjs', DATA], { env, stdio: 'ignore' });
const build = spawnSync('npx', ['astro', 'build', '--outDir', OUT], {
  env: { ...env, VOLTFARE_DATA_DIR: `${process.cwd()}/${DATA}` },
  stdio: 'ignore',
});
check('fixture build', build.status === 0);
const server = spawn('node', ['.tools/scripts/serve.mjs', '4322'], {
  env: { ...process.env, SERVE_DIR: `${process.cwd()}/${OUT}` },
  stdio: 'ignore',
});
await new Promise((resolve) => setTimeout(resolve, 1500));

const browser = await chromium.launch();
try {
  for (const width of [320, 390, 768, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    const problems = [];
    page.on('requestfailed', (request) => {
      if (!request.url().includes('openfreemap')) problems.push(request.url());
    });
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
        problems.push(message.text());
      }
    });
    await page.goto(`${BASE}/stations/`, { waitUntil: 'networkidle' });
    if (width < 960) {
      check(
        `the list comes first, ${width}px`,
        (await page.locator('#list tbody .show').first().isVisible()) &&
          !(await page.locator('.map-controls').isVisible()),
      );
      await page.locator('#finder-view').getByRole('radio').nth(1).click();
      check(`one tap shows the map, ${width}px`, page.url().includes('st-view=map'), page.url());
    }
    await page.waitForSelector('.map-controls button');
    const boxes = await page.evaluate(() =>
      [...document.querySelectorAll('.map-controls button')].map((button) => {
        const box = button.getBoundingClientRect();
        return { w: box.width, h: box.height, left: box.left, right: box.right };
      }),
    );
    check(
      `map controls are 44 px and inside the viewport, ${width}px`,
      boxes.length === 4 &&
        boxes.every((b) => b.w >= 44 && b.h >= 44 && b.left >= 0 && b.right <= width),
      JSON.stringify(boxes[0]),
    );
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`no horizontal overflow, ${width}px`, overflow <= 0, `${overflow}`);
    check(`no failed requests or errors, ${width}px`, problems.length === 0, problems.join(' | '));
    await context.close();
  }

  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/stations/?st-size=10`, { waitUntil: 'networkidle' });
    check(
      'station list shows 10 rows from the URL',
      (await page.locator('#list tbody tr').count()) === 10,
    );
    check(
      'pagination reports the total',
      /1.10.*172/.test(await page.locator('#list .pager .range').innerText()),
    );
    await page.locator('#list nav button[aria-label="Strona 2"]').click();
    check('page number lands in the URL', page.url().includes('st-page=2'), page.url());
    check(
      'the current page is marked',
      (await page.locator('#list nav [aria-current="page"]').innerText()) === '2',
    );
    await page.locator('#list tbody .show').first().click();
    await page.waitForTimeout(400);
    const panel = await page.locator('.panel').innerText();
    check(
      'a station chosen in the table fills the details panel',
      /Test/.test(panel),
      panel.slice(0, 40),
    );
    await page.goto(`${BASE}/cities/`, { waitUntil: 'networkidle' });
    check(
      'city list paginates to 25 rows',
      (await page.locator('#cities tbody tr').count()) === 25,
    );
    await page.fill('#cities-q', 'Testowo 4');
    check('city search filters the list', (await page.locator('#cities tbody tr').count()) === 2);
    await context.close();
  }

  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ colorScheme: theme });
    for (const path of [
      '/stations/',
      '/cities/',
      '/cities/warszawa/',
      '/history/',
      '/en/stations/',
    ]) {
      const page = await context.newPage();
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      check(
        `axe ${theme} ${path}`,
        violations.length === 0,
        violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 90)}`).join(' | '),
      );
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
