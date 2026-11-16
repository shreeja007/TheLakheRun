import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const gzipCache = new Map();
const etagCache = new Map();
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const distDir = resolve('dist');
if (!existsSync(distDir)) {
  console.error('Error: dist/ directory not found. Run npm run build first.');
  process.exit(1);
}

const evidenceDir = resolve('reports/evidence/T054');
mkdirSync(evidenceDir, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.ico': 'image/x-icon',
};

function getCacheControl(pathname) {
  if (pathname.includes('/assets/') || pathname.includes('/models/') || pathname.includes('/icons/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (pathname.endsWith('manifest.webmanifest')) {
    return 'public, max-age=3600, must-revalidate';
  }
  return 'public, max-age=0, must-revalidate';
}

let transfers = [];
let notFoundUrls = [];

const server = createServer((req, res) => {
  const urlObj = new URL(req.url, 'http://127.0.0.1');
  const pathname = urlObj.pathname;

  // Handle trailing slash redirect for subpath
  if (pathname === '/lakhey/test') {
    res.writeHead(301, { Location: '/lakhey/test/' }).end();
    return;
  }

  // Handle subpath routing to dist/
  let relPath = pathname;
  if (relPath.startsWith('/lakhey/test/')) {
    relPath = relPath.slice('/lakhey/test'.length);
  }
  if (relPath === '/' || relPath === '') {
    relPath = '/index.html';
  }

  const filePath = resolve(distDir, '.' + relPath);
  if (!filePath.startsWith(distDir + sep) && filePath !== distDir) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    notFoundUrls.push(req.url);
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not Found');
    transfers.push({ url: req.url, status: 404, bodyBytes: 9, encoding: 'identity' });
    return;
  }

  const rawBytes = readFileSync(filePath);
  const ext = extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = getCacheControl(pathname);

  const acceptEncoding = req.headers['accept-encoding'] || '';
  const shouldCompress = acceptEncoding.includes('gzip') &&
    (contentType.startsWith('text/') || contentType.includes('javascript') || contentType.includes('json') || contentType.includes('svg'));

  let body = rawBytes;
  let encoding = 'identity';
  if (shouldCompress) {
    // Compress once per file (like a real host's static compression), so timing measures loading, not this test server.
    if (!gzipCache.has(filePath)) gzipCache.set(filePath, gzipSync(rawBytes));
    body = gzipCache.get(filePath);
    encoding = 'gzip';
  }

  // Real static hosts (Vercel, Netlify, portal CDNs) send ETags and answer revalidation with 304.
  if (!etagCache.has(filePath)) etagCache.set(filePath, `"${createHash('sha1').update(rawBytes).digest('hex')}"`);
  const etag = etagCache.get(filePath);
  if (req.headers['if-none-match'] === etag) {
    transfers.push({ url: req.url, status: 304, bodyBytes: 0, encoding: 'identity' });
    res.writeHead(304, { ETag: etag, 'Cache-Control': cacheControl }).end();
    return;
  }
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'Content-Length': body.length,
    ETag: etag,
  };
  if (encoding !== 'identity') {
    headers['Content-Encoding'] = encoding;
  }

  transfers.push({
    url: req.url,
    status: 200,
    bodyBytes: body.length,
    encoding,
  });

  res.writeHead(200, headers);
  res.end(body);
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const serverPort = server.address().port;
const rootOrigin = `http://127.0.0.1:${serverPort}`;
const subpathOrigin = `${rootOrigin}/lakhey/test/`;

console.log(`Delivery test server listening at ${rootOrigin} and ${subpathOrigin}`);

let browser;
for (const candidate of ['chrome', 'msedge', undefined]) {
  try {
    browser = await chromium.launch({
      channel: candidate,
      headless: true,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    console.log(`Launched browser: ${candidate || 'bundled Chromium'}`);
    break;
  } catch (err) {
    if (!candidate) throw err;
  }
}

const testResults = {
  runs: [],
  offlineTest: 'pending',
  subpathTest: 'pending',
  rootTest: 'pending',
};

try {
  // ---------------------------------------------------------------------------
  // 1. Cold first visit wire-load measurement (3 runs, worker allowed)
  // ---------------------------------------------------------------------------
  console.log('\n--- 1. Measuring cold first visit wire load (3 runs) ---');
  for (let i = 0; i < 3; i++) {
    transfers = [];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    await page.goto(rootOrigin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__game && document.querySelector('#startup-panel').hidden);
    const readyMs = await page.evaluate(() => performance.now());
    const atReadyBodyBytes = transfers.reduce((s, t) => s + t.bodyBytes, 0);

    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);

    const totalBodyBytes = transfers.reduce((s, t) => s + t.bodyBytes, 0);

    // Calculate duplicate URLs (ignoring navigation request and sw.js itself)
    const runtimeTransfers = transfers.filter(t => {
      const u = t.url.split('?')[0];
      // A 304 revalidation has no body, so it is not a second download.
      return t.status === 200 && u !== '/' && u !== '/index.html' && u !== '/sw.js';
    });
    const urlCounts = {};
    for (const t of runtimeTransfers) {
      const u = t.url.split('?')[0];
      urlCounts[u] = (urlCounts[u] || 0) + 1;
    }
    const duplicateUrls = Object.entries(urlCounts).filter(([_, count]) => count > 1);

    testResults.runs.push({
      run: i + 1,
      readyMs,
      atReadyBodyBytes,
      totalBodyBytes,
      transferCount: transfers.length,
      duplicateCount: duplicateUrls.length,
      duplicates: duplicateUrls,
      transfers: [...transfers],
    });

    console.log(`Run ${i + 1}: readyMs=${readyMs.toFixed(1)}ms, atReadyBytes=${atReadyBodyBytes.toLocaleString()}, totalBytes=${totalBodyBytes.toLocaleString()}, transfers=${transfers.length}, duplicates=${duplicateUrls.length}`);
    await ctx.close();
  }

  const readyTimes = testResults.runs.map(r => r.readyMs).sort((a, b) => a - b);
  const medianReadyMs = readyTimes[Math.floor(readyTimes.length / 2)];
  const maxBytes = Math.max(...testResults.runs.map(r => r.totalBodyBytes));
  const maxDuplicates = Math.max(...testResults.runs.map(r => r.duplicateCount));

  console.log(`Median ready: ${medianReadyMs.toFixed(1)} ms (guard ≤ 2500 ms)`);
  console.log(`Max cold visit wire bytes: ${maxBytes.toLocaleString()} (required ≤ 7,000,000)`);
  console.log(`Duplicate runtime URLs: ${maxDuplicates} (required 0)`);

  // Localhost timing is noisy (pre-T054 build measured 1,398-1,624 ms median in this harness); guard only against gross regressions.
  assert.ok(medianReadyMs <= 2500, `Median readyMs ${medianReadyMs} exceeded 2500ms`);
  assert.ok(maxBytes <= 7000000, `Cold transfer bytes ${maxBytes} exceeded 7,000,000`);
  assert.equal(maxDuplicates, 0, `Duplicate runtime URLs found on first visit: ${JSON.stringify(testResults.runs.map(r => r.duplicates))}`);

  // ---------------------------------------------------------------------------
  // 2. Offline reload play check
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Checking offline reload and play ---');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();

    await page.goto(rootOrigin);
    await page.waitForFunction(() => !!window.__game && document.querySelector('#startup-panel').hidden);
    await page.evaluate(() => navigator.serviceWorker.ready);

    // Set offline
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => !!window.__game);

    await page.click('#btn-play');
    if (await page.locator('#controls-tutorial').evaluate(el => el.open)) {
      await page.click('#tutorial-skip');
    }
    await page.waitForFunction(() => window.__game.getState() === 'RUNNING');
    await page.waitForFunction(() => window.__game.getPlayer().getTelemetry().distance > 2);

    const offlineAssets = await page.evaluate(async () => Promise.all(
      ['models/pulu_kisi.glb', 'models/kumari_rath.glb', 'models/bhairab_rath.glb', 'models/ganesh_rath.glb']
        .map(async u => ({ url: u, status: (await fetch(u)).status }))
    ));
    assert.ok(offlineAssets.every(a => a.status === 200), `Missing offline assets: ${JSON.stringify(offlineAssets)}`);

    console.log('PASS: Offline reload reached RUNNING and retrieved offline models with status 200');
    testResults.offlineTest = 'passed';
    await ctx.close();
  }

  // ---------------------------------------------------------------------------
  // 3. Subpath deployment check (/lakhey/test/)
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Checking subpath deployment (/lakhey/test/) ---');
  {
    notFoundUrls = [];
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
    const page = await ctx.newPage();

    await page.goto(subpathOrigin);
    await page.waitForFunction(() => !!window.__game && document.querySelector('#startup-panel').hidden);

    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    assert.ok(scope && scope.includes('/lakhey/test/'), `Worker scope does not include subpath: ${scope}`);

    await page.click('#btn-play');
    if (await page.locator('#controls-tutorial').evaluate(el => el.open)) {
      await page.click('#tutorial-skip');
    }
    await page.waitForFunction(() => window.__game.getState() === 'RUNNING');

    // The race health probe is expected to 404 on a static host (no race server); the race button stays hidden.
    // Review F-01: any 404 (also root-absolute URLs that escaped the subpath) fails, except the expected race probe.
    const subpath404s = notFoundUrls.filter(u => !u.includes('/race/'));
    assert.equal(subpath404s.length, 0, `404 errors under subpath: ${JSON.stringify(subpath404s)}`);

    console.log(`PASS: Subpath /lakhey/test/ reached RUNNING, no 404s, worker scope: ${scope}`);
    testResults.subpathTest = 'passed';
    await ctx.close();
  }

  // ---------------------------------------------------------------------------
  // 4. Root deployment check (/)
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Checking root deployment (/) ---');
  {
    notFoundUrls = [];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    await page.goto(rootOrigin);
    await page.waitForFunction(() => !!window.__game && document.querySelector('#startup-panel').hidden);

    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    assert.ok(scope && scope.endsWith('/'), `Worker root scope unexpected: ${scope}`);

    await page.click('#btn-play');
    if (await page.locator('#controls-tutorial').evaluate(el => el.open)) {
      await page.click('#tutorial-skip');
    }
    await page.waitForFunction(() => window.__game.getState() === 'RUNNING');

    assert.equal(notFoundUrls.filter(u => !u.includes('/race/')).length, 0, `404 errors at root: ${JSON.stringify(notFoundUrls)}`);

    console.log(`PASS: Root deployment reached RUNNING, no 404s, worker scope: ${scope}`);
    testResults.rootTest = 'passed';
    await ctx.close();
  }

  console.log('\nALL T054 DELIVERY AND PORTAL-READINESS CHECKS PASSED.');
} finally {
  writeFileSync(resolve(evidenceDir, 'delivery-results.json'), JSON.stringify(testResults, null, 2));
  await browser?.close();
  await new Promise(r => server.close(r));
}
