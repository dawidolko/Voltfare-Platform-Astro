/*
 * Accessibility audit: axe-core (WCAG 2.0, 2.1 and 2.2 level A and AA rules)
 * on every page in the sitemap and the 404 page, in the light and the dark
 * theme. Passing is a floor, not a certificate. Run against the built site:
 *
 *   npm run build && node .tools/scripts/serve.mjs & node tests/a11y.spec.mjs
 */
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';
import { BASE, pagePaths } from './pages.mjs';

const browser = await chromium.launch();
let failures = 0;

for (const theme of ['light', 'dark']) {
  const context = await browser.newContext({ colorScheme: theme });
  for (const path of [...pagePaths(), '/404.html']) {
    const page = await context.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    if (violations.length === 0) {
      console.log(`PASS  ${theme}  ${path}`);
    } else {
      failures += violations.length;
      for (const item of violations) {
        console.log(`FAIL  ${theme}  ${path}  ${item.id}: ${item.nodes[0]?.html.slice(0, 120)}`);
      }
    }
    await page.close();
  }
  await context.close();
}

await browser.close();
if (failures > 0) {
  console.log(`${failures} accessibility violation(s)`);
  process.exit(1);
}
