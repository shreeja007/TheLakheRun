import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { attachRaceServer, COURSE } from '../server/race-server.mjs';

/** Same-origin sockets in dev/preview; no second port or client-side server address. */
export function friendRacePlugin() {
  let buildId;
  const attach = server => {
    // Only a running race server answers this; static hosting returns 404 and the race button stays hidden.
    server.middlewares.use('/race/health', (_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ ok: true, course: COURSE }));
    });
    if (!server.httpServer) return;
    const race = attachRaceServer(server.httpServer, { buildId });
    server.httpServer.once('close', () => race.close());
  };
  return {
    name: 'lakhey-friend-race',
    config() {
      const hash = createHash('sha256').update(COURSE);
      const walk = directory => {
        for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
          const path = resolve(directory, entry.name);
          if (entry.isDirectory()) walk(path);
          else { hash.update(entry.name); hash.update(readFileSync(path)); }
        }
      };
      walk(resolve('src'));
      hash.update(readFileSync(resolve('package-lock.json')));
      buildId = hash.digest('hex').slice(0, 16);
      return { define: { __RACE_BUILD__: JSON.stringify(buildId) } };
    },
    configureServer: attach,
    configurePreviewServer(server) {
      // Preview may be serving a build made before the current source changed.
      try { buildId = JSON.parse(readFileSync(resolve('dist/race-build.json'), 'utf8')).buildId; }
      catch { throw new Error('Run npm run build before starting the race preview.'); }
      attach(server);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'race-build.json', source: JSON.stringify({ buildId, course: COURSE }) });
    },
  };
}
