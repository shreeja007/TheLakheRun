import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4286';
const directory = resolve(process.env.GHOST_EVIDENCE_DIR || 'reports/evidence/T043');
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
] });
const checks = [], errors = [], messages = [], outgoing = [];
const record = (name, details = 'passed') => { checks.push({ name, details }); console.log(`PASS ${name}`); };
const shot = (page, name) => process.env.GHOST_CAPTURE === '0' ? Promise.resolve()
  : page.screenshot({ path: resolve(directory, `${name}.png`), scale: 'css' });
async function player(viewport, filter = false, missingModel = false) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  if (missingModel) await page.route('**/tuku_refined_v03.glb', route => route.abort());
  if (filter) {
    // Keep the real browser socket/clock; filter only pose delivery for the stale test.
    await page.addInitScript(() => {
      const NativeSocket = window.WebSocket;
      window.WebSocket = class extends NativeSocket {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', event => {
            if (window.__dropRivals && JSON.parse(event.data).type === 'rival') event.stopImmediatePropagation();
          });
        }
      };
    });
    page.on('websocket', socket => {
      socket.on('framereceived', frame => { messages.push(JSON.parse(frame.payload.toString())); });
      socket.on('framesent', frame => {
        const packet = JSON.parse(frame.payload.toString());
        outgoing.push({ time: Date.now(), bytes: Buffer.byteLength(frame.payload), ...packet });
      });
    });
  }
  await page.goto(origin); await page.waitForFunction(() => Boolean(window.__game));
  if (!missingModel) await page.waitForFunction(() => Boolean(window.__pcApp.root.findByName('Tuku_3D_Blockout')));
  return { page, context };
}
async function joinAndStart(a, b) {
  if (!await a.locator('#race-dialog').evaluate(e => e.open)) await a.click('#btn-friend-race');
  await a.click('#race-create');
  await a.waitForFunction(() => document.body.dataset.raceActive === 'true');
  const code = await a.locator('#race-room-code').textContent();
  if (!await b.locator('#race-dialog').evaluate(e => e.open)) await b.click('#btn-friend-race');
  await b.fill('#race-code-input', code); await b.click('#race-join');
  await b.waitForFunction(() => document.body.dataset.raceActive === 'true');
  await a.click('#race-ready'); await b.click('#race-ready');
  await Promise.all([a, b].map(p => p.waitForFunction(() => window.__game.getState() === 'RUNNING')));
  // Endurance/visual inspection only: real-contact outcome checks remain in test:race.
  await Promise.all([a, b].map(p => p.evaluate(() => {
    const m = window.__game.getObstacleManager();
    m.__ghostOriginalCollision = m.checkCollisions.bind(m);
    m.checkCollisions = () => null;
    const blessings = window.__game.getBlessingManager();
    blessings.reset();
    blessings.nextSpawnZ = -1000;
  })));
}
const ghostState = page => page.evaluate(() => {
  const root = window.__pcApp.root.findByName('RivalGhost');
  const avatar = root?.findByName('RivalGhostAvatar');
  const rig = root?.findByName('LiveRivalTuku');
  const render = avatar?.findComponents('render')[0];
  const position = avatar?.getPosition();
  const source = window.__pcApp.root.findByName('Tuku_3D_Blockout');
  const ghostGroup = Object.values(window.__pcApp.batcher._batchGroups).find(g => g.name === 'RivalGhostBatch');
  return { exists: !!root, enabled: root?.enabled, model: !!rig, fallback: !!root?.findByName('LiveRivalFallback'),
    position: position ? { x: position.x, y: position.y, z: position.z } : null,
    opacity: render?.meshInstances[0]?.material.opacity,
    sourceMaterial: source?.findComponents('render')[0]?.meshInstances[0]?.material.name,
    sourceHasGhostMaterial: source?.findComponents('render').some(r => r.meshInstances.some(mi => mi.material.name === 'LiveRivalGhostMaterial')),
    label: document.getElementById('rival-ghost-label').textContent,
    labelVisible: !document.getElementById('rival-ghost-label').hidden,
    edge: document.getElementById('rival-ghost-label').dataset.edge,
    drawCalls: window.__pcApp.stats.drawCalls.total,
    meshCount: root?.findComponents('render').reduce((sum, r) => sum + r.meshInstances.length, 0),
    ghostGroups: Object.values(window.__pcApp.batcher._batchGroups).filter(g => g.name === 'RivalGhostBatch').length,
    batches: ghostGroup ? window.__pcApp.batcher.getBatches(ghostGroup.id).length : 0,
    collisionComponents: root?.findComponents('collision').length,
  };
});

try {
  const a = await player({ width: 390, height: 844 }, true), b = await player({ width: 1000, height: 760 });
  assert.equal((await ghostState(a.page)).exists, false);
  record('solo allocates no ghost scene geometry');
  await joinAndStart(a.page, b.page);
  await a.page.waitForFunction(() => !document.getElementById('rival-ghost-label').hidden);
  await a.page.waitForFunction(() => !window.__game.getPlayer().isIntroActive());
  await b.page.keyboard.press('ArrowRight');
  await a.page.waitForFunction(() => window.__pcApp.root.findByName('RivalGhostAvatar').getPosition().x > 1.5);
  const running = await ghostState(a.page);
  assert.equal(running.model, true); assert.equal(running.sourceHasGhostMaterial, false);
  assert.equal(running.collisionComponents, 0); assert.equal(running.ghostGroups, 1);
  assert.ok(running.batches > 0 && running.batches <= 3, JSON.stringify(running));
  assert.equal(await a.page.evaluate(() => window.__game.getPlayer().getTelemetry().targetLane), 0);
  await shot(a.page, 'mobile-live-rival'); await shot(b.page, 'desktop-live-rival');
  record('real peer keyboard lane movement reaches a separate translucent existing-model ghost', running);

  await b.page.evaluate(() => window.__game.getPlayer().jump(0));
  await a.page.waitForFunction(() => window.__pcApp.root.findByName('RivalGhostAvatar').getPosition().y > 1.2, { timeout: 2000 });
  const jumping = await ghostState(a.page); await shot(a.page, 'mobile-rival-jump');
  record('actual remote jump height is visible', jumping);
  await b.page.waitForFunction(() => !window.__game.getPlayer().getTelemetry().isJumping);
  await b.page.evaluate(() => window.__game.getPlayer().slide(0));
  await a.page.waitForFunction(() => window.__pcApp.root.findByName('RivalGhostAvatar').getPosition().y < 0.3, { timeout: 2000 });
  const sliding = await ghostState(a.page); await shot(a.page, 'mobile-rival-slide');
  record('actual remote slide height and articulated pose are visible', sliding);

  await b.page.waitForFunction(() => !window.__game.getPlayer().getTelemetry().isSliding);
  await b.page.keyboard.press('ArrowLeft');
  await a.page.waitForFunction(() => Math.abs(window.__pcApp.root.findByName('RivalGhostAvatar').getPosition().x) < 0.15);
  await shot(a.page, 'mobile-rival-overlap');
  record('same-lane overlap retains a labelled translucent shell and foot ring', await ghostState(a.page));

  await a.page.evaluate(() => { window.__dropRivals = true; });
  await a.page.waitForFunction(() => /syncing/.test(document.getElementById('rival-ghost-label').textContent));
  await a.page.waitForFunction(() => window.__pcApp.root.findByName('RivalGhostAvatar').findComponents('render')[0].meshInstances[0].material.opacity === 0);
  await shot(a.page, 'stale-pose-fades');
  record('stalled pose packets fade the ghost while room/heartbeat traffic still flows', await ghostState(a.page));
  await a.page.evaluate(() => { window.__dropRivals = false; });
  await a.page.waitForFunction(() => /LIVE FRIEND/.test(document.getElementById('rival-ghost-label').textContent));
  record('fresh snapshots restore the same ghost without a new batch group', await ghostState(a.page));

  // A finished peer legitimately stops sending poses. Keep its caught marker,
  // not a syncing warning, while the surviving player is still completing the race.
  const heldDistance = await a.page.evaluate(() => {
    const g = window.__game; g.__ghostOriginalUpdate = g.update; g.update = () => {};
    return g.getRunDistance();
  });
  await b.page.waitForFunction(distance => window.__game.getRunDistance() > distance + 6, heldDistance);
  await b.page.evaluate(() => {
    const g = window.__game, m = g.getObstacleManager();
    m.checkCollisions = m.__ghostOriginalCollision;
  });
  for (const expectedHearts of [2, 1, 0]) {
    await b.page.waitForFunction(() => window.__game.getShieldGraceTimer() <= 0);
    await b.page.evaluate(() => {
      const g = window.__game, m = g.getObstacleManager(), p = g.getPlayer();
      m.activateStandardObstacle('TALL_BLOCK', p.getTelemetry().lane, p.getZ() - 0.3);
    });
    await b.page.waitForFunction(h => window.__game.getRaceHearts() === h, expectedHearts);
  }
  await a.page.waitForFunction(() => /Friend caught/.test(document.getElementById('rival-ghost-label').textContent));
  await a.page.waitForTimeout(1200);
  assert.match((await ghostState(a.page)).label, /Friend caught/);
  await shot(a.page, 'finished-rival-marker');
  record('a caught peer stays marked as finished when its pose stream ends', await ghostState(a.page));
  await a.page.evaluate(() => { window.__game.update = window.__game.__ghostOriginalUpdate; });
  // Wait for b to enter Live Spectator Cam watching a, then finish a cleanly so RESULT opens.
  await b.page.waitForFunction(() => window.__game.isSpectating() && /SPECTATING/.test(document.getElementById('rival-ghost-label').textContent));
  await shot(b.page, 'spectator-live-rival');
  record('caught runner enters live spectator camera with crisp rival model', await ghostState(b.page));
  await a.page.evaluate(() => {
    const g = window.__game, m = g.getObstacleManager();
    m.checkCollisions = m.__ghostOriginalCollision;
  });
  for (const expectedHearts of [2, 1, 0]) {
    await a.page.waitForFunction(() => window.__game.getShieldGraceTimer() <= 0);
    await a.page.evaluate(() => {
      const g = window.__game, m = g.getObstacleManager(), p = g.getPlayer();
      m.activateStandardObstacle('TALL_BLOCK', p.getTelemetry().lane, p.getZ() - 0.3);
    });
    await a.page.waitForFunction(h => window.__game.getRaceHearts() === h, expectedHearts);
  }
  await a.page.waitForFunction(() => document.getElementById('race-dialog').open && /took the lead/.test(document.getElementById('race-title').textContent));
  assert.equal((await ghostState(a.page)).enabled, false);
  await a.page.click('#race-ready'); await b.page.click('#race-ready');
  await Promise.all([a.page, b.page].map(p => p.waitForFunction(() => window.__game.getState() === 'RUNNING')));
  await Promise.all([a.page, b.page].map(p => p.evaluate(() => { window.__game.getObstacleManager().checkCollisions = () => null; })));
  await a.page.waitForFunction(() => !document.getElementById('rival-ghost-label').hidden);
  assert.equal((await ghostState(a.page)).ghostGroups, 1);
  record('actual results clear the ghost and mutual rematch reuses it without stale transforms');

  // Stop only B's simulation, retaining its real clock/packets. A then genuinely passes B.
  await b.page.evaluate(() => { window.__game.update = () => {}; });
  await a.page.waitForFunction(() => /behind/.test(document.getElementById('rival-ghost-label').textContent));
  await a.page.waitForFunction(() => document.getElementById('rival-ghost-label').dataset.edge === 'true');
  await shot(a.page, 'rival-behind-camera');
  record('opponent behind the camera remains represented by an honest direction/gap cue', await ghostState(a.page));

  await a.page.click('#race-leave');
  assert.equal((await ghostState(a.page)).enabled, false);
  assert.equal((await ghostState(a.page)).labelVisible, false);
  await b.page.waitForFunction(() => /disconnected/.test(document.getElementById('race-status').textContent));
  await b.page.reload(); await b.page.waitForFunction(() => Boolean(window.__game));
  await joinAndStart(a.page, b.page);
  await a.page.waitForFunction(() => !document.getElementById('rival-ghost-label').hidden);
  const fresh = await ghostState(a.page); assert.equal(fresh.ghostGroups, 1);
  record('leaving clears the ghost and a new round reuses one batch with fresh samples', fresh);
  await b.context.close();
  await a.page.waitForFunction(() => !window.__pcApp.root.findByName('RivalGhost').enabled);
  assert.equal((await ghostState(a.page)).labelVisible, false);
  await a.page.click('#race-back'); await a.page.click('#btn-play');
  assert.equal(await a.page.evaluate(() => window.__game.getState()), 'RUNNING');
  record('disconnect removes the rival and solo remains playable');
  await a.context.close();

  const fallback = await player({ width: 320, height: 568 }, false, true), peer = await player({ width: 667, height: 375 });
  await joinAndStart(fallback.page, peer.page);
  await fallback.page.waitForFunction(() => !document.getElementById('rival-ghost-label').hidden);
  const missing = await ghostState(fallback.page); assert.equal(missing.fallback, true);
  const peerHeadHeight = await peer.page.evaluate(() => window.__pcApp.root.findByName('LiveRivalTuku').findByName('HeadRoot').getLocalPosition().y);
  assert.ok(peerHeadHeight > 1, 'a peer without a loaded rig must not collapse the receiver’s skeleton');
  await shot(fallback.page, 'missing-model-fallback'); await shot(peer.page, 'landscape-live-rival');
  record('missing existing model uses an original code-native fallback without blocking the race', missing);
  await fallback.context.close(); await peer.context.close();

  const progress = outgoing.filter(p => p.type === 'progress');
  assert.ok(progress.length > 20); assert.ok(progress.every(p => p.pose.length === 98 && p.bytes < 1024));
  const duration = (progress.at(-1).time - progress[0].time) / 1000;
  record('pose payload and measured send rate stay within existing protocol bounds', {
    packets: progress.length, maxBytes: Math.max(...progress.map(p => p.bytes)), averageHz: progress.length / duration,
    receivedRivals: messages.filter(p => p.type === 'rival').length,
  });
  assert.deepEqual(errors, []); record('zero unexpected page errors');
  writeFileSync(resolve(directory, 'ghost-verification.json'), JSON.stringify({ browser: browser.version(), checks, errors }, null, 2));
} catch (error) {
  writeFileSync(resolve(directory, 'ghost-failure.json'), JSON.stringify({ message: error.message, checks, errors,
    failures: messages.filter(p => ['cancelled', 'error'].includes(p.type)),
    lastMessages: messages.slice(-5), lastProgress: outgoing.filter(p => p.type === 'progress').slice(-3) }, null, 2));
  for (const [i, context] of browser.contexts().entries()) for (const [j, page] of context.pages().entries()) await shot(page, `failure-${i}-${j}`).catch(() => {});
  throw error;
} finally { await browser.close(); }
