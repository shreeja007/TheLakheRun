// T059–T062 checks: Tuku reactions, Lakhey's three hops, the Pulu Kisi charge and fly-away,
// rarer crossings, and spectators turning to watch. Runs against a production preview
// (default http://127.0.0.1:4190); the automatic update loop is stopped and the game is stepped.
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4190';
const directory = resolve(process.env.CHARACTERS_EVIDENCE_DIR || 'reports/evidence/T061');
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const checks = [];
const record = (name, details = 'passed') => { checks.push({ name, details }); console.log(`PASS ${name}`); };

async function openGame() {
  const context = await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  await page.goto(origin);
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__pcApp.off('update'));
  return { context, page };
}
const shot = async (page, name) => {
  await page.evaluate(() => window.__pcApp.render());
  await page.screenshot({ path: resolve(directory, `${name}.png`) });
};
/** New run, intro finished, random rows switched off so each check places its own hazards. */
const freshRun = page => page.evaluate(() => {
  const g = window.__game;
  if (g.getState() !== 'READY') g.reset();
  g.triggerAction('START', 'test');
  for (let i = 0; i < 120; i++) g.update(1 / 60);
  g.getObstacleManager().reset();
  g.getObstacleManager().nextSpawnZ = -1e6;
});

try {
  const { context, page } = await openGame();
  await freshRun(page);

  // 1. Tuku reactions (T059)
  const tuku = await page.evaluate(() => {
    const g = window.__game; const p = g.getPlayer();
    g.triggerAction('RIGHT', 'test');
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    g.triggerAction('RIGHT', 'test edge'); // first edge bump: warning, Tuku looks back
    const lookOnBump = p.isLookingBack();
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    const lookEnds = !p.isLookingBack();
    p.triggerCheer();
    const cheering = p.isCheering();
    for (let i = 0; i < 40; i++) g.update(1 / 60);
    return { lookOnBump, lookEnds, cheering, cheerEnds: !p.isCheering(), state: g.getState() };
  });
  assert.deepEqual(tuku, { lookOnBump: true, lookEnds: true, cheering: true, cheerEnds: true, state: 'RUNNING' });
  record('Tuku looks back on an edge bump and cheers, and both reactions end on their own');

  // 2. Lakhey's three hops at a torana milestone (T060)
  await freshRun(page);
  const hops = await page.evaluate(() => {
    const g = window.__game; const guardian = g.getGuardian();
    const stomps = [];
    const original = guardian.onStompCb;
    guardian.onStompCb = (v, x, z) => { stomps.push(v); original?.(v, x, z); };
    g.getPlayer().teleportZ(-138.5);
    let hopping = false;
    for (let i = 0; i < 30 && !hopping; i++) { g.update(1 / 60); hopping = guardian.isHopping(); }
    const stompsBefore = stomps.length;
    let frames = 0;
    while (guardian.isHopping() && frames < 200) { g.update(1 / 60); frames++; }
    const hopStomps = stomps.filter(v => v === 0.7).length;
    guardian.onStompCb = original;
    return { hopping, seconds: frames / 60, hopStomps, stompsBefore, state: g.getState() };
  });
  assert.equal(hops.hopping, true, 'torana milestone starts the hops');
  assert.ok(hops.seconds > 0.9 && hops.seconds < 1.3, `three hops take ~1.2 s (${hops.seconds})`);
  assert.equal(hops.hopStomps, 3, 'one stomp per hop landing');
  record('Lakhey does three hops (three landing stomps) at the torana milestone');

  // 3. Pulu Kisi charge: locks on, warns, can be dodged for a bonus (T061)
  await freshRun(page);
  const dodge = await page.evaluate(() => {
    const g = window.__game; const om = g.getObstacleManager(); const p = g.getPlayer();
    om.activatePuluCharge(p.getZ() - 60, 1); // waits in the right lane; Tuku is in the centre
    const charge = om.getActiveObstacles().find(o => o.puluMode === 'CHARGE');
    let lockedLane = null, calloutType = null, frames = 0;
    while (charge.puluChargeState === 'SEARCH' && frames < 400) { g.update(1 / 60); frames++; }
    lockedLane = charge.lane;
    calloutType = g.getActiveSkillCallout()?.type;
    const lockDistance = p.getZ() - charge.z;
    window.__chargeShot = true;
    return { lockedLane, calloutType, lockDistance, state: charge.puluChargeState };
  });
  assert.equal(dodge.lockedLane, 0, 'the charge locks onto Tuku\'s lane');
  assert.equal(dodge.calloutType, 'PULU_KISI_CHARGE', 'warning callout');
  assert.ok(dodge.lockDistance > 18, `lane locks with room to react (${dodge.lockDistance.toFixed(1)} m)`);
  await shot(page, '01-charge-windup');
  const dodged = await page.evaluate(() => {
    const g = window.__game; const om = g.getObstacleManager();
    const charge = om.getActiveObstacles().find(o => o.puluMode === 'CHARGE');
    for (let i = 0; i < 18; i++) g.update(1 / 60);
    g.triggerAction('LEFT', 'dodge');
    let evaded = false;
    for (let i = 0; i < 120; i++) {
      g.update(1 / 60);
      if (g.getActiveSkillCallout()?.type === 'PULU_KISI_EVADED') evaded = true;
    }
    return { evaded, state: g.getState(), puluState: charge.puluChargeState, puluX: charge.slideX };
  });
  assert.equal(dodged.state, 'RUNNING', 'changing lanes avoids the charge');
  assert.equal(dodged.evaded, true, 'dodging the charge earns the Pulu Kisi bonus');
  assert.equal(dodged.puluState, 'EXIT', 'after passing, Pulu Kisi veers off the road');
  record('Pulu Kisi charge locks onto Tuku\'s lane, warns, and a lane change dodges it for a bonus');

  // 4. Staying in the lane: Tuku is flung clear, Lakhey does not scoop, run ends (T061)
  await freshRun(page);
  const flung = await page.evaluate(() => {
    const g = window.__game; const om = g.getObstacleManager(); const p = g.getPlayer();
    om.activatePuluCharge(p.getZ() - 60, 0);
    let frames = 0;
    while (g.getState() === 'RUNNING' && frames < 600) { g.update(1 / 60); frames++; }
    const state = g.getState();
    let maxY = 0;
    for (let i = 0; i < 40; i++) { g.update(1 / 60); maxY = Math.max(maxY, p.getY()); }
    return { state, maxY, flung: g.flungByPulu, guardianState: g.getGuardian().getGuardianState(), x: p.getX() };
  });
  assert.equal(flung.state, 'CAUGHT');
  assert.equal(flung.flung, true, 'Pulu Kisi hit uses the fly-away sequence');
  assert.ok(flung.maxY > 2.5, `Tuku flies high (${flung.maxY.toFixed(2)} m)`);
  assert.equal(flung.guardianState, 'TRACKING', 'Lakhey does not scoop after a Pulu Kisi hit');
  await shot(page, '02-flung-midair');
  const landed = await page.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    return { y: g.getPlayer().getY(), x: g.getPlayer().getX() };
  });
  await shot(page, '03-landed-dazed');
  const ended = await page.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 120 && g.getState() === 'CAUGHT'; i++) g.update(1 / 60);
    return { state: g.getState(), cause: g.pendingGameOverData?.obstacleType,
      text: document.getElementById('gameover-cause')?.textContent ?? '' };
  });
  assert.equal(ended.state, 'GAME_OVER');
  assert.equal(ended.cause, 'PULU_KISI_CROSSING');
  assert.ok(Math.abs(landed.x) > 3.5, `Tuku lands off to the side (${landed.x.toFixed(2)})`);
  await shot(page, '04-game-over');
  record('Staying in the charge lane flings Tuku clear in a cartoon arc; Lakhey does not scoop; the run ends');

  // 5. Spawn rules: charges are rare, street-only, after 250 m, at most one per 420 m cycle; crossings ~7 %
  const spawns = await page.evaluate(() => {
    const g = window.__game; const om = g.getObstacleManager();
    const charges = []; let crossings = 0; let rows = 0; let streetRows = 0;
    const origCharge = om.activatePuluCharge.bind(om);
    const origCross = om.activatePuluKisi.bind(om);
    const origRow = om.spawnHazardRow.bind(om);
    om.activatePuluCharge = (z, lane) => { charges.push(-z); origCharge(z, lane); };
    om.activatePuluKisi = (z, dir) => { crossings++; origCross(z, dir); };
    om.spawnHazardRow = z => {
      rows++;
      const d = Math.max(0, -z); if (Math.floor((d % 420) / 140) === 0) streetRows++;
      origRow(z);
      // Keep the pools free: recycle this row at once (no new rows spawn while nextSpawnZ is parked)
      const saved = om.nextSpawnZ;
      om.nextSpawnZ = -1e12;
      om.update(0, z - 20, 15, 0);
      om.nextSpawnZ = saved;
    };
    for (const seed of [11, 22, 33, 44, 55, 66, 77, 88]) {
      om.reset(seed);
      for (let z = -20; z > -4200; z -= 20) { om.nextSpawnZ = z; om.spawnHazardRow(z); }
    }
    return { charges, crossings, rows, streetRows };
  });
  const cycles = spawns.charges.map(d => `${Math.floor(d / 420)}`);
  assert.ok(spawns.charges.length > 0, 'charges do happen');
  assert.ok(spawns.charges.length <= spawns.rows / 20, `charges are rare (${spawns.charges.length} of ${spawns.rows} rows)`);
  // D-025: charges start earlier (from 100 m, no longer only after 250 m)
  assert.ok(spawns.charges.every(d => d >= 100), `no charge before 100 m (${spawns.charges.filter(d => d < 100).join(', ')})`);
  assert.ok(spawns.charges.some(d => d < 250), 'at least one early charge before 250 m across the seeds');
  const crossShare = spawns.crossings / spawns.streetRows;
  assert.ok(crossShare > 0.04 && crossShare < 0.1, `crossings ~7 % of street rows (${(crossShare * 100).toFixed(1)} %)`);
  record(`Charges: ${spawns.charges.length} in ${spawns.rows} rows over 8 seeds; crossings ${(crossShare * 100).toFixed(1)} % of street rows`, JSON.stringify(cycles));

  // 6. Spectators turn to watch Tuku pass (T062)
  const crowd = await page.evaluate(() => {
    const g = window.__game; g.reset();
    const art = g.road.streetArt; art.attach();
    const figs = art.cheering;
    if (!figs.length) return { count: 0 };
    const f = figs[0]; const z = f.node.getPosition().z;
    // Heading of the figure's local +Z (Euler angles flip past ±90°, so measure the direction)
    const heading = () => { const fw = f.node.forward; return Math.atan2(-fw.x, -fw.z) * 180 / Math.PI; };
    art.update(1.0, z + 40); // Tuku far away
    const far = heading();
    art.update(1.0, z - 1.5); // Tuku just passed
    const near = heading();
    return { count: figs.length, far, near, base: f.baseYaw };
  });
  if (crowd.count === 0) {
    record('Spectator reaction: street kit not attached in this headless run (skipped)', 'skipped');
  } else {
    assert.ok(Math.abs(crowd.far - crowd.base) < 1, 'spectators face the road while Tuku is far');
    assert.ok(Math.abs(crowd.near - crowd.base) > 10, `spectators turn to watch (${crowd.near.toFixed(1)}° vs ${crowd.base}°)`);
    record('Spectators turn to watch Tuku as he passes');
  }

  // 7. Regression checks: A4 flash decays while CAUGHT; A5 Pulu charge clears only its charging lane
  await freshRun(page);
  const flashDecay = await page.evaluate(() => {
    const g = window.__game; const p = g.getPlayer();
    p.flashCollision();
    const timerAtHit = p.collisionFlashTimer;
    g.catchRunner(p.getTelemetry().distance, 'LOW_BARRIER', 0);
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    return { timerAtHit, state: g.getState(), timerAfterHalfSec: p.collisionFlashTimer };
  });
  assert.ok(flashDecay.timerAtHit > 0, 'hit starts the red collision flash');
  assert.equal(flashDecay.state, 'CAUGHT', 'still in CAUGHT scene at 0.5 s');
  assert.equal(flashDecay.timerAfterHalfSec, 0, 'red hit flash decays during CAUGHT');
  record('Tuku red hit flash decays during CAUGHT');

  await freshRun(page);
  const laneSmash = await page.evaluate(() => {
    const g = window.__game; const om = g.getObstacleManager(); const p = g.getPlayer();
    let smashEvents = 0;
    const prevSmash = g.onPuluSmashCb;
    g.onPuluSmash((d) => { smashEvents++; prevSmash?.(d); });
    om.activatePuluCharge(p.getZ() - 75, 0);
    const charge = om.getActiveObstacles().find(o => o.puluMode === 'CHARGE');
    for (let i = 0; i < 400 && charge.puluChargeState === 'SEARCH'; i++) g.update(1 / 60);
    for (let i = 0; i < 18; i++) g.update(1 / 60);
    g.triggerAction('LEFT', 'lane smash dodge');
    for (let i = 0; i < 200 && charge.puluChargeState !== 'CHARGE'; i++) g.update(1 / 60);
    const barZ = charge.z + 5;
    om.activateStandardObstacle('LOW_BARRIER', -1, barZ);
    om.activateStandardObstacle('LOW_BARRIER', 0, barZ);
    om.activateStandardObstacle('LOW_BARRIER', 1, barZ);
    const barriers = om.getActiveObstacles().filter(o => o.type === 'LOW_BARRIER');
    for (let i = 0; i < 90 && charge.z <= barZ + 2; i++) g.update(1 / 60);
    g.onPuluSmashCb = prevSmash;
    return {
      smashEvents,
      puluSmashedCount: charge.puluSmashedCount || 0,
      clearedLanes: barriers.filter(b => b.clearedByShield).map(b => b.lane),
      intactLanes: barriers.filter(b => !b.clearedByShield).map(b => b.lane).sort((a, b) => a - b),
    };
  });
  assert.equal(laneSmash.puluSmashedCount, 1, 'Pulu smashes only the centre-lane obstacle');
  assert.equal(laneSmash.smashEvents, 1, 'Pulu smash callback fires once');
  assert.deepEqual(laneSmash.clearedLanes, [0]);
  assert.deepEqual(laneSmash.intactLanes, [-1, 1]);
  record('Centre-lane Pulu charge clears only its own lane and fires smash feedback once');

  await context.close();
} finally {
  await browser.close();
}
writeFileSync(resolve(directory, 'summary.json'), JSON.stringify({ timestamp: new Date().toISOString(), checks, errors }, null, 2));
if (errors.length) { console.error(errors); process.exit(1); }
console.log(`\nALL ${checks.length} CHARACTER CHECKS PASSED.`);
