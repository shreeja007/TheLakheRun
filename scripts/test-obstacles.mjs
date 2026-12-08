// T041: real-engine obstacle contacts, timing and isolated review captures.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const directory = resolve(process.env.OBSTACLE_EVIDENCE_DIR || 'reports/evidence/T041');
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const results = {};
const context = await browser.newContext({ viewport: { width: 1100, height: 760 }, serviceWorkers: 'block' });
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));

try {
  await page.goto(process.env.UI_TEST_URL || 'http://127.0.0.1:4271');
  await page.waitForFunction(() => Boolean(window.__game));
  await page.waitForFunction(() => Boolean(window.__pcApp.root.findByName('Tuku_3D_Blockout')));
  await page.evaluate(() => window.__pcApp.off('update'));
  await page.click('#btn-play');
  await page.evaluate(() => {
    for (let i = 0; i < 120; i++) window.__game.update(1 / 60);
    window.prepareObstacleTest = () => {
      const g = window.__game, p = g.getPlayer(), m = g.getObstacleManager();
      g.retry();
      for (let i = 0; i < 120; i++) g.update(1 / 60);
      m.reset(42);
      m.nextSpawnZ = -1e6;
      g.getCollectibleManager().reset();
      g.getCollectibleManager().nextSpawnZ = -1e6;
      return { g, p, m };
    };
  });

  results.flags = await page.evaluate(() => {
    const { g, p, m } = window.prepareObstacleTest();
    const contacts = [];
    for (let i = 0; i < 3; i++) {
      m.activateStandardObstacle('PRAYER_FLAG_GALE', 0, p.getZ() - 0.3);
      const flag = m.getActiveObstacles().at(-1);
      g.update(1 / 60);
      contacts.push({ state: g.getState(), broken: flag.flagBreakTime !== undefined,
        cord: flag.entity.findByName('FlagCord').enabled, callout: g.activeSkillCallout?.type,
        target: g.getGuardian().targetFollowDistance, edgeStrike: g.edgeBumpStrike });
    }
    const flag = m.getActiveObstacles()[0];
    m.update(0.5, p.getZ(), p.getSpeed());
    const fallenY = flag.entity.findByName('Flag_0').getLocalPosition().y;
    m.reset();
    m.activateStandardObstacle('PRAYER_FLAG_GALE', 0, p.getZ() - 10);
    const recycled = m.getActiveObstacles()[0];
    return { contacts, fallenY, resetCord: recycled.entity.findByName('FlagCord').enabled,
      resetY: recycled.entity.findByName('Flag_0').getLocalPosition().y,
      resetBroken: recycled.flagBreakTime !== undefined };
  });
  for (const r of results.flags.contacts) {
    assert.equal(r.state, 'RUNNING'); assert.equal(r.broken, true); assert.equal(r.cord, false);
    assert.equal(r.callout, 'FLAG_BRUSH'); assert.equal(r.edgeStrike, false); assert.ok(r.target <= 2.2);
  }
  assert.ok(results.flags.fallenY < 0.2);
  assert.equal(results.flags.resetCord, true); assert.equal(results.flags.resetBroken, false);
  assert.equal(results.flags.resetY, 1.08);

  results.flagAndWall = await page.evaluate(() => {
    const { g, p, m } = window.prepareObstacleTest();
    m.activateStandardObstacle('PRAYER_FLAG_GALE', 0, p.getZ() - 0.3);
    m.activateStandardObstacle('TALL_BLOCK', 0, p.getZ() - 0.3);
    g.update(1 / 60);
    return { state: g.getState(), cause: g.pendingGameOverData?.obstacleType };
  });
  assert.equal(results.flagAndWall.state, 'CAUGHT');
  assert.equal(results.flagAndWall.cause, 'TALL_BLOCK');

  results.rollingPot = await page.evaluate(() => {
    const preparePotTest = () => {
      const { g, p, m } = window.prepareObstacleTest();
      const blessings = g.getBlessingManager();
      blessings.reset();
      blessings.nextSpawnZ = -1e6;
      return { g, p, m };
    };
    const { g, p, m } = preparePotTest();
    const guardian = g.getGuardian();
    const before = { collisions: g.collisionCount, distance: guardian.getFollowDistance(),
      target: guardian.getTargetFollowDistance(), inDomain: g.isLakheyDomainActive(),
      shield: g.isPrasadShieldActive(), grace: g.getShieldGraceTimer() };
    m.activateStandardObstacle('ROLLING_MATKA', 0, p.getZ() - 0.3);
    const pot = m.getActiveObstacles().at(-1);
    g.update(1 / 60);
    const contact = { state: g.getState(), collisions: g.collisionCount, removed: !pot.entity.enabled,
      target: guardian.getTargetFollowDistance(), callout: g.getActiveSkillCallout()?.type };
    for (let i = 0; i < 12; i++) g.update(1 / 60);
    const after = { state: g.getState(), collisions: g.collisionCount, removed: !pot.entity.enabled,
      distance: guardian.getFollowDistance() };

    preparePotTest();
    p.teleportZ(-360);
    g.update(1 / 60);
    const inDomain = g.isLakheyDomainActive();
    m.activateStandardObstacle('ROLLING_MATKA', 0, p.getZ() - 0.3);
    g.update(1 / 60);
    const domain = { entered: inDomain, state: g.getState(), cause: g.pendingGameOverData?.obstacleType };

    const overlaps = [];
    for (const types of [
      ['ROLLING_MATKA', 'PRAYER_FLAG_GALE'],
      ['PRAYER_FLAG_GALE', 'ROLLING_MATKA'],
      ['ROLLING_MATKA', 'PRAYER_FLAG_GALE', 'TALL_BLOCK'],
    ]) {
      preparePotTest();
      for (const type of types) m.activateStandardObstacle(type, 0, p.getZ() - 0.3);
      const [first, second] = m.getActiveObstacles();
      const [rollingPot, flag] = first.type === 'ROLLING_MATKA' ? [first, second] : [second, first];
      g.update(1 / 60);
      overlaps.push({ state: g.getState(), collisions: g.collisionCount, removed: !rollingPot.entity.enabled,
        flagBroken: flag.flagBreakTime !== undefined, callout: g.getActiveSkillCallout()?.type,
        cause: g.pendingGameOverData?.obstacleType });
    }
    return { before, contact, after, domain, overlaps };
  });
  const { before, contact, after, domain, overlaps } = results.rollingPot;
  assert.equal(before.inDomain, false); assert.equal(before.shield, false); assert.ok(before.grace <= 0);
  assert.equal(contact.state, 'RUNNING'); assert.equal(contact.removed, true);
  assert.equal(contact.collisions, before.collisions + 1); assert.equal(contact.callout, 'POT_SMASHED');
  assert.equal(contact.target, 2.2); assert.ok(contact.target < before.target);
  assert.equal(after.state, 'RUNNING'); assert.equal(after.removed, true);
  assert.equal(after.collisions, contact.collisions); assert.ok(after.distance < before.distance);
  assert.deepEqual(domain, { entered: true, state: 'CAUGHT', cause: 'ROLLING_MATKA' });
  for (const overlap of overlaps) {
    assert.equal(overlap.removed, true); assert.equal(overlap.flagBroken, true);
  }
  for (const overlap of overlaps.slice(0, 2)) {
    assert.equal(overlap.state, 'RUNNING'); assert.equal(overlap.collisions, 2);
    assert.equal(overlap.callout, 'POT_SMASHED');
  }
  assert.equal(overlaps[2].state, 'CAUGHT'); assert.equal(overlaps[2].cause, 'TALL_BLOCK');
  assert.equal(overlaps[2].collisions, 3);

  results.actions = await page.evaluate(() => {
    const out = {};
    for (const [type, action] of [['LOW_BARRIER', 'jump'], ['ROLLING_MATKA', 'jump'],
      ['OVERHEAD_BEAM', 'slide'], ['PRAYER_FLAG_GALE', 'slide']]) {
      const { g, p, m } = window.prepareObstacleTest();
      p[action](0);
      for (let i = 0; i < 15; i++) g.update(1 / 60);
      m.activateStandardObstacle(type, 0, p.getZ() - 0.3);
      g.update(1 / 60);
      out[type] = { state: g.getState(), touched: m.getActiveObstacles()[0].hasTriggeredCollision };
    }
    const { g, p, m } = window.prepareObstacleTest();
    p.jump(0);
    for (let i = 0; i < 19; i++) g.update(1 / 60);
    m.activateStandardObstacle('OVERHEAD_BEAM', 0, p.getZ() - 0.3);
    g.update(1 / 60);
    out.beamJump = { state: g.getState(), cause: g.pendingGameOverData?.obstacleType };
    return out;
  });
  for (const type of ['LOW_BARRIER', 'ROLLING_MATKA', 'OVERHEAD_BEAM', 'PRAYER_FLAG_GALE']) {
    assert.equal(results.actions[type].state, 'RUNNING', type);
    assert.equal(results.actions[type].touched, false, type);
  }
  assert.equal(results.actions.beamJump.state, 'CAUGHT');

  results.crossings = await page.evaluate(() => {
    const { m } = window.prepareObstacleTest();
    const out = [];
    for (const speed of [10.5, 15.2, 21]) for (const fps of [24, 30, 60, 120]) for (const dir of [-1, 1]) {
      m.reset(); m.nextSpawnZ = -1e6;
      m.activatePuluKisi(-60, dir);
      const obs = m.getActiveObstacles()[0];
      let z = 0;
      while (z > -60 + 1e-8) {
        const dt = Math.min(1 / fps, (60 + z) / speed);
        z -= speed * dt;
        m.update(dt, z, speed);
      }
      out.push({ speed, fps, dir, xAtArrival: +obs.slideX.toFixed(4), context: obs.guideTrackEntity.enabled });
    }
    m.reset();
    const parkedContexts = window.__pcApp.root.findByName('ObstaclesRoot').children
      .filter(e => e.name.startsWith('CrossingContext_')).every(e => !e.enabled);
    return { cases: out, parkedContexts };
  });
  for (const r of results.crossings.cases) {
    assert.ok(Math.abs(r.xAtArrival) < 0.03, JSON.stringify(r)); assert.equal(r.context, true);
  }
  assert.equal(results.crossings.parkedContexts, true);

  results.gate = await page.evaluate(() => {
    const { m } = window.prepareObstacleTest();
    m.activateSlidingGate(0, -20, 1);
    m.nextSpawnZ = -1e6;
    const obs = m.getActiveObstacles()[0];
    let still = 0, min = Infinity, max = -Infinity;
    for (let i = 0; i < 600; i++) {
      const x = obs.slideX;
      m.update(1 / 60, 0, 10.5);
      if (Math.abs(obs.slideX - x) < 1e-8) still++;
      min = Math.min(min, obs.slideX); max = Math.max(max, obs.slideX);
    }
    return { still, min, max, supports: !!obs.guideTrackEntity.findByName('FixedGateHeader'),
      aligned: Math.abs((obs.bounds.minX + obs.bounds.maxX) / 2 - obs.slideX) < 1e-8 };
  });
  assert.ok(results.gate.still > 100); assert.ok(results.gate.min >= -0.051 && results.gate.max <= 2.051);
  assert.equal(results.gate.supports, true); assert.equal(results.gate.aligned, true);

  results.placementAndMeshes = await page.evaluate(() => {
    const { m } = window.prepareObstacleTest();
    const misplaced = [];
    for (const distance of [170, 310]) for (let seed = 1; seed <= 100; seed++) {
      m.reset(seed); m.spawnHazardRow(-distance);
      if (m.getActiveObstacles().some(o => o.type === 'SLIDING_GATE' || o.type === 'PULU_KISI_CROSSING')) misplaced.push({ distance, seed });
    }
    m.reset();
    const instances = {};
    for (const type of ['LOW_BARRIER', 'TALL_BLOCK', 'OVERHEAD_BEAM']) {
      m.activateStandardObstacle(type, 0, -20);
      instances[type] = m.getActiveObstacles().at(-1).entity.findComponents('render')
        .reduce((count, render) => count + render.meshInstances.length, 0);
    }
    return { misplaced, instances };
  });
  assert.deepEqual(results.placementAndMeshes.misplaced, []);
  for (const count of Object.values(results.placementAndMeshes.instances)) assert.ok(count <= 4);

  results.longRun = await page.evaluate(() => {
    const { g, p, m } = window.prepareObstacleTest();
    m.nextSpawnZ = p.getZ() - 28;
    const realCheck = m.checkCollisions;
    m.checkCollisions = () => null; // endurance only; real collision tests above stay enabled
    const missed = [];
    const standard = m.activateStandardObstacle;
    m.activateStandardObstacle = function(type, lane, z) {
      const before = this.getActiveCount(); standard.call(this, type, lane, z);
      if (this.getActiveCount() === before) missed.push({ type, distance: -z });
    };
    let maxActive = 0, frames = 0;
    while (p.getTelemetry().distance < 2500 && frames++ < 15000) {
      g.update(1 / 60);
      maxActive = Math.max(maxActive, m.getActiveCount());
    }
    m.checkCollisions = realCheck; m.activateStandardObstacle = standard;
    return { distance: p.getTelemetry().distance, maxActive, frames, missed, state: g.getState() };
  });
  assert.ok(results.longRun.distance >= 2500); assert.equal(results.longRun.state, 'RUNNING');
  assert.deepEqual(results.longRun.missed, []);

  // Isolated captures show the actual game geometry; the small caption is evidence-only DOM.
  for (const [type, label] of [
    ['LOW_BARRIER', 'Roadwork barricade — JUMP / DODGE'],
    ['TALL_BLOCK', 'Shipping crates — DODGE'],
    ['ROLLING_MATKA', 'Rolling clay pot — jump or dodge. Contact bursts the pot and brings Lakhey closer'],
    ['OVERHEAD_BEAM', 'Solid upper panel — SLIDE / DODGE'],
    ['GHAT_STEPS', 'Existing GHAT STEPS: two-tier river timber hurdle (unchanged)'],
    ['PRAYER_FLAG_GALE', 'Loose flags — duck; contact releases cord and brings Lakhey closer'],
    ['SLIDING_GATE', 'Supported sliding gate — watch the opening'],
    ['PULU_KISI_CROSSING', 'Pulu Kisi — marked crossing, speed-aware timing'],
  ]) {
    await page.evaluate(({ type, label }) => {
      const { g, p, m } = window.prepareObstacleTest();
      g.getScoreManager().inMemoryBest = 0; // keep the existing best marker out of isolated prop captures
      g.bestMarker.update(0, p.getTelemetry().distance, false);
      if (type === 'GHAT_STEPS') { p.teleportZ(-170); g.road.update(p.getZ(), 0); p.update(0, true); }
      const z = p.getZ() - 7;
      if (type === 'SLIDING_GATE') m.activateSlidingGate(0, z, 1);
      else if (type === 'PULU_KISI_CROSSING') {
        m.activatePuluKisi(z, 1);
        const obs = m.getActiveObstacles()[0];
        obs.puluIsDashing = true; obs.puluAnimTime = 1.5; m.update(0, p.getZ(), p.getSpeed());
      } else m.activateStandardObstacle(type, 0, z);
      let caption = document.getElementById('evidence-caption');
      if (!caption) { caption = document.createElement('div'); caption.id = 'evidence-caption'; document.body.append(caption); }
      caption.textContent = label;
      caption.style.cssText = 'position:fixed;top:95px;left:20px;right:20px;background:#101820ee;color:#fff;padding:12px;font:16px sans-serif;z-index:9999;text-align:center';
      window.__pcApp.batcher.updateAll();
      window.__pcApp.render();
    }, { type, label });
    await page.screenshot({ path: resolve(directory, `${type.toLowerCase()}.png`) });
    if (type === 'PRAYER_FLAG_GALE') {
      await page.evaluate(() => {
        const g = window.__game, p = g.getPlayer(), m = g.getObstacleManager();
        p.teleportZ(m.getActiveObstacles()[0].z + 0.15);
        g.update(1 / 60);
        for (let i = 0; i < 18; i++) g.update(1 / 60);
        document.getElementById('evidence-caption').textContent = 'After contact: RUNNING, cord released, Lakhey closing';
        window.__pcApp.render();
      });
      await page.screenshot({ path: resolve(directory, 'flags-after-contact.png') });
    }
  }
  await page.evaluate(() => document.getElementById('evidence-caption').remove());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const { p, m } = window.prepareObstacleTest();
    m.activateStandardObstacle('ROLLING_MATKA', 0, p.getZ() - 7);
    window.__pcApp.resizeCanvas(); window.__pcApp.render();
  });
  await page.screenshot({ path: resolve(directory, 'mobile-pot-hazard.png') });
  assert.deepEqual(errors, []);
  console.log('PASS: flag and pot contacts, solid collision after soft hits, jump/slide rules, 24 crossing cases, gate stops, review captures.');
} finally {
  writeFileSync(resolve(directory, 'obstacle-verification.json'), JSON.stringify({ browser: browser.version(), results, errors }, null, 2));
  await browser.close();
}
