/*
 * Theme persistence: the system preference is followed without a stored
 * choice, an explicit choice survives a language switch and a reload, and an
 * explicit light choice on a dark system is not overridden.
 */
import { chromium } from 'playwright';
import { BASE } from './pages.mjs';

let failed = false;
function check(name, pass, detail = '') {
  if (!pass) failed = true;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
}

const browser = await chromium.launch();
const theme = (page) => page.getAttribute('html', 'data-theme');

{
  const context = await browser.newContext({ colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  const before = await theme(page);
  await page.click('a[hreflang="en"] >> nth=0');
  await page.waitForURL('**/en/');
  check(
    'system dark survives the language switch',
    before === 'dark' && (await theme(page)) === 'dark',
  );
  await context.close();
}

{
  const context = await browser.newContext({ colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  await page.click('[data-theme-toggle]');
  check('toggle switches dark to light', (await theme(page)) === 'light');
  await page.reload();
  check('explicit light survives a reload on a dark system', (await theme(page)) === 'light');
  await page.click('a[hreflang="en"] >> nth=0');
  await page.waitForURL('**/en/');
  check('explicit light survives the language switch', (await theme(page)) === 'light');
  await context.close();
}

await browser.close();
process.exit(failed ? 1 : 0);
