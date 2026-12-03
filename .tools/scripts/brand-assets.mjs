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

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="4" fill="#1f4fff"/><path d="M18.5 5 9 18h6l-2 9 10-13.5h-6.2z" fill="#ffffff"/></svg>`;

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
  const u = (f) => Math.round(height * f);
  const face = (family, data) =>
    data
      .map(
        (d) =>
          `@font-face{font-family:${family};src:url(data:font/woff2;base64,${d}) format('woff2');font-weight:100 900}`,
      )
      .join('');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
${face('OXN', FONTS.display)}${face('PLX', FONTS.body)}
*{box-sizing:border-box;margin:0}
body{width:${width}px;height:${height}px;background:#f3f5f9;font-family:PLX;color:#0d1526;display:grid;grid-template-columns:1fr ${u(0.66)}px;gap:56px;padding:${u(0.11)}px ${u(0.12)}px;align-items:center;border-bottom:${u(0.02)}px solid #1f4fff}
.brand{display:flex;align-items:center;gap:14px;font-family:OXN;font-weight:700;font-size:${u(0.07)}px;margin-bottom:${u(0.05)}px}
.brand svg{width:${u(0.08)}px;height:${u(0.08)}px}
h1{font-family:OXN;font-weight:700;font-size:${u(0.095)}px;line-height:1.05;letter-spacing:-0.01em;max-width:16ch}
p{font-size:${u(0.04)}px;color:#4a566b;margin-top:${u(0.045)}px;max-width:36ch;line-height:1.4}
.unit{background:#0c1630;border-radius:18px 18px 5px 5px;padding:${u(0.03)}px}
.screen{background:#061026;border:1px solid #1b2a52;border-radius:6px;padding:${u(0.022)}px ${u(0.028)}px;display:grid}
.row{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:12px;padding:${u(0.017)}px 0;border-top:1px dashed #1f3160;color:#d3dcf3;font-size:${u(0.034)}px}
.row:first-child{border-top:0}
.tag{font-family:OXN;font-weight:700;font-size:${u(0.022)}px;color:#8c9bbd;border:1px solid #2f4478;border-radius:3px;padding:0 6px}
.bar{height:${u(0.032)}px;border-radius:2px;background:#7fe0ff;justify-self:end}
.row.fuel .bar{background:#3a4c7a}
.sockets{display:flex;justify-content:center;gap:18px;margin-top:${u(0.028)}px}
.sockets span{width:${u(0.075)}px;height:${u(0.075)}px;border-radius:50%;border:2px solid #23345c;background:#061026}
.plinth{height:${u(0.035)}px;margin:0 18%;background:#0c1630}
</style></head><body><div><div class="brand">${mark}Voltfare</div><h1>${title}</h1><p>${lede}</p></div>
<div><div class="unit"><div class="screen">${rows.map(([label, w, tag]) => `<div class="row${tag ? '' : ' fuel'}"><span>${label}</span>${tag ? `<span class="tag">${tag}</span>` : '<span></span>'}<span class="bar" style="width:${w}%"></span></div>`).join('')}</div><div class="sockets"><span></span><span></span></div></div><div class="plinth"></div></div></body></html>`;
}

const FONTS = {
  display: [
    await font('@fontsource-variable/oxanium', 'oxanium-latin-wght-normal.woff2'),
    await font('@fontsource-variable/oxanium', 'oxanium-latin-ext-wght-normal.woff2'),
  ],
  body: [
    await font('@fontsource-variable/ibm-plex-sans', 'ibm-plex-sans-latin-wght-normal.woff2'),
    await font('@fontsource-variable/ibm-plex-sans', 'ibm-plex-sans-latin-ext-wght-normal.woff2'),
  ],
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
    .flatten({ background: '#f3f5f9' })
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
    lede: 'Ceny za kWh na ładowarkach z rejestru EIPA, prąd w domu i paliwa w całej UE. Każda liczba ze źródłem i datą.',
    rows: [
      ['Ładowarka DC', 92, 'DC'],
      ['Ładowarka AC', 72, 'AC'],
      ['Prąd w domu', 48, 'kWh'],
      ['Benzyna 95', 80],
      ['Diesel', 88],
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
    lede: 'Prices per kWh at public chargers from the EIPA register, home power and fuel across the EU. Every number with its source and date.',
    rows: [
      ['DC charger', 92, 'DC'],
      ['AC charger', 72, 'AC'],
      ['Home power', 48, 'kWh'],
      ['Petrol 95', 80],
      ['Diesel', 88],
    ],
  }),
  1600,
  560,
);
await sharp(banner).webp({ quality: 88 }).toFile('docs/readme/banner.webp');
await browser.close();
console.log('Brand assets written.');
