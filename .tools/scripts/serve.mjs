/*
 * A minimal static server for the built site in dist/, used by the browser
 * tests and the screenshot script locally and in CI. It serves index.html for
 * directory URLs, the 404 page for anything missing, and nothing outside dist.
 *
 *   node .tools/scripts/serve.mjs [port]
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.env.SERVE_DIR ?? 'dist');
const port = Number(process.argv[2] ?? process.env.PORT ?? 4321);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function locate(pathname) {
  const target = normalize(join(root, decodeURIComponent(pathname)));
  if (!target.startsWith(root)) return null;
  if (existsSync(target) && statSync(target).isDirectory()) {
    const index = join(target, 'index.html');
    return existsSync(index) ? index : null;
  }
  return existsSync(target) ? target : null;
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  if (!pathname.endsWith('/') && !extname(pathname) && locate(`${pathname}/`)) {
    response.writeHead(301, { Location: `${pathname}/` });
    response.end();
    return;
  }
  const file = locate(pathname);
  const status = file ? 200 : 404;
  const body = file ?? join(root, '404.html');
  response.writeHead(status, {
    'Content-Type': types[extname(body)] ?? 'application/octet-stream',
  });
  if (existsSync(body)) createReadStream(body).pipe(response);
  else response.end('Not found');
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
