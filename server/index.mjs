import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { attachRaceServer } from './race-server.mjs';

// Serves only the built directory, never source, credentials or art masters.
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const { buildId } = JSON.parse(readFileSync(resolve(root, 'race-build.json'), 'utf8'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  if (req.url?.split('?')[0] === '/race/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, course: 'friend-race-v1' }));
    return;
  }
  let path, fileStat;
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.includes('\\') || pathname.includes('\0')) throw new Error();
    path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error();
    fileStat = statSync(path);
    if (!fileStat.isFile()) throw new Error();
  } catch { res.writeHead(404).end('Not found'); return; }
  res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
  res.setHeader('Cache-Control', path.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache');
  res.setHeader('Content-Length', fileStat.size);
  if (req.method === 'HEAD') return res.end();
  createReadStream(path).on('error', () => res.destroy()).pipe(res);
});
server.requestTimeout = 10_000;
server.headersTimeout = 10_000;
server.maxConnections = 256;
server.on('upgrade', (req, socket) => {
  if (req.url?.split('?')[0] !== '/race/ws') socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
});
const race = attachRaceServer(server, { buildId });
const { values } = parseArgs({ options: { host: { type: 'string', default: process.env.RACE_HOST || '127.0.0.1' },
  port: { type: 'string', default: process.env.RACE_PORT || '4280' } } });
const port = Number(values.port);
const host = values.host;
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Use a port between 1 and 65535');
server.listen(port, host, () => console.log(`Lakhey friend race: http://${host}:${port}`));
server.on('error', error => { console.error(error.message); process.exitCode = 1; race.close(); });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { race.close(); server.close(); });
