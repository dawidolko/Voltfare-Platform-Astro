/*
 * Generates the brand files from one source: favicon.svg, favicon.ico, the
 * PNG app icons, the 1200x630 sharing image (public/og-default.png) and the
 * README banner (docs/readme/banner.webp). The sharing image and the banner
 * are laid out in HTML and rendered with Playwright, so they use the site's
 * own fonts from node_modules; sharp turns the renders into the final files.
 *
 *   node .tools/scripts/brand-assets.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const font = async (pkg, file) =>
  (await readFile(require.resolve(`${pkg}/files/${file}`))).toString('base64');

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="6" fill="#1d2623"/><path d="M18.5 5 9 18h6l-2 9 10-13.5h-6.2z" fill="#3dff7a"/></svg>`;

function ico(png) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(32, 6);
  header.writeUInt8(32, 7);
  header.writeUInt8(0, 8);
  header.writeUInt8(0, 9);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

function card({ width, height, title, lede, rows, lang }) {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
@font-face{font-family:BSD;src:url(data:font/woff2;base64,${FONTS.display}) format('woff2');font-weight:100 900}
@font-face{font-family:ARC;src:url(data:font/woff2;base64,${FONTS.body}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:${width}px;height:${height}px;background:#f6f8f7;font-family:ARC;color:#101714;display:grid;grid-template-columns:1fr ${Math.round(height * 0.62)}px;gap:56px;padding:${Math.round(height * 0.11)}px ${Math.round(height * 0.12)}px;align-items:center;border-bottom:${Math.round(height * 0.02)}px solid #3dff7a}
.brand{display:flex;align-items:center;gap:14px;font-family:BSD;font-weight:800;font-size:${Math.round(height * 0.075)}px;margin-bottom:${Math.round(height * 0.05)}px}
.brand svg{width:${Math.round(height * 0.08)}px;height:${Math.round(height * 0.08)}px}
h1{font-family:BSD;font-weight:800;font-size:${Math.round(height * 0.12)}px;line-height:1;max-width:14ch}
p{font-size:${Math.round(height * 0.042)}px;color:#4b5a53;margin-top:${Math.round(height * 0.045)}px;max-width:36ch;line-height:1.35}
.sign{background:#1d2623;border-radius:22px 22px 6px 6px;padding:${Math.round(height * 0.035)}px;display:grid;gap:${Math.round(height * 0.016)}px}
.row{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:16px;background:#0b100e;border-radius:4px;padding:${Math.round(height * 0.016)}px ${Math.round(height * 0.022)}px;color:#c8d6cf;font-size:${Math.round(height * 0.036)}px}
.row.power{border-left:5px solid #3dff7a}
.bar{height:${Math.round(height * 0.04)}px;border-radius:3px;background:#3dff7a;justify-self:end}
.row:not(.power) .bar{background:#eef5f0}
.post{display:flex;justify-content:center;gap:${Math.round(height * 0.16)}px;height:${Math.round(height * 0.06)}px}
.post span{width:16px;background:#1d2623}
</style></head><body><div><div class="brand">${mark}Voltfare</div><h1>${title}</h1><p>${lede}</p></div>
<div><div class="sign">${rows.map(([label, w, power]) => `<div class="row${power ? ' power' : ''}"><span>${label}</span><span class="bar" style="width:${w}%"></span></div>`).join('')}</div><div class="post"><span></span><span></span></div></div></body></html>`;
}

const FONTS = {
  display: await font(
    '@fontsource-variable/big-shoulders-display',
    'big-shoulders-display-latin-ext-wght-normal.woff2',
  ),
  body: await font('@fontsource-variable/archivo', 'archivo-latin-ext-wght-normal.woff2'),
};

await mkdir('public', { recursive: true });
await mkdir('docs/readme', { recursive: true });
await writeFile('public/favicon.svg', `${mark}\n`);
const markBuffer = Buffer.from(mark);
await sharp(markBuffer, { density: 600 })
  .resize(32, 32)
  .png()
  .toBuffer()
  .then((png) => writeFile('public/favicon.ico', ico(png)));
for (const [file, size] of [
  ['public/apple-touch-icon.png', 180],
  ['public/icon-192.png', 192],
  ['public/icon-512.png', 512],
]) {
  await sharp(markBuffer, { density: 1200 })
    .resize(size, size)
    .flatten({ background: '#f6f8f7' })
    .png()
    .toFile(file);
}

const browser = await chromium.launch();
async function render(html, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: 'png' });
  await page.close();
  return png;
}

const og = await render(
  card({
    width: 1200,
    height: 630,
    lang: 'pl',
    title: 'Ile kosztuje 100 km na prądzie, a ile na benzynie',
    lede: 'Prąd w domu, ładowarki i paliwa w każdym kraju UE. Każda liczba ze źródłem i datą.',
    rows: [
      ['Benzyna 95', 82],
      ['Diesel', 90],
      ['LPG', 46],
      ['Prąd w domu', 52, true],
      ['Ładowarka DC', 70, true],
    ],
  }),
  1200,
  630,
);
await sharp(og).png({ compressionLevel: 9 }).toFile('public/og-default.png');

const banner = await render(
  card({
    width: 1600,
    height: 560,
    lang: 'en',
    title: 'What charging an electric car really costs',
    lede: 'Home power, public chargers and fuel in every EU country. Every number with its source and date.',
    rows: [
      ['Petrol 95', 82],
      ['Diesel', 90],
      ['LPG', 46],
      ['Home power', 52, true],
      ['DC charger', 70, true],
    ],
  }),
  1600,
  560,
);
await sharp(banner).webp({ quality: 88 }).toFile('docs/readme/banner.webp');
await browser.close();
console.log('Brand assets written.');
