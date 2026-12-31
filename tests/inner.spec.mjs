/*
 * Inner-page behaviour on the built site: the section sidebar marks the
 * section being read (scroll-spy) and follows clicks and the URL hash, the
 * small-screen section bar opens and closes with Escape, back at the top the
 * first section is current again, no part of the home page waits for a scroll
 * to appear, a stat tile shows its final value at once under reduced motion,
 * and the old Polish paths redirect.
 */
import { chromium } from 'playwright';
import { BASE } from './pages.mjs';

let failed = false;
function check(name, pass, detail = '') {
  if (!pass) failed = true;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
}

const browser = await chromium.launch();

{
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/sources/`, { waitUntil: 'networkidle' });
  const links = page.locator('[data-section-link]');
  check('sidebar lists the sections', (await links.count()) >= 3);
  check(
    'first section is current on load',
    (await page.locator('[data-section-link][aria-current="location"]').count()) === 1,
  );
  await links.nth(2).click();
  await page.waitForTimeout(900);
  const current = await page
    .locator('[data-section-link][aria-current="location"]')
    .getAttribute('data-section-link');
  const target = await links.nth(2).getAttribute('data-section-link');
  check('clicking a link makes its section current', current === target, `${current} vs ${target}`);
  check('the URL hash follows', page.url().endsWith(`#${target}`), page.url());
  const top = await page.evaluate(
    (id) => document.getElementById(id)?.getBoundingClientRect().top ?? -1,
    target,
  );
  check('the section clears the sticky header', top >= 60, `top ${Math.round(top)}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  const back = await page
    .locator('[data-section-link][aria-current="location"]')
    .getAttribute('data-section-link');
  const first = await links.first().getAttribute('data-section-link');
  check('back at the top the first section is current', back === first, `${back} vs ${first}`);
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/sources/`, { waitUntil: 'networkidle' });
  const toggle = page.locator('[data-section-toggle]');
  await toggle.click();
  check('mobile section bar opens', (await toggle.getAttribute('aria-expanded')) === 'true');
  await page.keyboard.press('Escape');
  check('Escape closes it', (await toggle.getAttribute('aria-expanded')) === 'false');
  await toggle.click();
  await page.locator('[data-section-link]').nth(1).click();
  check(
    'choosing a section closes the bar',
    (await toggle.getAttribute('aria-expanded')) === 'false',
  );
  await context.close();
}

for (const reducedMotion of ['reduce', 'no-preference']) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion,
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const seen = await page.evaluate(() => {
    const blocks = [...document.querySelectorAll('main section, main section *')].filter(
      (element) => element.getBoundingClientRect().height > 0,
    );
    const hidden = blocks.filter((element) => getComputedStyle(element).opacity === '0');
    return { blocks: blocks.length, hidden: hidden.length };
  });
  check(
    `motion ${reducedMotion}: nothing below the fold waits for a scroll to appear`,
    seen.blocks > 50 && seen.hidden === 0,
    `${seen.hidden} hidden of ${seen.blocks}`,
  );
  if (reducedMotion === 'reduce') {
    const final = await page.locator('[data-count]').first().textContent();
    check('reduced motion: tile shows its final value', /\d/.test(final ?? ''), String(final));
  }
  await context.close();
}

{
  const context = await browser.newContext();
  const page = await context.newPage();
  for (const [from, to] of [
    ['/stacje/', '/stations/'],
    ['/porownanie/', '/compare/'],
    ['/historia/', '/history/'],
  ]) {
    await page.goto(BASE + from, { waitUntil: 'load' });
    await page.waitForURL(`**${to}`, { timeout: 5000 }).catch(() => {});
    check(`old path ${from} lands on ${to}`, new URL(page.url()).pathname === to, page.url());
  }
  await context.close();
}

await browser.close();
process.exit(failed ? 1 : 0);
