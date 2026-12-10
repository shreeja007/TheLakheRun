import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validRivalPose } from '../server/race-server.mjs';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4280';
const directory = resolve(process.env.RACE_EVIDENCE_DIR || 'reports/evidence/T042');
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
] });
const errors = [], checks = [], packets = [];
const record = (name, details = 'passed') => { checks.push({ name, details }); console.log(`PASS ${name}`); };
const shot = (page, name) => page.screenshot({ path: resolve(directory, `${name}.png`), scale: 'css' });
async function player(viewport = { width: 1100, height: 760 }, path = '/') {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('websocket', socket => {
    socket.on('framereceived', frame => {
      try { const msg = JSON.parse(frame.payload); if (msg.type === 'room') packets.push({ ...msg, receivedAt: Date.now() }); } catch {}
    });
  });
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  return { page, context };
}
const raceOpen = page => page.locator('#race-dialog').evaluate(el => el.open);
const running = page => page.waitForFunction(() => window.__game.getState() === 'RUNNING' && !!document.body.dataset.raceActive);
async function createAndJoin(a, b) {
  if (!await raceOpen(a)) await a.click('#btn-friend-race');
  await a.click('#race-create');
  await a.waitForFunction(() => document.body.dataset.raceActive === 'true' && /^[A-HJ-NP-Z2-9]{6}$/.test(document.getElementById('race-room-code').textContent));
  const code = await a.locator('#race-room-code').textContent();
  if (!await raceOpen(b)) await b.click('#btn-friend-race');
  await b.fill('#race-code-input', code); await b.click('#race-join');
  await a.waitForFunction(() => document.getElementById('race-friend-status').textContent === 'Joined · not ready');
  return code;
}
async function readyBoth(a, b) {
  await a.click('#race-ready');
  assert.equal(await a.evaluate(() => window.__game.getState()), 'READY');
  await b.click('#race-ready');
}

try {
  const a = await player(), b = await player({ width: 390, height: 844 });
  await a.page.click('#btn-friend-race');
  await shot(a.page, 'desktop-entry');
  await a.page.fill('#race-code-input', 'ZZZZZZ'); await a.page.click('#race-join');
  await a.page.waitForFunction(() => /not found/.test(document.getElementById('race-status').textContent));
  record('invalid room has an actionable error');

  const code = await createAndJoin(a.page, b.page);
  assert.match(await a.page.locator('#race-link').inputValue(), new RegExp(`race=${code}`));
  await a.page.click('#race-copy');
  await a.page.waitForFunction(() => /copied|copy the invite/.test(document.getElementById('race-status').textContent));
  await shot(a.page, 'desktop-lobby'); await shot(b.page, 'mobile-lobby');
  await a.page.keyboard.press('Space');
  assert.equal(await a.page.evaluate(() => window.__game.getState()), 'READY');
  record('private room, mobile join, invite copy and lobby input guard');

  // Keep the generated course clear during asynchronous evidence captures. The
  // explicit real collider below must decide this scenario, not a random first row.
  await Promise.all([a.page, b.page].map(page => page.evaluate(() => {
    const manager = window.__game.getObstacleManager();
    window.__raceTestInitialSpawn = manager.initialSpawnZ;
    manager.initialSpawnZ = -1000;
  })));
  await readyBoth(a.page, b.page);
  await a.page.waitForFunction(() => !document.getElementById('race-countdown').hidden);
  await shot(b.page, 'mobile-countdown');
  await Promise.all([running(a.page), running(b.page)]);
  await Promise.all([a.page, b.page].map(page => page.evaluate(() => {
    const blessings = window.__game.getBlessingManager();
    blessings.reset();
    blessings.nextSpawnZ = -1000;
  })));
  await a.page.waitForFunction(() => window.__game.getPlayer().getTelemetry().distance > 7);
  await shot(a.page, 'desktop-racing'); await shot(b.page, 'mobile-racing');
  assert.equal(await a.page.locator('#race-hud').isVisible(), true);
  assert.equal(await a.page.locator('#race-hearts-you').textContent(), '♥♥♥');
  const seeds = await Promise.all([a.page, b.page].map(page => page.evaluate(() => window.__game.getObstacleManager().getSeed())));
  assert.equal(seeds[0], seeds[1]);

  // Sel Roti shield must absorb a crash without costing a heart in Friend Race.
  await a.page.evaluate(() => {
    const g = window.__game, p = g.getPlayer();
    g.activatePrasadShield();
    g.getObstacleManager().activateStandardObstacle('TALL_BLOCK', p.getTelemetry().lane, p.getZ() - 0.3);
  });
  await a.page.waitForFunction(() => !window.__game.isPrasadShieldActive() && window.__game.getShieldGraceTimer() > 0);
  assert.equal(await a.page.evaluate(() => window.__game.getRaceHearts()), 3);

  // Hits 1 and 2 stumble + slow down briefly instead of ending the race; hit 3 eliminates a.
  for (const expectedHearts of [2, 1]) {
    await a.page.waitForFunction(() => window.__game.getShieldGraceTimer() <= 0);
    await a.page.evaluate(() => {
      const g = window.__game, p = g.getPlayer();
      g.getObstacleManager().activateStandardObstacle('TALL_BLOCK', p.getTelemetry().lane, p.getZ() - 0.3);
    });
    await a.page.waitForFunction(h =>
      window.__game.getRaceHearts() === h &&
      document.getElementById('race-hearts-you').textContent === ('♥'.repeat(h) + '♡'.repeat(3 - h)),
    expectedHearts);
    assert.equal(await a.page.evaluate(() => window.__game.getState()), 'RUNNING');
    assert.equal(await a.page.locator('#race-hearts-you').textContent(), '♥'.repeat(expectedHearts) + '♡'.repeat(3 - expectedHearts));
  }

  await a.page.waitForFunction(() => window.__game.getShieldGraceTimer() <= 0);
  await a.page.evaluate(() => {
    const g = window.__game, p = g.getPlayer();
    g.getObstacleManager().activateStandardObstacle('TALL_BLOCK', p.getTelemetry().lane, p.getZ() - 0.3);
  });
  // After 3rd hit and catch sequence, a enters Live Spectator Cam while b keeps running!
  await a.page.waitForFunction(() => window.__game.isSpectating() && document.body.dataset.raceSpectating === 'true');
  assert.equal(await b.page.evaluate(() => window.__game.getState()), 'RUNNING');
  assert.equal(await b.page.locator('#race-dialog').evaluate(el => el.open), false);
  const caughtDistance = await a.page.evaluate(() => ({
    contact: window.__game.pendingGameOverData.finalDistance, reported: window.__game.getRunDistance(),
  }));
  assert.equal(caughtDistance.reported, caughtDistance.contact);
  await a.page.waitForFunction(() => /Out of hearts|watching friend/.test(document.getElementById('race-live-status').textContent));
  await b.page.waitForFunction(() => /Friend out/.test(document.getElementById('race-live-status').textContent));
  await a.page.waitForTimeout(250);
  assert.equal(await a.page.evaluate(() => window.__game.getRunDistance()), caughtDistance.contact);
  await shot(a.page, 'desktop-spectating');

  // Eliminate survivor b (3 hits) so both finish and settle normally by distance.
  for (const expectedHearts of [2, 1, 0]) {
    await b.page.waitForFunction(() => window.__game.getShieldGraceTimer() <= 0);
    await b.page.evaluate(() => {
      const g = window.__game, p = g.getPlayer();
      g.getObstacleManager().activateStandardObstacle('TALL_BLOCK', p.getTelemetry().lane, p.getZ() - 0.3);
    });
    await b.page.waitForFunction(h => window.__game.getRaceHearts() === h, expectedHearts);
  }
  await a.page.waitForFunction(() => document.getElementById('race-dialog').open && /takes this one/.test(document.getElementById('race-title').textContent));
  await b.page.waitForFunction(() => document.getElementById('race-dialog').open && /took the lead/.test(document.getElementById('race-title').textContent));
  const settled = packets.findLast(p => p.phase === 'RESULT');
  assert.ok(settled.players.some(p => p.finished && Math.abs(p.distance - caughtDistance.contact) < 1e-7));
  await shot(a.page, 'desktop-result'); await shot(b.page, 'mobile-result');
  record('3-heart stumble, shield saves heart, survivor continues, live spectator cam, and locked caught distance decide winner', { code, seed: seeds[0], caughtDistance });
  await Promise.all([a.page, b.page].map(page => page.evaluate(() => {
    window.__game.getObstacleManager().initialSpawnZ = window.__raceTestInitialSpawn;
  })));

  await a.page.click('#race-ready');
  await a.page.waitForFunction(() => /Waiting for your friend to choose rematch/.test(document.getElementById('race-status').textContent));
  assert.equal(await a.page.locator('#race-countdown').isVisible(), false);
  await b.page.click('#race-ready');
  await Promise.all([running(a.page), running(b.page)]);
  const rematchSeed = await a.page.evaluate(() => window.__game.getObstacleManager().getSeed());
  assert.notEqual(rematchSeed, seeds[0]);
  assert.equal(await a.page.evaluate(() => window.__game.getRaceHearts()), 3);
  assert.equal(await a.page.evaluate(() => window.__game.isSpectating()), false);
  await a.page.keyboard.press('KeyR');
  assert.equal(await a.page.evaluate(() => window.__game.getState()), 'RUNNING');
  await b.context.close();
  await a.page.waitForFunction(() => /disconnected/.test(document.getElementById('race-status').textContent));
  assert.equal(await a.page.evaluate(() => document.body.hasAttribute('data-race-active')), false);
  record('mutual rematch resets course, blocks solo reset, disconnect cancels without winner');

  const c = await player({ width: 320, height: 568 });
  await createAndJoin(a.page, c.page);
  await readyBoth(a.page, c.page);
  await Promise.all([running(a.page), running(c.page)]);
  await a.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await c.page.waitForFunction(() => /interrupted/.test(document.getElementById('race-status').textContent));
  record('backgrounding interrupts both clients without awarding a win');
  await a.page.evaluate(() => { delete document.hidden; });

  await createAndJoin(a.page, c.page);
  await a.page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await a.page.waitForFunction(() => /previous room closed/.test(document.getElementById('race-status').textContent));
  assert.equal(await a.page.evaluate(() => document.body.hasAttribute('data-race-active')), false);
  await c.page.waitForFunction(() => /disconnected/.test(document.getElementById('race-status').textContent));
  record('page-cache restoration clears a departed room and restores usable controls (synthetic lifecycle events)');

  await a.page.click('#race-back');
  await a.page.click('#btn-play');
  assert.equal(await a.page.evaluate(() => window.__game.getState()), 'RUNNING');
  record('solo play remains usable after leaving a race');
  // Later scenarios do not use this scene until the manual engine comparison.
  // Release its software-renderer work while preserving the actual engine objects.
  await a.page.evaluate(() => { window.__pcApp.off('update'); window.__pcApp.autoRender = false; });

  // Invite link opens the join screen without silently joining or starting a run.
  await c.page.click('#race-create');
  await c.page.waitForFunction(() => document.body.dataset.raceActive === 'true');
  const inviteCode = await c.page.locator('#race-room-code').textContent();
  const invited = await player({ width: 844, height: 390 }, `/?race=${inviteCode}`);
  assert.equal(await raceOpen(invited.page), true);
  assert.equal(await invited.page.locator('#race-code-input').inputValue(), inviteCode);
  assert.equal(await invited.page.evaluate(() => document.body.hasAttribute('data-race-active')), false);
  await invited.page.click('#race-join');
  await invited.page.waitForFunction(() => document.body.dataset.raceActive === 'true');
  await shot(invited.page, 'landscape-lobby');
  record('invite link preselects room and requires deliberate join');

  // Entry/lobby layout must fit narrow phones; tall content scrolls within the dialog.
  const layouts = [];
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 667, height: 375 }, { width: 844, height: 390 }]) {
    await invited.page.setViewportSize(viewport);
    const layout = await invited.page.locator('#race-dialog').evaluate(el => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: innerWidth, height: innerHeight, overflow: el.scrollWidth > el.clientWidth + 1 };
    });
    assert.ok(layout.left >= 0 && layout.top >= 0 && layout.right <= layout.width && layout.bottom <= layout.height);
    assert.equal(layout.overflow, false); layouts.push({ viewport, layout });
  }
  record('320px portrait and short landscape dialog bounds', layouts);
  await invited.context.close(); await c.context.close();

  const offline = await player();
  await offline.page.routeWebSocket('**/race/ws', socket => socket.close());
  await offline.page.click('#btn-friend-race'); await offline.page.click('#race-create');
  await offline.page.waitForFunction(() => /Cannot reach/.test(document.getElementById('race-status').textContent));
  await shot(offline.page, 'service-unavailable');
  await offline.page.click('#race-back'); await offline.page.click('#btn-play');
  assert.equal(await offline.page.evaluate(() => window.__game.getState()), 'RUNNING');
  await offline.context.close();
  record('unavailable race service explains failure and preserves solo');

  // Course verification uses actual engine objects, but disables collisions only for
  // this endurance comparison. The multiplayer result test above uses real contacts.
  await a.page.evaluate(() => window.__pcApp.off('update'));
  const courses = await a.page.evaluate(() => {
    const g = window.__game, m = g.getObstacleManager(), c = g.getCollectibleManager();
    const originalCollision = m.checkCollisions.bind(m);
    m.checkCollisions = () => null;
    const originalRow = m.spawnHazardRow.bind(m), originalCoins = c.spawnCoinPattern.bind(c);
    let rows = [], coins = [];
    m.spawnHazardRow = function(z) {
      const before = new Set(this.getActiveObstacles()); originalRow(z);
      rows.push({ z: +z.toFixed(7), obstacles: this.getActiveObstacles().filter(o => !before.has(o)).map(o => ({
        type: o.type, lane: o.lane, z: +o.z.toFixed(7), phase: o.slidePhase, speed: o.slideSpeed, direction: o.puluDirection, rolling: o.rollSpeedZ,
      })) });
    };
    c.spawnCoinPattern = function(z, obstacles) {
      const before = new Set(this.activeCoins); originalCoins(z, obstacles);
      coins.push(this.activeCoins.filter(coin => !before.has(coin)).map(coin => ({ lane: coin.lane, z: +coin.z.toFixed(7), y: coin.baseY })));
    };
    const results = [];
    for (const seed of [42, 198761]) {
      for (const fps of [12, 24, 30, 60, 120]) {
        g.prepareRace(seed); g.startPreparedRace(); rows = []; coins = [];
        for (let i = 0; i < 40 * fps; i++) g.update(1 / fps);
        results.push({ seed, fps, rows, coins, distance: g.getPlayer().getTelemetry().distance,
          dynamic: m.getActiveObstacles().map(o => ({ type: o.type, z: +o.z.toFixed(7), x: +o.slideX.toFixed(7) })) });
      }
    }
    // A skill celebration must not alter movement, row positions or coins.
    g.prepareRace(42); g.startPreparedRace(); rows = []; coins = [];
    for (let i = 0; i < 40 * 60; i++) {
      if (i % 180 === 0) { g.triggerHitstop(); g.getPlayer().jump(); }
      g.update(1 / 60);
    }
    results.push({ seed: 42, fps: 'skills', rows, coins, distance: g.getPlayer().getTelemetry().distance });

    const puluSeed = 42;
    const originalCharge = m.activatePuluCharge;
    const originalUpdateCharge = m.updatePuluCharge;
    const originalSmash = m.smashObstacleByPulu;
    const chargeRecords = new Map();
    let charges = [], rollingProbes = 0;
    m.activatePuluCharge = function(z, lane) {
      // Put a live pot in the barricade's space check while preserving the seeded draws.
      const prngState = this.currentPrngState;
      const before = this.getActiveObstacles().length;
      this.activateStandardObstacle('ROLLING_MATKA', -1, z + 8.5);
      this.currentPrngState = prngState;
      rollingProbes += this.getActiveObstacles().length - before;

      originalCharge.call(this, z, lane);
      const charge = this.getActiveObstacles().at(-1);
      const entry = { rowZ: z, lane: null, barricade: null, smashed: [] };
      chargeRecords.set(charge, entry);
      charges.push(entry);
    };
    m.updatePuluCharge = function(charge, ...args) {
      const entry = chargeRecords.get(charge);
      if (entry.barricade === null) {
        const barricadeZ = entry.rowZ + 8.5;
        entry.barricade = [-1, 0, 1].every(lane => this.getActiveObstacles().some(o =>
          o.z === barricadeZ && o.lane === lane && o.type === (lane === 0 ? 'OVERHEAD_BEAM' : 'LOW_BARRIER')));
      }
      originalUpdateCharge.call(this, charge, ...args);
      if (charge.puluChargeState !== 'SEARCH') entry.lane = charge.lane;
    };
    m.smashObstacleByPulu = function(charge, target, playerZ) {
      chargeRecords.get(charge).smashed.push({ type: target.type, lane: target.lane, z: target.z });
      originalSmash.call(this, charge, target, playerZ);
    };

    const chargeCases = [];
    const runner = g.getPlayer();
    for (const [fps, variant] of [[30, 'center'], [120, 'center'], [30, 'lane changes'], [30, 'stumble']]) {
      g.prepareRace(puluSeed); g.startPreparedRace(); rows = []; coins = [];
      charges = []; rollingProbes = 0; chargeRecords.clear();
      let stumbled = false;
      for (let i = 0; i < 48 * fps; i++) {
        if (variant === 'lane changes' && i > 0 && i % (2 * fps) === 0) {
          runner.snapToLane([0, -1, 0, 1][(i / (2 * fps)) % 4]);
        }
        if (variant === 'stumble' && !stumbled && m.getActiveObstacles().some(o =>
          o.puluMode === 'CHARGE' && o.puluChargeState === 'WINDUP')) {
          g.consumeRaceHeart('EDGE_BUMP');
          stumbled = true;
        }
        g.update(1 / fps);
      }
      chargeCases.push({ fps, variant, charges, rollingProbes, stumbled, distance: runner.getTelemetry().distance });
    }
    m.activatePuluCharge = originalCharge;
    m.updatePuluCharge = originalUpdateCharge;
    m.smashObstacleByPulu = originalSmash;

    // Exercise the moving catch animation on the 3rd heart without any network timing assumptions.
    rows = []; coins = []; // Keep this separate scenario out of the saved course sample.
    g.prepareRace(42); g.startPreparedRace();
    for (let i = 0; i < 240; i++) g.update(1 / 120);
    m.reset(); m.nextSpawnZ = -1e6; m.checkCollisions = originalCollision;
    g.getPlayer().setDistance(2000); // A late-run catch must also produce a valid visual packet.
    for (let hit = 0; hit < 3; hit++) {
      m.activateStandardObstacle('TALL_BLOCK', 0, g.getPlayer().getZ() - 0.3);
      g.update(1 / 120);
      if (hit < 2) for (let i = 0; i < 210; i++) g.update(1 / 120);
    }
    const contact = g.getRunDistance();
    for (let i = 0; i < 120; i++) g.update(1 / 120);
    const caughtAnimation = { contact, frozen: g.getRunDistance(), animated: g.getPlayer().getTelemetry().distance,
      hudDistance: g.cachedPayload.currentScore, state: g.getState(), pose: g.getPlayer().getRacePose() };
    g.leaveRace();
    return { courses: results, caughtAnimation, puluSeed, chargeCases };
  });
  const { courses: courseCases, caughtAnimation, puluSeed, chargeCases } = courses;
  assert.equal(caughtAnimation.state, 'CAUGHT');
  assert.equal(caughtAnimation.frozen, caughtAnimation.contact);
  assert.equal(caughtAnimation.hudDistance, caughtAnimation.contact);
  assert.ok(caughtAnimation.animated > caughtAnimation.contact + 1);
  assert.equal(validRivalPose(caughtAnimation.pose), true, 'late-run catch poses must remain valid for the relay');
  record('caught animation moves the character while race distance and HUD stay fixed', caughtAnimation);
  for (const seed of [42, 198761]) {
    const cases = courseCases.filter(c => c.seed === seed), baseline = cases[0];
    assert.ok(baseline.rows.length > 20, 'course comparison must cover substantial generated content');
    for (const candidate of cases) {
      assert.deepEqual(candidate.rows, baseline.rows, `${seed}/${candidate.fps}: hazard course`);
      assert.deepEqual(candidate.coins, baseline.coins, `${seed}/${candidate.fps}: coin course`);
      assert.ok(Math.abs(candidate.distance - baseline.distance) < 1e-6);
      if (candidate.dynamic) assert.deepEqual(candidate.dynamic, baseline.dynamic);
    }
  }
  writeFileSync(resolve(directory, 'course-verification.json'), JSON.stringify(courses, null, 2));
  record('two seeds produce identical hazards, coins and dynamic positions at 12/24/30/60/120fps; skills preserve movement', courseCases.map(c => ({ seed: c.seed, fps: c.fps, rows: c.rows.length, coinPatterns: c.coins.length, distance: c.distance })));
  const chargeBaseline = chargeCases[0];
  assert.ok(chargeBaseline.charges.length > 0, 'Pulu comparison must include a charge');
  assert.ok(chargeBaseline.charges.every(charge => [-1, 0, 1].includes(charge.lane)), 'every charge must lock a lane');
  assert.ok(chargeBaseline.rollingProbes > 0, 'a rolling pot must occupy the barricade space check');
  assert.ok(chargeBaseline.charges.some(charge => charge.barricade && charge.smashed.some(target =>
    target.z === charge.rowZ + 8.5 && target.lane === charge.lane)), 'Pulu must smash a barricade in the locked lane');
  const smashedTargets = chargeBaseline.charges.flatMap(charge => charge.smashed);
  assert.ok(smashedTargets.every(target => !['ROLLING_MATKA', 'SLIDING_GATE', 'PULU_KISI_CROSSING'].includes(target.type)));
  for (const candidate of chargeCases.slice(1)) {
    assert.deepEqual(candidate.charges, chargeBaseline.charges, `${puluSeed}/${candidate.fps}/${candidate.variant}: Pulu charges`);
  }
  const stumbleCase = chargeCases.find(candidate => candidate.variant === 'stumble');
  assert.ok(stumbleCase.stumbled && stumbleCase.distance < chargeBaseline.distance - 1, 'stumble must slow the runner');
  record('Pulu barricades and static smashes match across frame rates, lane changes and a race stumble', { seed: puluSeed, charges: chargeBaseline.charges });
  assert.deepEqual(errors, []);
  record('zero unexpected page errors');
  writeFileSync(resolve(directory, 'race-verification.json'), JSON.stringify({ browser: browser.version(), checks, errors,
    rounds: packets.filter(p => p.phase === 'RESULT').map(p => ({ round: p.round, seed: p.seed, winner: p.winner, players: p.players })) }, null, 2));
} catch (error) {
  writeFileSync(resolve(directory, 'race-failure.json'), JSON.stringify({ message: error.message, checks, errors, packets: packets.slice(-12) }, null, 2));
  for (const [i, context] of browser.contexts().entries()) for (const [j, page] of context.pages().entries()) {
    await shot(page, `failure-${i}-${j}`).catch(() => {});
  }
  throw error;
} finally { await browser.close(); }
