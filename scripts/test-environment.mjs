// T064: Environment verification test suite
// Headless Chrome with SwiftShader
// Verifies:
// Case A: No source file under src/ contains the string '/models/'
// Case B: At 390x844, render in each biome (Durbar ~20m, Ghat ~210m, Pine ~350m); drawCalls <= 170 in every biome (regression guard: pre-T064 baseline 129–153, varies with random content; the rejected per-biome groups gave 181–199)
// Case C: SkyDome entity exists, is enabled, and its material ignores fog
// Case D: Every regenerated texture in public/models/textures/ is > 4 KB and <= 45 KB
// Case E: No page errors; saves JPEG (quality 70) screenshots for all 3 biomes at 390x844 and 1280x800
// Case G: Runway rath models received during a run keep their fallback until a safe state (T075 item 6)

import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4197';
const evidenceDir = resolve(process.env.ENV_EVIDENCE_DIR || 'reports/evidence/T064/after');
mkdirSync(evidenceDir, { recursive: true });

const errors = [];
const record = (name) => { console.log(`PASS ${name}`); };

// -------------------------------------------------------------
// Case A: Code hygiene - No leading '/models/' in src/
// -------------------------------------------------------------
function scanLeadingModels(dir) {
  const violations = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      violations.push(...scanLeadingModels(fullPath));
    } else if (entry.isFile() && /\.(ts|js|mjs|tsx|jsx)$/.test(entry.name)) {
      const content = readFileSync(fullPath, 'utf8');
      if (content.includes("'/models/")) {
        violations.push(fullPath);
      }
    }
  }
  return violations;
}

const modelViolations = scanLeadingModels(resolve('src'));
assert.equal(
  modelViolations.length,
  0,
  `Case A FAILED: Found leading '/models/' in src files: ${JSON.stringify(modelViolations)}`
);
record('Case A: no source file contains \'/models/\'');

// -------------------------------------------------------------
// Case D: Regenerated textures size validation (> 4 KB, <= 45 KB)
// -------------------------------------------------------------
const regeneratedTextures = [
  'tex_brick_dachi.webp',
  'tex_brick_aged.webp',
  'tex_road_sandstone.webp',
  'tex_road_flagstone.webp',
  'tex_stone_mossy.webp',
];

for (const texName of regeneratedTextures) {
  const texPath = resolve('public/models/textures', texName);
  assert.ok(existsSync(texPath), `Texture ${texName} must exist at ${texPath}`);
  const size = statSync(texPath).size;
  console.log(`  Texture ${texName}: ${size} bytes`);
  assert.ok(size > 4096, `Texture ${texName} size (${size} B) must be > 4 KB`);
  assert.ok(size <= 45 * 1024, `Texture ${texName} size (${size} B) must be <= 45 KB`);
}
record('Case D: regenerated textures within size bounds [4KB, 45KB]');

// -------------------------------------------------------------
// Playwright Browser Harness
// -------------------------------------------------------------
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function setupPage(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  await page.goto(origin);
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  // Steady-state measurement: wait until textures/models have loaded and the road batches are rebuilt.
  // While assets are still loading the desktop home screen can draw ~680 calls for a second or two
  // (supervisor finding, pre-existing); that start-up blip is logged here, not asserted.
  const loading = await page.evaluate(() => { window.__pcApp.render(); return window.__pcApp.stats.drawCalls.total; });
  await page.waitForFunction(() => { const a = window.__pcApp; a.render(); return a.stats.drawCalls.total < 150; }, null, { timeout: 20000, polling: 250 });
  console.log(`  home draw calls while loading: ${loading}`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    window.__pcApp.off('update');
  });
}

async function startFreshRun(page) {
  await page.evaluate(() => {
    const g = window.__game;
    if (g.getState() !== 'READY') g.reset();
    g.triggerAction('START', 'test');
    g.getObstacleManager().checkCollisions = () => null;
    g.getObstacleManager().reset();
    g.getObstacleManager().nextSpawnZ = -1e6;
  });
}

async function advanceToDistance(page, targetDist) {
  return await page.evaluate(({ targetDist }) => {
    const g = window.__game;
    let steps = 0;
    while (g.getPlayer().getTelemetry().distance < targetDist) {
      g.update(1 / 60);
      steps++;
      if (steps % 60 === 0) {
        g.getGuardian().pushBack(2, 1);
      }
      if (steps > 4000) break;
    }
    window.__pcApp.render();
    const dc = window.__pcApp.stats.drawCalls ? window.__pcApp.stats.drawCalls.total : 0;
    const dist = g.getPlayer().getTelemetry().distance;
    const biome = g.getCurrentBiome();
    return { dc, dist, biomeName: biome.name, biomeType: biome.type };
  }, { targetDist });
}

async function captureShot(page, name) {
  await page.evaluate(() => window.__pcApp.render());
  await page.screenshot({ path: resolve(evidenceDir, `${name}.jpg`), type: 'jpeg', quality: 70 });
}

async function checkLateRathModels() {
  const context = await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  const responses = {};
  for (const variant of ['GANESH', 'BHAIRAB', 'KUMARI']) {
    const url = `**/models/${variant.toLowerCase()}_rath.glb`;
    await context.route(url, (route) => { responses[variant] = route; });
  }

  const releaseModel = async (variant) => {
    assert.ok(responses[variant], `${variant} GLB request must be held`);
    await responses[variant].continue();
    await page.waitForFunction((variant) => window.__pcApp.assets.list().some((asset) =>
      asset.file?.url.endsWith(`${variant.toLowerCase()}_rath.glb`) && asset.resource), variant);
  };

  const readRath = (variant) => page.evaluate((variant) => {
    const app = window.__pcApp;
    const group = app.batcher.getGroupByName(`RunwayRathBatch_${variant}`);
    return {
      groupCreated: Boolean(group),
      batches: group ? app.batcher.getBatches(group.id).length : 0,
      modelAttached: Boolean(app.root.findByName(`Runway_${variant}_GLB`)),
      fallbackEnabled: app.root.findByName(`RunwayRathFallback_${variant}`).enabled,
    };
  }, variant);

  const checkDrawCalls = async (scene) => {
    const calls = await page.evaluate(() => new Promise((resolve) => {
      const app = window.__pcApp;
      // PlayCanvas publishes the prior render's draw calls at the beginning of each frame.
      app.once('frameupdate', () => app.once('frameupdate', () => resolve(app.stats.drawCalls.total)));
    }));
    console.log(`  [Late rath, 390x844] ${scene}: ${calls} draw calls`);
    assert.ok(calls > 0 && calls <= 170, `${scene}: ${calls} draw calls must be within 1–170`);
  };

  try {
    await setupPage(page);
    await checkDrawCalls('home with GLBs held');
    await startFreshRun(page);
    await advanceToDistance(page, 20);
    const runState = await page.evaluate(() => {
      const g = window.__game;
      g.getObstacleManager().spawnRunwayRath(g.getPlayer().getZ() - 22, 'ONE_LANE_SURGE', 'GANESH', 0);
      return g.getState();
    });
    assert.equal(runState, 'RUNNING');
    const fallback = { groupCreated: false, batches: 0, modelAttached: false, fallbackEnabled: true };
    const hiddenFallback = { ...fallback, fallbackEnabled: false };
    assert.deepEqual(await readRath('GANESH'), fallback, 'The active rath starts with its painted fallback');

    await releaseModel('GANESH');
    assert.deepEqual(await readRath('GANESH'), fallback, 'Loaded Ganesh must keep its fallback and create no batch group during RUNNING');
    await releaseModel('BHAIRAB');
    assert.deepEqual(await readRath('BHAIRAB'), hiddenFallback, 'An inactive variant must also wait during RUNNING');
    await checkDrawCalls('street with active fallback after GLB load');

    const states = await page.evaluate(() => {
      const g = window.__game;
      g.catchRunner(g.getRunDistance(), 'RATH_PROCESSION', 0);
      const caught = g.getState();
      const batcher = window.__pcApp.batcher;
      const batches = ['GANESH', 'BHAIRAB'].map((variant) => {
        const group = batcher.getGroupByName(`RunwayRathBatch_${variant}`);
        return group ? batcher.getBatches(group.id).length : 0;
      });
      g.triggerAction('RESET', 'test');
      g.getObstacleManager().nextSpawnZ = -1e6; // Match the isolated street fixture before retry.
      return { caught, batches, retried: g.getState() };
    });
    assert.equal(states.caught, 'CAUGHT');
    assert.equal(states.retried, 'RUNNING');
    assert.ok(states.batches.every((count) => count > 0), 'Both models must be batched before the instant retry, even without rendering a catch frame');
    for (const variant of ['GANESH', 'BHAIRAB']) {
      const rath = await readRath(variant);
      assert.ok(rath.modelAttached && !rath.fallbackEnabled && rath.batches > 0, `${variant} must be batched after retry`);
    }
    await advanceToDistance(page, 20);
    await page.evaluate(() => {
      const g = window.__game;
      g.getObstacleManager().spawnRunwayRath(g.getPlayer().getZ() - 22, 'ONE_LANE_SURGE', 'GANESH', 0);
    });
    await checkDrawCalls('street with active GLB after instant retry');

    await page.evaluate(() => window.__game.prepareRace(42));
    assert.equal(await page.evaluate(() => window.__game.getState()), 'READY');
    await releaseModel('KUMARI');
    assert.deepEqual(await readRath('KUMARI'), hiddenFallback, 'Friend Race countdown must defer attachment while the game state is READY');
    await page.evaluate(() => window.__game.startPreparedRace());
    assert.equal(await page.evaluate(() => window.__game.getState()), 'RUNNING');
    assert.deepEqual(await readRath('KUMARI'), hiddenFallback, 'Friend Race start must keep deferring attachment');
    await page.evaluate(() => window.__game.leaveRace());
    assert.equal(await page.evaluate(() => window.__game.getState()), 'READY');
    const kumari = await readRath('KUMARI');
    assert.ok(kumari.modelAttached && !kumari.fallbackEnabled && kumari.batches > 0, 'Kumari must be batched on return home');
    await checkDrawCalls('home after late rath batches');
    record('Case G: late runway raths keep their fallback through play and batch at catch or home');
  } finally {
    await context.close();
  }
}

try {
  await checkLateRathModels();

  // Setup Mobile Context (390x844)
  const phoneContext = await browser.newContext({
    ...devices['Pixel 5'],
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  const phonePage = await phoneContext.newPage();
  await setupPage(phonePage);

  // -------------------------------------------------------------
  // Case C: SkyDome Entity & Fog Exemption
  // -------------------------------------------------------------
  const skyInfo = await phonePage.evaluate(() => {
    const sky = window.__pcApp.root.findByName('SkyDome');
    if (!sky) return { exists: false };
    const enabled = sky.enabled;
    const mat = sky.render ? sky.render.material : null;
    const ignoresFog = Boolean(mat && mat.useFog === false);
    const depthWrite = Boolean(mat && mat.depthWrite === false);
    return { exists: true, enabled, ignoresFog, depthWrite, name: sky.name };
  });

  assert.ok(skyInfo.exists, 'SkyDome entity must exist in the scene hierarchy');
  assert.ok(skyInfo.enabled, 'SkyDome entity must be enabled');
  assert.ok(skyInfo.ignoresFog, 'SkyDome material must ignore fog (useFog === false)');
  assert.ok(skyInfo.depthWrite, 'SkyDome material must disable depth writing (depthWrite === false)');
  record('Case C: sky dome exists, enabled, and ignores fog');

  // -------------------------------------------------------------
  // Case B & E: Biome Draw Calls (<= 170 regression guard; random content varies ±25) & Screenshots at 390x844
  // -------------------------------------------------------------
  await startFreshRun(phonePage);

  // 1. Durbar Royal Alley (~20 m)
  const durbarPhone = await advanceToDistance(phonePage, 20);
  console.log(`  [Phone 390x844] Durbar at ${durbarPhone.dist.toFixed(1)}m: ${durbarPhone.dc} draw calls`);
  await captureShot(phonePage, 'env-phone-durbar');
  assert.ok(durbarPhone.dc <= 170, `Durbar draw calls (${durbarPhone.dc}) exceeded 170`);

  // 2. Sacred River Causeway (~210 m)
  const ghatPhone = await advanceToDistance(phonePage, 210);
  console.log(`  [Phone 390x844] Ghat at ${ghatPhone.dist.toFixed(1)}m: ${ghatPhone.dc} draw calls`);
  await captureShot(phonePage, 'env-phone-ghat');
  assert.ok(ghatPhone.dc <= 170, `Ghat draw calls (${ghatPhone.dc}) exceeded 170`);

  // 3. Himalayan Temple Hill (~350 m)
  const pinePhone = await advanceToDistance(phonePage, 350);
  console.log(`  [Phone 390x844] Pine Hill at ${pinePhone.dist.toFixed(1)}m: ${pinePhone.dc} draw calls`);
  await captureShot(phonePage, 'env-phone-pine');
  assert.ok(pinePhone.dc <= 170, `Pine Hill draw calls (${pinePhone.dc}) exceeded 170`);

  record('Case B: draw calls <= 170 in all biomes (Durbar, Ghat, Pine)');

  // -------------------------------------------------------------
  // Case E (cont.): Desktop Screenshots (1280x800) across biomes
  // -------------------------------------------------------------
  const deskContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
  });
  const deskPage = await deskContext.newPage();
  await setupPage(deskPage);
  await startFreshRun(deskPage);

  const durbarDesk = await advanceToDistance(deskPage, 20);
  console.log(`  [Desktop 1280x800] Durbar at ${durbarDesk.dist.toFixed(1)}m: ${durbarDesk.dc} draw calls`);
  await captureShot(deskPage, 'env-desktop-durbar');

  const ghatDesk = await advanceToDistance(deskPage, 210);
  console.log(`  [Desktop 1280x800] Ghat at ${ghatDesk.dist.toFixed(1)}m: ${ghatDesk.dc} draw calls`);
  await captureShot(deskPage, 'env-desktop-ghat');

  const pineDesk = await advanceToDistance(deskPage, 350);
  console.log(`  [Desktop 1280x800] Pine Hill at ${pineDesk.dist.toFixed(1)}m: ${pineDesk.dc} draw calls`);
  await captureShot(deskPage, 'env-desktop-pine');

  assert.equal(errors.length, 0, `Page errors encountered during tests: ${JSON.stringify(errors)}`);
  record('Case E: no page errors and evidence screenshots captured');

  // Case F (T063 follow-up): start-up shader warm-up frames (frustum culling off, pools enabled,
  // ~680 draw calls) must run once loading settles, not once per arriving asset (was ~10 such
  // frames on a fast connection, ~20 on slow 4G). Normal network: 2..6 heavy frames in 5 s.
  await phoneContext.close(); await deskContext.close(); // they keep rendering and starve this page
  const warmContext = await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const warmPage = await warmContext.newPage();
  await warmPage.addInitScript(() => {
    localStorage.setItem('lakhey-run.controls.v1', 'seen');
    window.__frames = [];
    const hook = () => {
      if (window.__pcApp && !window.__hooked) {
        window.__hooked = true;
        window.__pcApp.on('frameend', () => window.__frames.push(window.__pcApp.stats.drawCalls.total));
      } else if (!window.__hooked) requestAnimationFrame(hook);
    };
    requestAnimationFrame(hook);
  });
  await warmPage.goto(origin, { waitUntil: 'commit' });
  await warmPage.waitForFunction(() => Boolean(window.__pcApp), null, { timeout: 60000 });
  await warmPage.waitForTimeout(5000);
  const frames = await warmPage.evaluate(() => window.__frames);
  const heavy = frames.filter(dc => dc > 200).length;
  console.log(`  start-up: ${frames.length} frames, ${heavy} warm-up frames (> 200 draw calls), last ${frames.at(-1)} draw calls`);
  assert.ok(heavy >= 2, `warm-up no longer runs (${heavy} heavy frames)`);
  assert.ok(heavy <= 6, `warm-up repeats per asset load again (${heavy} heavy frames)`);
  assert.ok(frames.at(-1) < 150, `home screen still heavy after loading (${frames.at(-1)} draw calls)`);
  await warmContext.close();
  record('Case F: start-up warm-up runs once loading settles (2–6 heavy frames)');

  record('test:environment');
} finally {
  await browser.close();
}
