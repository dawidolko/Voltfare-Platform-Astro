/*
 * Inner-page behaviour on the built site: the section sidebar marks the
 * section being read (scroll-spy) and follows clicks and the URL hash, the
 * small-screen section bar opens and closes with Escape, sections reveal on
 * scroll and show at once under reduced motion, stat tiles count up only when
 * motion is allowed, and the old Polish paths redirect.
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

{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll('[data-reveal]')].filter(
        (element) => getComputedStyle(element).opacity !== '1',
      ).length,
  );
  check('reduced motion: nothing waits to be revealed', hidden === 0, `${hidden} hidden`);
  const final = await page.locator('[data-count]').first().textContent();
  check('reduced motion: tile shows its final value', /\d/.test(final ?? ''), String(final));
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const before = await page.evaluate(
    () => getComputedStyle(document.querySelector('#how [data-reveal]')).opacity,
  );
  check('motion allowed: a section below the fold waits to be revealed', before === '0', before);
  await page.locator('#how').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  const after = await page.evaluate(
    () => getComputedStyle(document.querySelector('#how [data-reveal]')).opacity,
  );
  check('and shows once scrolled to', after === '1', after);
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
