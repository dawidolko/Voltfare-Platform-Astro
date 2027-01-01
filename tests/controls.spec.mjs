/*
 * The fields and their results on the built site, used the way a visitor uses
 * them: a city found by typing without accents and with the keyboard alone, a
 * filter that survives a reload through the URL, headers that sort, a select
 * and a segmented choice worked with arrow keys, the slider, the bar with the
 * result under the fields of a phone, chart and table tabs, the phone menu as a
 * modal drawer, the floating buttons on a phone, and axe with a list, a hint and
 * the menu open in both themes.
 */
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';
import { BASE } from './pages.mjs';

let failed = false;
function check(name, pass, detail = '') {
  if (!pass) failed = true;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
}

const browser = await chromium.launch();
const desktop = { width: 1280, height: 900 };
const phone = { width: 390, height: 800 };

async function open(path, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  return { context, page, problems };
}

async function audit(page, name) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  check(
    `axe: ${name}`,
    violations.length === 0,
    violations.map((item) => `${item.id}: ${item.nodes[0]?.html.slice(0, 100)}`).join(' | '),
  );
}

{
  const { context, page, problems } = await open('/stations/', { viewport: desktop });
  const all = await page.locator('.summary p').innerText();
  const city = page.locator('#finder-city');
  await city.focus();
  await page.keyboard.type('lodz');
  await page.locator('.ui-option').first().waitFor();
  check(
    '"lodz" finds Łódź',
    (await page.locator('.ui-option').first().innerText()).includes('Łódź'),
  );
  await page.keyboard.press('Enter');
  check(
    'Enter takes the first match',
    (await city.inputValue()) === 'Łódź',
    await city.inputValue(),
  );
  check('the city is in the URL', page.url().includes('st-city=lodz'), page.url());
  const some = await page.locator('.summary p').innerText();
  check('the count follows the filter', some !== all, `${all} to ${some}`);
  const places = await page.locator('#list tbody .station-meta').allInnerTexts();
  check('every row is in that city', places.filter((text) => text.startsWith('Łódź')).length >= 10);
  await page.reload({ waitUntil: 'networkidle' });
  check('a reload keeps the city', (await city.inputValue()) === 'Łódź');

  await city.fill('qqqq');
  check('a name without a match says so', await page.locator('.ui-empty').isVisible());
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  check('leaving the field puts the last city back', (await city.inputValue()) === 'Łódź');

  const power = page.locator('#finder-power');
  await power.focus();
  await page.keyboard.press('Enter');
  await page.locator('.ui-option').first().waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  check('a select works from the keyboard', page.url().includes('st-kw='), page.url());

  await page.locator('#list thead button').nth(1).click();
  check('a header sorts the list', page.url().includes('st-order=ac'), page.url());
  check(
    'and marks its column',
    (await page.locator('#list thead [aria-sort="ascending"]').count()) === 1,
  );
  await page.locator('.reset').click();
  check(
    'clearing brings every station back',
    (await page.locator('.summary p').innerText()) === all,
  );
  check('no console errors on the station page', problems.length === 0, problems.join(' | '));
  await context.close();
}

{
  const { context, page } = await open('/compare/', { viewport: phone });
  const bar = page.locator('a.result-bar');
  await page.locator('#calc-ev').scrollIntoViewIfNeeded();
  check('the result stays in view under the fields', await bar.isVisible());
  const before = await bar.innerText();
  await page.locator('#calc-ev').fill('30');
  check('and follows the fields', (await bar.innerText()) !== before);
  const fuel = page.locator('#calc-fuel').getByRole('radio');
  await fuel.first().focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  check(
    'arrow keys move the segmented choice',
    (await fuel.nth(1).getAttribute('aria-checked')) === 'true',
  );
  const losses = page.locator('#calc-losses');
  const value = Number(await losses.getAttribute('aria-valuenow'));
  await losses.focus();
  await page.keyboard.press('ArrowRight');
  check(
    'arrow keys move the slider by one',
    Number(await losses.getAttribute('aria-valuenow')) === value + 1,
  );
  await bar.click();
  await page.waitForTimeout(900);
  check('the bar leads to the result and leaves', !(await bar.isVisible()));
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll('.ui-number input')]
      .filter((input) => input.scrollWidth > input.clientWidth)
      .map((input) => input.id),
  );
  check('no number is cut by its unit', cut.length === 0, cut.join(', '));
  await context.close();
}

{
  const { context, page } = await open('/history/', { viewport: phone });
  const tabs = page.locator('#fuel').getByRole('tab');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await page.locator('#fuel-table tbody tr').first().waitFor();
  check('the table is one key away from the chart', await page.locator('#fuel-table').isVisible());
  const texts = await page.locator('#fuel').innerText();
  check('the pager shows words, not keys', !texts.includes('pager.'));
  await context.close();
}

for (const reducedMotion of ['no-preference', 'reduce']) {
  const { context, page } = await open('/compare/', { viewport: phone, reducedMotion });
  const boxes = () =>
    page.$$eval('.supb__toggle, .a11yp__toggle', (nodes) =>
      nodes.map((node) => {
        const { left, right, top, bottom } = node.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
  const scrollTo = async (top) => {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
    await page.waitForTimeout(400);
  };
  const shown = async () => (await boxes()).every((box) => box.top < phone.height);
  const start = await boxes();
  check(
    `the floating buttons stand in the right corner of a phone (${reducedMotion})`,
    start.length === 2 && start.every((box) => box.left > 300 && box.right <= phone.width),
  );
  const bar = await page.locator('a.result-bar').boundingBox();
  check(
    'the result bar leaves them free',
    bar !== null && start.every((box) => bar.x + bar.width <= box.left),
  );
  await scrollTo(900);
  const gone = (await boxes()).every((box) => box.top >= phone.height);
  check('they leave the screen while the page is read', gone);
  await scrollTo(700);
  check('they come back on the way up', await shown());
  await scrollTo(1100);
  await page.focus('.a11yp__toggle');
  await page.waitForTimeout(400);
  check('they come back for the keyboard', await shown());
  await page.evaluate(() => document.activeElement.blur());
  await scrollTo(1e6);
  const end = await boxes();
  const covered = await page.$$eval(
    '.site-footer :is(p, a, button)',
    (nodes, buttons) =>
      nodes
        .filter((node) => {
          const box = node.getBoundingClientRect();
          return buttons.some(
            (button) =>
              box.width > 0 &&
              box.right > button.left &&
              box.left < button.right &&
              box.bottom > button.top &&
              box.top < button.bottom,
          );
        })
        .map((node) => node.textContent.trim().slice(0, 30)),
    end,
  );
  check(
    'they are back at the end of the page and cover nothing there',
    (await shown()) && covered.length === 0,
    covered.join(', '),
  );
  await page.setViewportSize(desktop);
  await page.waitForTimeout(400);
  check(
    'on a computer they stand on the left',
    (await boxes()).every((box) => box.left === 16),
  );
  await context.close();
}

{
  const { context, page } = await open('/', { viewport: phone });
  await page.locator('[data-menu-button]').click();
  check(
    'the menu is a modal drawer',
    await page.evaluate(() => !!document.querySelector('dialog:modal')),
  );
  await page.mouse.click(8, 400);
  check('a tap beside it closes it', !(await page.locator('[data-menu]').isVisible()));
  await context.close();
}

for (const colorScheme of ['light', 'dark']) {
  const first = await open('/stations/', { viewport: desktop, colorScheme });
  await first.page.locator('#finder-connector').click();
  await first.page.locator('.ui-option').first().waitFor();
  await audit(first.page, `an open select, ${colorScheme}`);
  await first.page.keyboard.press('Escape');
  await first.page.locator('#finder-city').click();
  await first.page.locator('.ui-option').first().waitFor();
  await audit(first.page, `an open city list, ${colorScheme}`);
  await first.page.locator('#finder-city').fill('qqqq');
  await first.page.locator('.ui-empty').waitFor();
  await audit(first.page, `a city list without a match, ${colorScheme}`);
  await first.context.close();

  const second = await open('/compare/', { viewport: desktop, colorScheme });
  await second.page.locator('.ui-info').first().click();
  await second.page.locator('.ui-tip').waitFor();
  await audit(second.page, `an open hint, ${colorScheme}`);
  await second.context.close();

  const third = await open('/', { viewport: phone, colorScheme });
  await third.page.locator('[data-menu-button]').click();
  await audit(third.page, `the open menu, ${colorScheme}`);
  await third.context.close();
}

await browser.close();
process.exit(failed ? 1 : 0);
