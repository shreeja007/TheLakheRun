// T046: Kathmandu Blessings and Power-Ups Verification Suite
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4288';
const directory = resolve(process.env.BLESSINGS_EVIDENCE_DIR || 'reports/evidence/T046');
mkdirSync(directory, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
});

const errors = [];
const checks = [];
const record = (name, details = 'passed') => {
  checks.push({ name, details });
  console.log(`PASS ${name}`);
};
const shot = (page, name) => page.screenshot({ path: resolve(directory, `${name}.png`), scale: 'css' });

async function createPage(mobile = true) {
  const context = await browser.newContext({
    ...(mobile ? devices['Pixel 5'] : {}),
    viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 760 },
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    localStorage.setItem('lakhey-run.controls.v1', 'seen');
    window.__vibrations = [];
    if ('vibrate' in navigator) {
      navigator.vibrate = (pattern) => {
        window.__vibrations.push(pattern);
        return true;
      };
    }
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  return { context, page };
}

try {
  const { context, page } = await createPage(true);

  // Stop auto-update for deterministic frame stepping
  await page.evaluate(() => window.__pcApp.off('update'));
  await page.click('#btn-play');

  // Step through intro camera pan (120 frames)
  await page.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    g.getObstacleManager().reset();
    g.getObstacleManager().nextSpawnZ = -1e6;
  });

  // -------------------------------------------------------------
  // Test 1: Sel Roti (Prasad Shield) Blessing Pickup
  // -------------------------------------------------------------
  const pickupTest = await page.evaluate(() => {
    const g = window.__game;
    const bm = g.getBlessingManager();
    const p = g.getPlayer();

    // Spawn Sel Roti 4.0m ahead in center lane 0
    const blessing = bm.spawnBlessing('SEL_ROTI_SHIELD', 0, p.getZ() - 4.0, 0.75);
    const initialShieldState = g.isPrasadShieldActive();

    // Step frames until player crosses blessing
    for (let i = 0; i < 40; i++) {
      g.update(1 / 60);
      if (g.isPrasadShieldActive()) break;
    }

    const callout = g.getActiveSkillCallout();
    return {
      spawned: Boolean(blessing),
      initialShieldState,
      activeShield: g.isPrasadShieldActive(),
      timeLeft: g.cachedPayload.shieldTimeLeft,
      playerProtected: p.isShieldProtected(),
      calloutType: callout?.type,
      calloutTitle: callout?.title,
      shieldBadgeHidden: document.getElementById('hud-shield-badge')?.classList.contains('hidden'),
    };
  });

  assert.equal(pickupTest.spawned, true, 'Sel Roti blessing spawned successfully');
  assert.equal(pickupTest.initialShieldState, false, 'Shield was initially inactive');
  assert.equal(pickupTest.activeShield, true, 'Prasad shield is active after pickup');
  assert.equal(pickupTest.timeLeft, 8, 'Pickup starts a full 8-second timer');
  assert.equal(pickupTest.playerProtected, true, 'PlayerController reflects active shield');
  assert.equal(pickupTest.calloutType, 'BLESSING_COLLECTED', 'Callout type is BLESSING_COLLECTED');
  assert.ok(pickupTest.calloutTitle?.includes('SEL ROTI SHIELD'), 'Callout title contains SEL ROTI SHIELD');
  assert.equal(pickupTest.shieldBadgeHidden, false, 'HUD shield badge is visible');
  await shot(page, '01-prasad-shield-active');
  record('Prasad Sel Roti blessing pickup and HUD activation');

  // -------------------------------------------------------------
  // Test 2: Prasad Shield Absorbs Lethal Collision & Starts Grace Period
  // -------------------------------------------------------------
  const absorptionTest = await page.evaluate(() => {
    const g = window.__game;
    const om = g.getObstacleManager();
    const p = g.getPlayer();
    const initialGDist = g.getGuardian().getFollowDistance();

    // Spawn a solid LOW_BARRIER directly ahead in runner lane 0
    const barrier = om.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 2.5);

    // Step frames through the obstacle impact
    for (let i = 0; i < 30; i++) {
      g.update(1 / 60);
      if (!g.isPrasadShieldActive()) break; // Absorbed!
    }

    const callout = g.getActiveSkillCallout();
    return {
      barrierSpawned: Boolean(barrier),
      gameState: g.getState(),
      shieldSpent: !g.isPrasadShieldActive(),
      timeLeft: g.cachedPayload.shieldTimeLeft,
      playerProtected: p.isShieldProtected(),
      graceTimer: g.getShieldGraceTimer(),
      calloutType: callout?.type,
      calloutTitle: callout?.title,
      guardianDistance: g.getGuardian().getFollowDistance(),
      shieldBadgeHidden: document.getElementById('hud-shield-badge')?.classList.contains('hidden'),
    };
  });

  assert.equal(absorptionTest.gameState, 'RUNNING', 'Game state remains RUNNING after crash absorption');
  assert.equal(absorptionTest.shieldSpent, true, 'Prasad shield was consumed');
  assert.equal(absorptionTest.timeLeft, 0, 'Collision clears the shield timer');
  assert.equal(absorptionTest.playerProtected, false, 'PlayerController shield disabled');
  assert.ok(absorptionTest.graceTimer > 0.5, 'Invulnerability grace timer started');
  assert.equal(absorptionTest.calloutType, 'BLESSING_SAVED', 'Callout type is BLESSING_SAVED');
  assert.ok(absorptionTest.calloutTitle?.includes('SHIELD USED UP'), 'Callout announces the shield was used up');
  assert.equal(absorptionTest.shieldBadgeHidden, true, 'HUD shield badge hidden after shatter');
  await shot(page, '02-shield-crash-absorbed');
  record('Prasad shield absorbs lethal collision and grants grace period');

  // -------------------------------------------------------------
  // Test 3: Grace Period Immunity to Secondary Collisions
  // -------------------------------------------------------------
  const graceTest = await page.evaluate(() => {
    const g = window.__game;
    const om = g.getObstacleManager();
    const p = g.getPlayer();

    // While still in grace window (> 0.5s remaining), spawn another obstacle
    const barrier = om.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 1.2);
    for (let i = 0; i < 15; i++) {
      g.update(1 / 60);
    }

    return {
      gameState: g.getState(),
      graceTimer: g.getShieldGraceTimer(),
    };
  });

  assert.equal(graceTest.gameState, 'RUNNING', 'Secondary impact during grace window does not end run');
  record('Grace period provides collision immunity');

  // -------------------------------------------------------------
  // Test 4: Collision After Grace Window Expiration Ends Run
  // -------------------------------------------------------------
  const postGraceTest = await page.evaluate(() => {
    const g = window.__game;
    const om = g.getObstacleManager();
    const p = g.getPlayer();

    // Step until grace timer expires
    while (g.getShieldGraceTimer() > 0) {
      g.update(1 / 60);
    }

    // Now spawn another barrier with no shield and no grace
    om.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 2.0);
    for (let i = 0; i < 30; i++) {
      g.update(1 / 60);
      if (g.getState() === 'CAUGHT') break;
    }

    return {
      gameState: g.getState(),
    };
  });

  assert.equal(postGraceTest.gameState, 'CAUGHT', 'Fatal collision after grace window ends run');
  await shot(page, '03-post-grace-caught');
  record('Fatal collision after grace period expires triggers normal catch');

  // -------------------------------------------------------------
  // Test 5: Samay Baji Offering Pickup & Lakhey Feasting Distraction
  // -------------------------------------------------------------
  const offeringTest = await page.evaluate(() => {
    const g = window.__game;
    const bm = g.getBlessingManager();
    const p = g.getPlayer();

    // Reset and restart run
    g.reset();
    g.startPreparedRace ? g.retry() : g.retry();
    for (let i = 0; i < 120; i++) g.update(1 / 60); // Intro pan
    g.getObstacleManager().reset();
    g.getObstacleManager().nextSpawnZ = -1e6;

    // Force Lakhey close and step frames to let him approach
    g.getGuardian().surgeCloser(2.2);
    for (let i = 0; i < 35; i++) g.update(1 / 60);
    const closeDistance = g.getGuardian().getFollowDistance();

    // Spawn Samay Baji offering in front of runner
    bm.spawnBlessing('SAMAY_BAJI_OFFERING', 0, p.getZ() - 4.0, 0.65);

    // Step until collected
    for (let i = 0; i < 40; i++) {
      g.update(1 / 60);
      if (g.getOfferingDistractionTimer() > 0) break;
    }

    const callout = g.getActiveSkillCallout();
    const targetDistance = g.getGuardian().getTargetFollowDistance();

    // Step 40 frames for Lakhey to ease back to peaceful distance
    for (let i = 0; i < 40; i++) {
      g.update(1 / 60);
    }
    const distractedDistance = g.getGuardian().getFollowDistance();

    return {
      closeDistance,
      distractedDistance,
      targetDistance,
      distractionTimer: g.getOfferingDistractionTimer(),
      calloutType: callout?.type,
      calloutTitle: callout?.title,
    };
  });

  assert.ok(offeringTest.distractionTimer > 1.5, 'Lakhey distraction timer is active (> 1.5s)');
  assert.ok(offeringTest.targetDistance >= 5.0, `Lakhey target follow distance set to peaceful lead (${offeringTest.targetDistance.toFixed(2)}m >= 5.0m)`);
  assert.ok(
    offeringTest.distractedDistance > offeringTest.closeDistance + 1.5,
    `Lakhey follow distance pushed back (${offeringTest.closeDistance.toFixed(2)}m -> ${offeringTest.distractedDistance.toFixed(2)}m)`
  );
  assert.equal(offeringTest.calloutType, 'SAMAY_BAJI_OFFERING', 'Callout type is SAMAY_BAJI_OFFERING');
  assert.ok(offeringTest.calloutTitle?.includes('SAMAY BAJI'), 'Callout title contains SAMAY BAJI');
  await shot(page, '04-samay-baji-appeased');
  record('Samay Baji offering pacifies Lakhey and extends follow lead');

  // -------------------------------------------------------------
  // Test 6: Reset Cleans All Blessings & Buffs
  // -------------------------------------------------------------
  const resetTest = await page.evaluate(() => {
    const g = window.__game;
    g.activatePrasadShield();
    const beforeReset = {
      shield: g.isPrasadShieldActive(),
      activeCount: g.getBlessingManager().getActiveCount(),
    };
    g.reset();
    const afterReset = {
      shield: g.isPrasadShieldActive(),
      activeCount: g.getBlessingManager().getActiveCount(),
      graceTimer: g.getShieldGraceTimer(),
      distractionTimer: g.getOfferingDistractionTimer(),
    };
    return { beforeReset, afterReset };
  });

  assert.equal(resetTest.beforeReset.shield, true, 'Shield active before reset');
  assert.equal(resetTest.afterReset.shield, false, 'Shield cleared on reset');
  assert.equal(resetTest.afterReset.activeCount, 0, 'No active blessings in world after reset');
  assert.equal(resetTest.afterReset.graceTimer, 0, 'Grace timer reset to 0');
  assert.equal(resetTest.afterReset.distractionTimer, 0, 'Distraction timer reset to 0');
  record('Reset cleans all blessing states, buffs, and entity pools');

  // -------------------------------------------------------------
  // Test 7 (T058): The shield also blocks the catching edge bump
  // -------------------------------------------------------------
  const edgeShieldTest = await page.evaluate(() => {
    const g = window.__game;
    g.reset();
    g.retry();
    for (let i = 0; i < 120; i++) g.update(1 / 60); // Intro pan
    g.getObstacleManager().reset();
    g.getObstacleManager().nextSpawnZ = -1e6;
    g.activatePrasadShield();
    g.triggerAction('RIGHT', 'blessings test');
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    window.__vibrations.length = 0;
    g.triggerAction('RIGHT', 'blessings test (edge)');
    g.triggerAction('RIGHT', 'blessings test (edge again, shield)');
    const saved = {
      state: g.getState(),
      shield: g.isPrasadShieldActive(),
      grace: g.getShieldGraceTimer(),
      calloutType: g.getActiveSkillCallout()?.type,
      vibrations: [...window.__vibrations],
    };
    // Without a shield and after the grace window, the repeat bump catches as before.
    while (g.getShieldGraceTimer() > 0) g.update(1 / 60);
    g.triggerAction('RIGHT', 'blessings test (edge, no shield)');
    g.triggerAction('RIGHT', 'blessings test (edge again, no shield)');
    return { saved, finalState: g.getState() };
  });

  assert.equal(edgeShieldTest.saved.state, 'RUNNING', 'Shield blocks the catching edge bump');
  assert.equal(edgeShieldTest.saved.shield, false, 'Shield is used up by the edge bump');
  assert.ok(edgeShieldTest.saved.grace > 1.0, 'Grace window starts after the edge bump');
  assert.equal(edgeShieldTest.saved.calloutType, 'BLESSING_SAVED', 'Shield-used callout shows');
  assert.deepEqual(edgeShieldTest.saved.vibrations, [30, [30, 40, 30]], 'Bump tap then the gentle shield pulse');
  assert.equal(edgeShieldTest.finalState, 'CAUGHT', 'Without a shield the repeat edge bump still catches');
  await shot(page, '05-edge-bump-shield');
  record('Sel Roti shield blocks the catching edge bump');

  // -------------------------------------------------------------
  // Test 8 (T073 A1): Starter charm activates on first Play and once on Retry
  // -------------------------------------------------------------
  const starterCharmTest = await page.evaluate(() => {
    const g = window.__game;
    const prog = g.getProgression();
    g.reset();
    prog.awardCoins(40);
    prog.buyStarterShield();
    prog.buyStarterShield();
    const beforePlay = prog.getStarterShieldCount();
    g.triggerAction('START', 'blessings test (first play)');
    const afterPlay = {
      state: g.getState(),
      shield: g.isPrasadShieldActive(),
      remaining: prog.getStarterShieldCount(),
    };
    g.reset();
    g.triggerAction('RETRY', 'blessings test (retry)');
    const afterRetry = {
      state: g.getState(),
      shield: g.isPrasadShieldActive(),
      remaining: prog.getStarterShieldCount(),
    };
    return { beforePlay, afterPlay, afterRetry };
  });

  assert.equal(starterCharmTest.beforePlay, 2, 'Two starter charms carried before starting');
  assert.deepEqual(starterCharmTest.afterPlay, { state: 'RUNNING', shield: true, remaining: 1 }, 'Starter charm activates on Play and consumes one');
  assert.deepEqual(starterCharmTest.afterRetry, { state: 'RUNNING', shield: true, remaining: 0 }, 'Starter charm consumes only one on Retry');
  record('Bought head-start charm activates on first Play and once per Retry');

  const charmTimer = await page.evaluate(() => {
    const g = window.__game;
    g.obstacleManager.nextSpawnZ = g.blessingManager.nextSpawnZ = -1e6;
    // Skip the first biome celebration's hit-stop to measure 15 s of simulation directly.
    g.lastMilestoneIndex = 1;
    const initial = g.cachedPayload.shieldTimeLeft;
    for (let i = 0; i < 899; i++) g.update(1 / 60);
    const beforeExpiry = g.cachedPayload.shieldTimeLeft;
    g.update(1 / 60);
    return { initial, beforeExpiry, expired: g.cachedPayload.shieldTimeLeft, grace: g.getShieldGraceTimer() };
  });
  assert.equal(charmTimer.initial, 15);
  assert.ok(charmTimer.beforeExpiry > 0 && charmTimer.beforeExpiry <= 1 / 60 + 1e-9, JSON.stringify(charmTimer));
  assert.equal(charmTimer.expired, 0);
  assert.equal(charmTimer.grace, 0);
  record('Starter charm expires after 15 gameplay seconds', charmTimer);

  const timedPickup = await page.evaluate(() => {
    const g = window.__game, p = g.getPlayer(), score = g.getScoreManager();
    g.retry();
    g.obstacleManager.nextSpawnZ = g.blessingManager.nextSpawnZ = g.collectibleManager.nextSpawnZ = -1e6;
    const collect = () => {
      g.blessingManager.spawnBlessing('SEL_ROTI_SHIELD', 0, p.getZ());
      g.update(1 / 60);
    };
    collect();
    for (let i = 0; i < 90; i++) g.update(1 / 60);
    const beforeRefresh = g.cachedPayload.shieldTimeLeft;
    const coins = score.getCoins(), points = score.getBonusScore(), multiplier = score.getMultiplier();
    collect();
    const refreshed = {
      remaining: g.cachedPayload.shieldTimeLeft,
      coins: score.getCoins() - coins,
      points: (score.getBonusScore() - points) / multiplier,
      grace: g.getShieldGraceTimer(),
    };
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    const beforePause = g.cachedPayload.shieldTimeLeft;
    g.triggerAction('PAUSE', 'blessings test');
    for (let i = 0; i < 480; i++) g.update(1 / 60);
    const paused = { state: g.getState(), remaining: g.cachedPayload.shieldTimeLeft };
    g.triggerAction('PAUSE', 'blessings test');
    for (let i = 0; i < 359; i++) g.update(1 / 60);
    const beforeExpiry = g.cachedPayload.shieldTimeLeft;
    g.update(1 / 60);
    const expired = {
      remaining: g.cachedPayload.shieldTimeLeft,
      active: g.cachedPayload.isShieldActive,
      aura: p.shieldRingEntity.enabled,
      badge: !document.getElementById('hud-shield-badge').classList.contains('hidden'),
      grace: g.getShieldGraceTimer(),
    };
    return { beforeRefresh, refreshed, beforePause, paused, beforeExpiry, expired };
  });
  assert.ok(timedPickup.beforeRefresh > 0 && timedPickup.beforeRefresh < 8);
  assert.deepEqual(timedPickup.refreshed, { remaining: 8, coins: 5, points: 100, grace: 0 });
  assert.ok(Math.abs(timedPickup.beforePause - 6) < 1e-9);
  assert.deepEqual(timedPickup.paused, { state: 'PAUSED', remaining: timedPickup.beforePause });
  assert.ok(timedPickup.beforeExpiry > 0 && timedPickup.beforeExpiry <= 1 / 60 + 1e-9);
  assert.deepEqual(timedPickup.expired, { remaining: 0, active: false, aura: false, badge: false, grace: 0 });
  record('Pickup refreshes for 8 s with rewards, pauses, and expires without grace', timedPickup);

  const spawns = await page.evaluate(() => {
    const manager = window.__game.getBlessingManager();
    const seed = 108, slots = 1024;
    const layout = () => {
      manager.reset(seed);
      return Array.from({ length: slots }, (_, i) => {
        const z = -55 - i * 95;
        manager.update(0, 0, 0, z + 64);
        const item = manager.getActiveBlessings()[0];
        return { z, type: item?.type ?? null, lane: item?.lane ?? null, actualZ: item?.z ?? null };
      });
    };
    const first = layout(), repeat = layout();
    manager.reset(seed);
    // The legacy clear-road roll was followed by one lane roll on every slot.
    const rolls = Array.from({ length: slots }, (_, i) => {
      const roll = manager.random();
      const lane = Math.floor(manager.random() * 3) - 1;
      return { z: -55 - i * 95, lane, roll };
    });
    return { first, repeat, rolls };
  });
  assert.deepEqual(spawns.repeat, spawns.first, 'Same seed reproduces the entire layout');
  const offerings = spawns.first.filter(item => item.type === 'SAMAY_BAJI_OFFERING');
  assert.deepEqual(offerings.map(({ z, lane }) => ({ z, lane })),
    spawns.rolls.filter(({ roll }) => roll <= 0.45).map(({ z, lane }) => ({ z, lane })));
  assert.deepEqual(spawns.first.filter(item => item.type === 'SEL_ROTI_SHIELD').map(({ z, lane }) => ({ z, lane })),
    spawns.rolls.filter(({ roll }) => roll > 0.45 && roll < 0.75).map(({ z, lane }) => ({ z, lane })));
  assert.ok(spawns.first.every(item => item.type === null || item.z === item.actualZ), 'Spawns keep 55 m + 95 m slots');
  const slots = spawns.first.length;
  const shields = spawns.first.filter(item => item.type === 'SEL_ROTI_SHIELD').length;
  const empty = spawns.first.filter(item => item.type === null).length;
  assert.ok(Math.abs(shields / slots - 0.30) < 0.06, `Unexpected shield share: ${shields}/${slots}`);
  assert.ok(Math.abs(offerings.length / slots - 0.45) < 0.06);
  assert.ok(Math.abs(empty / slots - 0.25) < 0.06);
  record('Seeded spawn rates preserve legacy offering slots and lanes', { slots, shields, offerings: offerings.length, empty });

  const raceTimer = await page.evaluate(() => {
    const g = window.__game, p = g.getPlayer(), progression = g.getProgression();
    progression.awardCoins(20);
    progression.buyStarterShield();
    g.prepareRace(108);
    g.startPreparedRace();
    g.getObstacleManager().nextSpawnZ = g.getBlessingManager().nextSpawnZ = -1e6;
    const startedProtected = g.isPrasadShieldActive();
    g.getBlessingManager().spawnBlessing('SEL_ROTI_SHIELD', 0, p.getZ());
    g.update(1 / 120);
    const initial = g.cachedPayload.shieldTimeLeft;
    for (let i = 0; i < 959; i++) g.update(1 / 120);
    const beforeExpiry = g.cachedPayload.shieldTimeLeft;
    g.update(1 / 120);
    return { startedProtected, charms: progression.getStarterShieldCount(), initial, beforeExpiry,
      expired: g.cachedPayload.shieldTimeLeft, hearts: g.getRaceHearts(), grace: g.getShieldGraceTimer() };
  });
  assert.equal(raceTimer.startedProtected, false);
  assert.equal(raceTimer.charms, 1);
  assert.equal(raceTimer.initial, 8);
  assert.ok(raceTimer.beforeExpiry > 0 && raceTimer.beforeExpiry <= 1 / 120 + 1e-9, JSON.stringify(raceTimer));
  assert.equal(raceTimer.expired, 0);
  assert.equal(raceTimer.hearts, 3);
  assert.equal(raceTimer.grace, 0);
  record('Friend Race pickup expires on the shared clock and leaves the solo charm stocked', raceTimer);

  await context.close();
} finally {
  await browser.close();
}

writeFileSync(
  resolve(directory, 'summary.json'),
  JSON.stringify({ timestamp: new Date().toISOString(), checks, errors }, null, 2)
);

if (errors.length > 0) {
  console.error('Errors encountered:', errors);
  process.exit(1);
}

console.log(`\nALL ${checks.length} BLESSING & POWER-UP CHECKS PASSED.`);

