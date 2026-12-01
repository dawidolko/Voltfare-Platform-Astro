/*
 * Builds the responsive photo files in public/img/ from the licensed
 * originals kept (untracked) in .tmp/src-img/: three widths each in AVIF,
 * WebP and JPEG. The hero is cropped to the charger; the cable photo to
 * a 16:9 frame. Sources and licences are listed in public/credits.json.
 *
 *   node .tools/scripts/photos.mjs
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const jobs = [
  {
    name: 'hero',
    file: '.tmp/src-img/hero.jpg',
    crop: { left: 1000, top: 960, width: 2400, height: 1300 },
    widths: [640, 1024, 1600],
  },
  {
    name: 'cable',
    file: '.tmp/src-img/cable.jpg',
    crop: { left: 700, top: 0, width: 3900, height: 2752 },
    widths: [480, 800, 1200],
  },
];

await mkdir('public/img', { recursive: true });
for (const job of jobs) {
  for (const width of job.widths) {
    const base = sharp(job.file).rotate().extract(job.crop).resize({ width });
    const out = `public/img/${job.name}-${width}`;
    await base.clone().avif({ quality: 45, effort: 6 }).toFile(`${out}.avif`);
    await base.clone().webp({ quality: 66 }).toFile(`${out}.webp`);
    await base.clone().jpeg({ quality: 70, mozjpeg: true }).toFile(`${out}.jpg`);
  }
}
