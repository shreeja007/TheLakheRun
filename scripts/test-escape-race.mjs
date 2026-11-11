// Needs a race server started with RACE_TEST_HOOKS=1 (it uses the test-only time warp).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4288';
const directory = resolve(process.env.ESCAPE_RACE_EVIDENCE_DIR || 'reports/evidence/T044/escape_race');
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

async function createPlayer(viewport = { width: 1100, height: 760 }, path = '/') {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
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
  await b.fill('#race-code-input', code);
  await b.click('#race-join');
  await a.waitForFunction(() => document.getElementById('race-friend-status').textContent === 'Joined · not ready');
  return code;
}

async function readyBoth(a, b) {
  await a.click('#race-ready');
  assert.equal(await a.evaluate(() => window.__game.getState()), 'READY');
  await b.click('#race-ready');
}

try {
  // -------------------------------------------------------------
  // Test Suite 1: Solo Tease Dare, Lakhey Surge, and Speed Burst
  // -------------------------------------------------------------
  const solo = await createPlayer({ width: 390, height: 844 });
  await solo.page.click('#btn-play');
  await solo.page.waitForFunction(() => window.__game.getState() === 'RUNNING');
  // Complete intro pan so player enters running gameplay state, then control clock for determinism
  await solo.page.evaluate(() => {
    for (let i = 0; i < 130; i++) window.__game.update(1 / 60);
    window.__pcApp.off('update');
  });

  // Verify initial Tease button state
  const initialBtnText = await solo.page.locator('#btn-tease').textContent();
  assert.match(initialBtnText, /Tease/i);

  // Trigger Tease Action
  await solo.page.click('#btn-tease');
  const dareState = await solo.page.evaluate(() => {
    const g = window.__game;
    window.__pcApp.render();
    return {
      challengeState: g.getTeaseChallengeState().state,
      guardianDistance: g.getGuardian().targetFollowDistance,
      callout: g.activeSkillCallout?.type,
      calloutText: g.activeSkillCallout?.text,
    };
  });
  assert.equal(dareState.challengeState, 'CHALLENGE_ACTIVE');
  assert.ok(dareState.guardianDistance <= 2.2, `Guardian surged close: ${dareState.guardianDistance}`);
  assert.equal(dareState.callout, 'TEASE_TAUNT');
  await shot(solo.page, 'solo-tease-dare-active');
  record('Tease dare triggers Lakhey surge and active challenge state');

  // Anti-spam verification: pressing Tease during CHALLENGE_ACTIVE does not reset or break state
  await solo.page.click('#btn-tease', { force: true });
  const antiSpamState = await solo.page.evaluate(() => window.__game.getTeaseChallengeState().state);
  assert.equal(antiSpamState, 'CHALLENGE_ACTIVE');
  record('Tease anti-spam ignored during active challenge window');

  // Clear an eligible hazard cleanly during CHALLENGE_ACTIVE -> Speed Burst
  const burstResult = await solo.page.evaluate(() => {
    const g = window.__game;
    const p = g.getPlayer();
    const m = g.getObstacleManager();
    // Vault over low barrier at peak jump height
    p.jump(0);
    for (let i = 0; i < 15; i++) g.update(1 / 60);
    m.activateStandardObstacle('LOW_BARRIER', 0, p.getZ() - 0.3);
    g.update(1 / 60);
    return {
      challengeState: g.getTeaseChallengeState().state,
      boosted: g.isTeaseBoostActive(),
      guardianDistance: g.getGuardian().targetFollowDistance,
      callout: g.activeSkillCallout?.type,
      gameState: g.getState(),
    };
  });
  assert.equal(burstResult.gameState, 'RUNNING');
  assert.equal(burstResult.challengeState, 'BURST_ACTIVE');
  assert.equal(burstResult.boosted, true);
  assert.equal(burstResult.callout, 'CLEAN_VAULT');
  assert.ok(burstResult.guardianDistance >= 3.0, `Lakhey pushed back: ${burstResult.guardianDistance}`);
  await shot(solo.page, 'solo-tease-burst-active');
  record('Clean hazard clear during dare unlocks Speed Burst and pushes Lakhey back');

  // Fast-forward through burst to cooldown (disable collisions during time skip)
  await solo.page.evaluate(() => {
    const g = window.__game;
    g.getObstacleManager().checkCollisions = () => null;
    // Step 2.7 seconds (burst is 2.6s) to enter COOLDOWN
    for (let i = 0; i < 165; i++) g.update(1 / 60);
  });
  const cooldownState = await solo.page.evaluate(() => ({
    state: window.__game.getTeaseChallengeState().state,
    boosted: window.__game.isTeaseBoostActive(),
    gameState: window.__game.getState(),
  }));
  assert.equal(cooldownState.gameState, 'RUNNING');
  assert.equal(cooldownState.state, 'COOLDOWN');
  assert.equal(cooldownState.boosted, false);

  // Anti-spam: Tease press during cooldown is locked
  await solo.page.click('#btn-tease', { force: true });
  assert.equal(await solo.page.evaluate(() => window.__game.getTeaseChallengeState().state), 'COOLDOWN');
  record('Burst transitions smoothly to cooldown; tease locked during cooldown');

  // Step 4 seconds (cooldown is 3.5s) to return to IDLE
  await solo.page.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 240; i++) g.update(1 / 60);
  });
  assert.equal(await solo.page.evaluate(() => window.__game.getTeaseChallengeState().state), 'IDLE');
  record('Cooldown expires and returns cleanly to IDLE');
  await solo.context.close();

  // -------------------------------------------------------------
  // Test Suite 2: Fixed-Distance 1,120m Escape Race & Finish Line
  // -------------------------------------------------------------
  const host = await createPlayer({ width: 1100, height: 760 });
  const guest = await createPlayer({ width: 390, height: 844 });

  const roomCode = await createAndJoin(host.page, guest.page);
  await host.page.evaluate(() => {
    // Clear initial obstacle rows for deterministic run
    window.__game.getObstacleManager().initialSpawnZ = -2000;
  });
  await guest.page.evaluate(() => {
    window.__game.getObstacleManager().initialSpawnZ = -2000;
  });

  await readyBoth(host.page, guest.page);
  await Promise.all([running(host.page), running(guest.page)]);

  // Verify HUD has 1,120m course track
  const hudHeader = await host.page.locator('#race-live-label').textContent();
  assert.match(hudHeader, /1120m/);
  const flagVisible = await host.page.locator('.race-track-flag').isVisible();
  assert.equal(flagVisible, true);
  await shot(host.page, 'race-1120m-hud');
  record('Race HUD displays 1,120m course and finish flag');

  // Advance host towards final stretch (1,000m) with test_time_warp so server accepts progress
  await host.page.evaluate(() => {
    const race = window.__friendRace;
    race.client.send({ type: 'test_time_warp', seconds: 55, distance: 1005, round: race.room.round });
    const g = window.__game;
    const p = g.getPlayer();
    p.teleportZ(-1005);
    for (let i = 0; i < 30; i++) g.update(1 / 60);
  });
  const stretchCallout = await host.page.evaluate(() => ({
    title: window.__game.activeSkillCallout?.title,
    isFinalStretch: window.__game.isFinalStretch(),
    distance: window.__game.getRunDistance(),
  }));
  assert.equal(stretchCallout.isFinalStretch, true);
  assert.equal(stretchCallout.title, '🏁 FINAL STRETCH!');
  await shot(host.page, 'race-final-stretch');
  record('Final stretch fanfare callout triggers at 1,000m');

  // Verify obstacle clear corridor around finish (between -1085m and -1135m)
  const corridorObstacles = await host.page.evaluate(() => {
    const m = window.__game.getObstacleManager();
    // Attempt spawning rows in the finish corridor
    for (let z = -1085; z >= -1135; z -= 10) {
      m.spawnHazardRow(z);
    }
    return m.getActiveObstacles().filter(o => o.z <= -1085 && o.z >= -1135).length;
  });
  assert.equal(corridorObstacles, 0);
  record('Finish line sprint corridor (1,085m - 1,135m) is kept clear of random hazards');

  // Teleport host across 1,120m finish line
  await host.page.evaluate(() => {
    const race = window.__friendRace;
    race.client.send({ type: 'test_time_warp', seconds: 60, distance: 1115, round: race.room.round });
    const g = window.__game;
    const p = g.getPlayer();
    p.teleportZ(-1125);
    for (let i = 0; i < 15; i++) g.update(1 / 60);
  });

  // Verify Host crossed finish line
  const finishState = await host.page.evaluate(() => ({
    crossed: window.__game.hasCrossedFinishLine(),
    finished: window.__game.isRaceFinished(),
    recordedDistance: window.__game.getRunDistance(),
  }));
  assert.equal(finishState.crossed, true);
  assert.equal(finishState.finished, true);
  assert.equal(finishState.recordedDistance, 1120);

  // Wait for results dialog to settle
  await host.page.waitForFunction(() => document.getElementById('race-dialog').open && /lead|win|finish/i.test(document.getElementById('race-title').textContent));
  await guest.page.waitForFunction(() => document.getElementById('race-dialog').open);

  await shot(host.page, 'race-finish-winner');
  await shot(guest.page, 'race-finish-runner-up');
  record('First across 1,120m finish line triggers victory sequence and opens result dialog');

  // -------------------------------------------------------------
  // Test Suite 3: Rematch & Complete Reset Verification
  // -------------------------------------------------------------
  await host.page.click('#race-ready');
  await guest.page.click('#race-ready');
  await Promise.all([running(host.page), running(guest.page)]);

  // Verify clean reset: distance is reset, finish flags reset, tease state IDLE
  const rematchHostState = await host.page.evaluate(() => ({
    distance: window.__game.getRunDistance(),
    hasCrossed: window.__game.hasCrossedFinishLine(),
    isFinished: window.__game.isRaceFinished(),
    teaseState: window.__game.getTeaseChallengeState().state,
  }));
  assert.ok(rematchHostState.distance < 20, `Rematch distance reset: ${rematchHostState.distance}`);
  assert.equal(rematchHostState.hasCrossed, false);
  assert.equal(rematchHostState.isFinished, false);
  assert.equal(rematchHostState.teaseState, 'IDLE');
  await shot(host.page, 'race-rematch-running');
  record('Rematch cleanses finish state, distance, and tease dare state without leaks');

  await host.context.close();
  await guest.context.close();

  assert.deepEqual(errors, []);
  writeFileSync(
    resolve(directory, 'escape-race-verification.json'),
    JSON.stringify({ origin, results: checks, errors }, null, 2)
  );
  console.log(`\nAll ${checks.length} escape race verification checks passed!`);
} finally {
  await browser.close();
}
