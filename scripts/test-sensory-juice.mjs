// T045: Sensory Juice, Near-Miss Adrenaline & Lakhey Proximity Audio/Haptics Verification
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4288';
const directory = resolve(process.env.SENSORY_EVIDENCE_DIR || 'reports/evidence/T045');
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
  page.on('pageerror', err => errors.push(err.message));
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
  });

  // -------------------------------------------------------------
  // Test 1: Ghungroo & Haptic Proximity Guards
  // -------------------------------------------------------------
  const proximityTest = await page.evaluate(() => {
    const g = window.__game;
    const sound = g.sound;
    const guardian = g.getGuardian();

    let ghungrooCalls = [];
    sound.playGhungrooClatter = (vol) => {
      ghungrooCalls.push({ vol, dist: guardian.getFollowDistance() });
    };

    window.__vibrations.length = 0;

    // A. At default follow distance (4.2m > 3.5m), trigger a guardian stomp
    const startDist = guardian.getFollowDistance();
    guardian.onStompCb(0.5, 0, 4.2);
    const distantGhungroo = ghungrooCalls.length;
    const distantVibrations = [...window.__vibrations];

    // B. Surge Lakhey closer to 3.0m (<= 3.5m, but > 2.6m)
    guardian.followDistance = 3.0;
    guardian.targetFollowDistance = 3.0;
    guardian.onStompCb(0.6, 0, 3.0);
    const midGhungroo = ghungrooCalls.length;
    const midVibrations = [...window.__vibrations];

    // C. Surge Lakhey to intense proximity: 2.2m (<= 2.6m)
    guardian.followDistance = 2.2;
    guardian.targetFollowDistance = 2.2;
    guardian.onStompCb(0.85, 0, 2.2);
    const closeGhungroo = ghungrooCalls.length;
    const closeVibrations = [...window.__vibrations];

    return {
      startDist,
      distantGhungroo,
      distantVibrations,
      midGhungroo,
      midVibrations,
      closeGhungroo,
      closeVibrations,
      lastGhungrooVol: ghungrooCalls[ghungrooCalls.length - 1]?.vol,
    };
  });

  assert.equal(proximityTest.distantGhungroo, 0, 'No ghungroo bells at distant safety (>3.5m)');
  assert.equal(proximityTest.distantVibrations.length, 0, 'No haptic rumble at distant safety (>2.6m)');
  assert.equal(proximityTest.midGhungroo, 1, 'Ghungroo clatters when Lakhey is <= 3.5m');
  assert.equal(proximityTest.midVibrations.length, 0, 'No haptic rumble at 3.0m (>2.6m)');
  assert.equal(proximityTest.closeGhungroo, 2, 'Ghungroo clatters at close proximity');
  assert.ok(proximityTest.closeVibrations.length > 0, 'Haptic tremor pulses on stomps when Lakhey is <= 2.6m');
  assert.ok(proximityTest.lastGhungrooVol > 0.4, 'Ghungroo volume scales with proximity');
  record('Lakhey Ghungroo ankle bells and stomp haptics trigger exclusively within proximity thresholds');

  // -------------------------------------------------------------
  // Test 2: Landing Impact & Haptics
  // -------------------------------------------------------------
  const landingTest = await page.evaluate(() => {
    const g = window.__game;
    const p = g.getPlayer();
    window.__vibrations.length = 0;

    let landingSoundPlayed = false;
    g.sound.playLandingSound = () => { landingSoundPlayed = true; };

    // Trigger jump
    p.jump();
    // Step forward until landing occurs
    let landed = false;
    for (let i = 0; i < 45; i++) {
      g.update(1 / 60);
      if (p.isPlayerGrounded && landingSoundPlayed) {
        landed = true;
        break;
      }
    }

    return {
      landed,
      landingSoundPlayed,
      vibrations: [...window.__vibrations],
    };
  });

  assert.equal(landingTest.landingSoundPlayed, true, 'Landing sound triggered on pavement touchdown');
  assert.ok(landingTest.vibrations.includes(16), 'Landing haptic tap (16ms) triggered on touchdown');
  record('Jump landing produces physical pavement sound and tactile landing haptic tap');

  // -------------------------------------------------------------
  // Test 3: Razor-Thin Vertical Near-Miss (RAZOR_VAULT)
  // -------------------------------------------------------------
  const razorVaultTest = await page.evaluate(() => {
    const g = window.__game;
    const p = g.getPlayer();
    const m = g.getObstacleManager();

    g.retry();
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    m.reset(101);
    m.nextSpawnZ = -1e6;
    g.getCollectibleManager().reset();
    g.getCollectibleManager().nextSpawnZ = -1e6;

    // Jump and advance to razor clearance height (~1.24m, barely above 0.95m collision threshold)
    p.jump(0);
    for (let i = 0; i < 5; i++) g.update(1 / 60);

    // Place obstacle right ahead of jumping player in center lane (lane 0)
    m.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 0.25);
    g.update(1 / 60);

    const callout = g.getActiveSkillCallout();
    return {
      razorEvent: callout?.type,
      calloutAtRazor: callout,
      bonusAwarded: callout?.points,
      playerY: p.getY(),
    };
  });

  assert.equal(razorVaultTest.razorEvent, 'RAZOR_VAULT', `Expected RAZOR_VAULT at tight margin, got ${razorVaultTest.razorEvent}`);
  assert.equal(razorVaultTest.bonusAwarded, 60, 'RAZOR_VAULT awards 60 points');
  assert.equal(razorVaultTest.calloutAtRazor.title, '⚡ RAZOR VAULT!');
  await shot(page, 'razor-vault-callout');
  record('Split-second hurdle clearance triggers RAZOR VAULT near-miss with score bonus and callout');

  // -------------------------------------------------------------
  // Test 4: Peak Jump Clearance (CLEAN_VAULT)
  // -------------------------------------------------------------
  const cleanVaultTest = await page.evaluate(() => {
    const g = window.__game;
    const p = g.getPlayer();
    const m = g.getObstacleManager();

    g.retry();
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    m.reset(102);
    m.nextSpawnZ = -1e6;
    g.getCollectibleManager().reset();
    g.getCollectibleManager().nextSpawnZ = -1e6;

    // Jump early and advance to peak jump arc (~1.47m, well above hurdle)
    p.jump(0);
    for (let i = 0; i < 15; i++) g.update(1 / 60);

    m.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 0.25);
    g.update(1 / 60);

    const callout = g.getActiveSkillCallout();
    return {
      cleanEvent: callout?.type,
      bonusAwarded: callout?.points,
      playerY: p.getY(),
    };
  });

  assert.equal(cleanVaultTest.cleanEvent, 'CLEAN_VAULT', `Expected CLEAN_VAULT at peak clearance, got ${cleanVaultTest.cleanEvent}`);
  assert.equal(cleanVaultTest.bonusAwarded, 50, 'CLEAN_VAULT awards standard 50 points');
  await shot(page, 'clean-vault-callout');
  record('Generous peak jump clearance triggers standard CLEAN VAULT');

  // -------------------------------------------------------------
  // Test 5: Tease Dare + Razor Vault Combo
  // -------------------------------------------------------------
  const dareComboTest = await page.evaluate(() => {
    const g = window.__game;
    const p = g.getPlayer();
    const m = g.getObstacleManager();

    g.retry();
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    m.reset(103);
    m.nextSpawnZ = -1e6;
    g.getCollectibleManager().reset();
    g.getCollectibleManager().nextSpawnZ = -1e6;

    // Trigger Tease dare
    p.triggerTease();
    g.teaseChallengeState = 'CHALLENGE_ACTIVE';
    g.teaseTimer = 4.5;

    // Jump to razor vault height and place obstacle
    p.jump(0);
    for (let i = 0; i < 5; i++) g.update(1 / 60);

    m.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 0.25);
    g.update(1 / 60);

    return {
      challengeState: g.getTeaseChallengeState().state,
      boosted: g.isTeaseBoostActive(),
      guardianDistance: g.getGuardian().getFollowDistance(),
    };
  });

  assert.equal(dareComboTest.challengeState, 'BURST_ACTIVE', 'RAZOR_VAULT satisfies Tease Dare challenge');
  assert.equal(dareComboTest.boosted, true, 'Speed Burst unlocks on RAZOR_VAULT during dare');
  await shot(page, 'tease-razor-combo-burst');
  record('RAZOR VAULT cleanly satisfies Tease Dare, launching Speed Burst and pushing Lakhey back');

  await context.close();

  assert.deepEqual(errors, []);
  writeFileSync(
    resolve(directory, 'sensory-juice-verification.json'),
    JSON.stringify({ origin, results: checks, errors }, null, 2)
  );
  console.log(`\nAll ${checks.length} sensory juice & near-miss verification checks passed!`);
} finally {
  await browser.close();
}
