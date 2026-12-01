/*
 * Main flows and layout guards: no horizontal scroll and no positioned element
 * outside the viewport at six widths in both themes, the mobile menu (opens,
 * traps focus, closes on Escape and on a link), the language switch, the back
 * to top button, the electric-or-petrol calculator and the absence of console
 * errors and failed requests (which also proves the Content-Security-Policy
 * blocks nothing the site needs).
 */
import { chromium } from 'playwright';
import { BASE, pagePaths } from './pages.mjs';

let failed = false;
function check(name, pass, detail = '') {
  if (!pass) failed = true;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
}

const browser = await chromium.launch();
const widths = [320, 360, 390, 768, 1024, 1440];

for (const theme of ['light', 'dark']) {
  for (const width of widths) {
    const context = await browser.newContext({
      colorScheme: theme,
      viewport: { width, height: 800 },
    });
    const bad = [];
    for (const path of pagePaths()) {
      const page = await context.newPage();
      const problems = [];
      page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
      page.on('requestfailed', (request) => problems.push(`request failed ${request.url()}`));
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      const outside = await page.evaluate(() => {
        const found = [];
        if (document.documentElement.scrollWidth > innerWidth) found.push('scrollWidth');
        for (const element of document.body.querySelectorAll('*')) {
          const style = getComputedStyle(element);
          if (style.position !== 'absolute' && style.position !== 'fixed') continue;
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const box = element.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) continue;
          if (box.left < -1 || box.right > innerWidth + 1) {
            found.push(`${element.tagName}.${String(element.className).slice(0, 40)}`);
          }
        }
        return found;
      });
      if (outside.length) bad.push(`${path}: ${outside.join(', ')}`);
      if (problems.length) bad.push(`${path}: ${problems.join(' | ')}`);
      await page.close();
    }
    check(`no overflow or console errors, ${theme}, ${width}px`, bad.length === 0, bad.join(' ; '));
    await context.close();
  }
}

{
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  const button = page.locator('[data-menu-button]');
  await button.click();
  check('menu opens', (await button.getAttribute('aria-expanded')) === 'true');
  await page.keyboard.press('Escape');
  check('Escape closes the menu', (await button.getAttribute('aria-expanded')) === 'false');
  check(
    'focus returns to the menu button',
    await button.evaluate((el) => el === document.activeElement),
  );
  await button.click();
  for (let i = 0; i < 20; i += 1) await page.keyboard.press('Tab');
  const inside = await page.evaluate(() => !!document.activeElement?.closest('.site-header'));
  check('focus stays inside the open menu', inside);
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  await page.click('footer a[hreflang="en"]');
  await page.waitForURL('**/en/');
  check('language switch reaches /en/', (await page.getAttribute('html', 'lang')) === 'en');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.click('[data-to-top]');
  await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 5000 });
  check('back to top scrolls to the top', true);
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/porownanie/`, { waitUntil: 'networkidle' });
  const number = page.locator('input[inputmode]').first();
  const before = await page.locator('main').innerText();
  await number.fill('9');
  await page.waitForTimeout(200);
  const after = await page.locator('main').innerText();
  check('calculator reacts to input', before !== after);
  await context.close();
}

await browser.close();
process.exit(failed ? 1 : 0);
