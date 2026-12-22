import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

assert.ok(process.env.UI_TEST_URL, 'Set UI_TEST_URL to the running preview.');

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/src/game/Difficulty.ts') && specifier === './Laps') {
      return nextResolve('./Laps.ts', context);
    }
    return nextResolve(specifier, context);
  },
});
const { rowSpacingAt, runSpeedAt } = await import('../src/game/Difficulty.ts');
hooks.deregister();

const actionFor = {
  LOW_BARRIER: 'jump', GHAT_STEPS: 'jump', ROLLING_MATKA: 'jump',
  OVERHEAD_BEAM: 'slide', BRIDGE_ROPE: 'slide', PRAYER_FLAG_GALE: 'slide', TALL_BLOCK: 'wall',
};
const lanes = [-1, 0, 1];
const evidence = resolve('reports/evidence/T090');

function measureMovement() {
  const player = window.__game.getPlayer();
  const step = 1 / 240;
  player.startIntroPan();
  for (let i = 0; i < 120; i++) player.update(1 / 60, true);
  if (player.isIntroActive()) throw new Error('Player is still in the intro');

  const laneChange = {};
  for (const from of [-1, 0, 1]) {
    for (const to of [-1, 0, 1]) {
      player.snapToLane(from);
      for (let i = 0; i < Math.abs(to - from); i++) {
        // A two-lane move issues the second legal input one physics tick after the first.
        const accepted = to > from ? player.moveRight(0) : player.moveLeft(0);
        if (!accepted) throw new Error(`Lane input refused for ${from} to ${to}`);
        player.update(step, true);
      }
      let ticks = Math.abs(to - from);
      while (player.getTelemetry().lane !== to && ticks < 240) {
        player.update(step, true);
        ticks++;
      }
      if (player.getTelemetry().lane !== to) throw new Error(`Lane move did not settle at ${to}`);
      laneChange[`${from}:${to}`] = ticks * step;
    }
  }

  const actions = {};
  let halfDepth = 0;
  for (const [action, activeFlag] of [['jump', 'isJumping'], ['slide', 'isSliding']]) {
    const samples = [];
    if (!player[action](0)) throw new Error(`Player refused ${action}`);
    let ticks = 0;
    while (player.getTelemetry()[activeFlag] && ticks < 240) {
      const { minY, maxY, minZ, maxZ } = player.getBounds();
      halfDepth = Math.max(halfDepth, player.getZ() - minZ, maxZ - player.getZ());
      samples.push({ time: ticks * step, minY, maxY });
      player.update(step, true);
      ticks++;
    }
    if (player.getTelemetry()[activeFlag] || ticks === 0) throw new Error(`Invalid ${action} timing`);
    actions[action] = { duration: ticks * step, samples };
  }
  return { laneChange, actions, halfDepth, step, teaseBoost: window.__game.constructor.TEASE_BOOST_SPEED };
}

function generateSequences({ first, end, speed, spacing, seedStart, seeds }) {
  const game = window.__game;
  const manager = game.getObstacleManager();
  const rath = manager.getRunwayRathManager();
  const crossings = manager.getSpecialCrossingsManager();
  const originalSpawn = manager.spawnHazardRow;
  const spawnLookahead = 75; // ObstacleManager's spawn lookahead in metres.
  const firstPlayerDistance = first - spawnLookahead;
  let rows;

  manager.spawnHazardRow = function (z, playerZ) {
    if (-z >= end) return originalSpawn.call(this, z, playerZ);
    const rathCycle = rath.getLastSpawnCycle();
    const bridgeCycle = crossings.getLastBridgeCycle();
    const riverCycle = crossings.getLastRiverCycle();
    originalSpawn.call(this, z, playerZ);

    const obstacles = this.getActiveObstacles().filter(obstacle => obstacle.z === z);
    const pulu = obstacles.find(obstacle => obstacle.type === 'PULU_KISI_CROSSING');
    let exclusion = null;
    if (pulu) exclusion = pulu.puluMode === 'CHARGE' ? 'Pulu Kisi charge' : 'Pulu Kisi crossing';
    else if (obstacles.some(obstacle => obstacle.type === 'SLIDING_GATE')) exclusion = 'sliding gate';
    else if (rathCycle !== rath.getLastSpawnCycle()) exclusion = 'rath event';
    else if (bridgeCycle !== crossings.getLastBridgeCycle()) exclusion = 'bridge event';
    else if (riverCycle !== crossings.getLastRiverCycle()) exclusion = 'river event';
    else if (!obstacles.length) {
      // These are the real spawner's early corridor checks, applied only to empty slots.
      if (rath.overlapsZ(z, 15.5)) exclusion = 'rath corridor';
      else if (crossings.overlapsZ(z, 14)) exclusion = 'bridge or river corridor';
    }

    rows.push({
      distance: -z,
      biome: game.road.getCurrentBiome(-z).type,
      spawnedAt: (-playerZ - firstPlayerDistance) / speed,
      playerZ,
      exclusion,
      obstacles: obstacles.map(({ type, lane, rollSpeedZ, bounds: { minY, maxY, minZ, maxZ } }) =>
        ({ type, lane, rollSpeedZ, minY, maxY, minZ, maxZ })),
    });
  };

  const sequences = [];
  try {
    // One reset per sequence. The manager advances its own row positions, pools, rolling pots and events.
    manager.spawnSpacing = spacing;
    for (let seed = seedStart; seed < seedStart + seeds; seed++) {
      rows = [];
      manager.reset(seed, first);
      manager.nextSpawnZ = -first;
      const step = 1 / 30;
      const ticks = Math.ceil((end - first) / (speed * step)) + 1;
      for (let tick = 1; tick <= ticks && -manager.nextSpawnZ < end; tick++) {
        manager.update(step, -(firstPlayerDistance + tick * step * speed), speed);
      }
      if (rows.length !== Math.ceil((end - first) / spacing) || rows[0].distance !== first ||
          rows.some((row, i) => Math.abs(row.distance - (first + i * spacing)) > 1e-8)) {
        throw new Error(`Missing or mis-spaced rows for seed ${seed}, ${first} m, ${speed} m/s`);
      }
      sequences.push({ seed, rows });
    }
  } finally {
    manager.spawnHazardRow = originalSpawn;
    manager.reset();
  }
  return sequences;
}

function clearanceFor(action, obstacle, movement) {
  const profile = movement.actions[action];
  const clearSamples = profile.samples.filter(sample => sample.minY > obstacle.maxY || sample.maxY < obstacle.minY);
  if (clearSamples.length < 3) return null;
  const first = clearSamples[0].time;
  const last = clearSamples.at(-1).time;
  assert.ok(Math.abs(last - first - (clearSamples.length - 1) * movement.step) < 1e-8,
    `Non-contiguous ${action} clearance for ${obstacle.type}`);
  return { first: first + movement.step, last: last - movement.step, duration: profile.duration };
}

function obstacleContacts(row, speed, movement) {
  assert.equal(new Set(row.obstacles.map(obstacle => obstacle.lane)).size, row.obstacles.length,
    `Multiple ordinary obstacles share a lane at ${row.distance} m`);
  return row.obstacles.map(obstacle => {
    const action = actionFor[obstacle.type];
    assert.ok(action, `Unclassified obstacle ${obstacle.type}`);
    const closingSpeed = speed + obstacle.rollSpeedZ;
    assert.ok(closingSpeed > 0, `Invalid closing speed for ${obstacle.type}`);
    return {
      lane: obstacle.lane,
      enter: row.spawnedAt + (row.playerZ - obstacle.maxZ - movement.halfDepth) / closingSpeed,
      exit: row.spawnedAt + (row.playerZ - obstacle.minZ + movement.halfDepth) / closingSpeed,
      action,
      clearance: action === 'wall' ? null : clearanceFor(action, obstacle, movement),
    };
  });
}

// Find a no-hit route through the row sequence. Within a row's contact envelope, keep one lane.
// For a given lane the earliest action recovery dominates all later recoveries.
function firstUnreachableRow(contactRows, laneChange) {
  let states = new Map([[0, 0]]); // lane -> time at which a new jump or slide can begin
  let previousExit = 0;
  for (const [index, contacts] of contactRows.entries()) {
    // A row the checker cannot model (gate, charge, event) still takes its time: the next lane change
    // may only start once Tuku has passed it.
    if (contacts.passedAt !== undefined) previousExit = Math.max(previousExit, contacts.passedAt);
    if (!contacts.length) continue;
    const enter = Math.min(...contacts.map(contact => contact.enter));
    const exit = Math.max(...contacts.map(contact => contact.exit));
    const next = new Map();
    for (const lane of lanes) {
      const contact = contacts.find(candidate => candidate.lane === lane);
      if (contact && !contact.clearance) continue;
      for (const [from, busyUntil] of states) {
        if (previousExit + laneChange[`${from}:${lane}`] > enter) continue;
        let ready = busyUntil;
        if (contact) {
          const { first, last, duration } = contact.clearance;
          const start = Math.max(busyUntil, contact.exit - last);
          if (start + first > contact.enter) continue;
          ready = start + duration;
        }
        next.set(lane, Math.min(ready, next.get(lane) ?? Infinity));
      }
    }
    if (!next.size) return index;
    states = next;
    previousExit = exit;
  }
  return -1;
}

function checkControls(movement) {
  const wall = (lane, time) => ({ lane, enter: time, exit: time, clearance: null });
  const { laneChange } = movement;
  const first = [wall(0, 2), wall(1, 2)];
  const second = gap => [wall(-1, 2 + gap), wall(0, 2 + gap)];
  const across = laneChange['-1:1'];
  assert.ok(across > 0 && Object.values(laneChange).every(Number.isFinite));
  assert.equal(firstUnreachableRow([[wall(-1, 2), ...first]], laneChange), 0);
  assert.equal(firstUnreachableRow([first], laneChange), -1);
  assert.equal(firstUnreachableRow([second(across / 2)], laneChange), -1);
  assert.equal(firstUnreachableRow([first, second(across / 2)], laneChange), 1);
  assert.equal(firstUnreachableRow([first, second(across + movement.step)], laneChange), -1);
  const skipped = Object.assign([], { passedAt: 2 + across });
  assert.equal(firstUnreachableRow([first, skipped, second(across + movement.step)], laneChange), 2);

  const clearance = clearanceFor('jump', { type: 'ROLLING_MATKA', minY: 0, maxY: 0.72 }, movement);
  assert.ok(clearance, 'Player cannot clear a rolling pot');
  const clearTime = clearance.last - clearance.first;
  const jumpRow = time => [wall(-1, time), wall(1, time), {
    lane: 0, enter: time, exit: time + clearTime - movement.step, clearance,
  }];
  const shortRecovery = (clearTime + clearance.duration) / 2;
  assert.equal(firstUnreachableRow([jumpRow(2 + shortRecovery)], laneChange), -1);
  assert.equal(firstUnreachableRow([jumpRow(2), jumpRow(2 + shortRecovery)], laneChange), 1);
  assert.equal(firstUnreachableRow([jumpRow(2), jumpRow(2 + clearance.duration)], laneChange), -1);
  return {
    threeWalledLanes: 'no path', shortTwoLaneSwitch: 'no path', feasibleTwoLaneSwitch: 'path',
    shortJumpRecovery: 'no path', feasibleJumpRecovery: 'path',
  };
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = { cases: [] };
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.env.UI_TEST_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game));
  await page.evaluate(() => {
    window.__pcApp.off('update');
    window.__pcApp.autoRender = false;
  });
  await page.waitForFunction(() => Boolean(window.__pcApp.root.findByName('Tuku_3D_Blockout')));

  // Both points lie in Temple Hill. The same roll selects a single row before T090 and a double after it.
  const previewProbe = await page.evaluate(() => {
    const manager = window.__game.getObstacleManager();
    const originalRandom = manager.random;
    try {
      return [2000, 3680].map(distance => {
        manager.reset(42, distance);
        let firstDraw = true;
        manager.random = () => {
          if (!firstDraw) return 0.5;
          firstDraw = false;
          return 0.40;
        };
        manager.spawnHazardRow(-distance);
        return manager.getActiveCount();
      });
    } finally {
      manager.random = originalRandom;
      manager.reset();
    }
  });
  assert.deepEqual(previewProbe, [1, 2], 'Preview must serve the T090 build');
  results.previewProbe = previewProbe;

  const movement = await page.evaluate(measureMovement);
  results.movement = {
    laneChangeSeconds: movement.laneChange,
    jumpSeconds: movement.actions.jump.duration,
    slideSeconds: movement.actions.slide.duration,
    collisionHalfDepthM: movement.halfDepth,
  };
  results.controls = checkControls(movement);
  console.log(JSON.stringify({ movement: results.movement, controls: results.controls }, null, 2));

  const baseLate = runSpeedAt(3360);
  assert.equal(baseLate, 24);
  assert.equal(movement.teaseBoost, 3.5);
  const cases = [
    { label: '2,000 m baseline', first: 2000, end: 2100, speed: runSpeedAt(2000), seeds: 512, seedStart: 1000 },
    { label: 'Late laps at base speed', first: 3360, end: 4200, speed: baseLate, seeds: 128, seedStart: 1000 },
    { label: 'Late laps at tease speed', first: 3360, end: 4200, speed: baseLate + movement.teaseBoost, seeds: 128, seedStart: 1000 },
    // Worst case: rows already on screen keep their base spacing when a boost starts.
    { label: '2,000 m boost starts on base-spaced rows (today)', first: 2000, end: 2100, speed: 21 + movement.teaseBoost, spacingSpeed: 21, seeds: 512, seedStart: 1000 },
    { label: 'Late laps boost starts on base-spaced rows', first: 3360, end: 4200, speed: baseLate + movement.teaseBoost, spacingSpeed: baseLate, seeds: 128, seedStart: 1000 },
  ];
  assert.equal(cases[0].speed, 21);
  for (const config of cases) {
    const spacing = rowSpacingAt(config.first, config.spacingSpeed ?? config.speed);
    const stats = { ...config, spacing, rows: 0, checkedByBiome: {}, excluded: {}, empty: 0 };
    const sequences = await page.evaluate(generateSequences, { ...config, spacing });
    for (const { seed, rows } of sequences) {
      const contacts = rows.map(row => {
        stats.rows++;
        if (row.exclusion) {
          stats.excluded[row.exclusion] = (stats.excluded[row.exclusion] ?? 0) + 1;
          return Object.assign([], { passedAt: row.spawnedAt + (row.playerZ + row.distance) / config.speed });
        }
        if (!row.obstacles.length) stats.empty++;
        else stats.checkedByBiome[row.biome] = (stats.checkedByBiome[row.biome] ?? 0) + 1;
        return obstacleContacts(row, config.speed, movement);
      });
      const failedRow = firstUnreachableRow(contacts, movement.laneChange);
      if (failedRow !== -1) {
        results.failure = { ...config, seed, failedRow, rows: rows.slice(0, failedRow + 1), contacts: contacts[failedRow] };
        console.error('NO PATH', JSON.stringify(results.failure, null, 2));
        assert.fail(`No path at ${config.speed} m/s, seed ${seed}, row ${failedRow}`);
      }
    }
    const checked = Object.values(stats.checkedByBiome).reduce((sum, count) => sum + count, 0);
    assert.ok(checked >= 2000, `Only ${checked} obstacle rows checked in ${config.label}`);
    if (config.first >= 3360) {
      for (const biome of ['DURBAR_ALLEY', 'RIVER_CAUSEWAY', 'TEMPLE_HILL']) {
        assert.ok(stats.checkedByBiome[biome] > 0, `No checked rows for ${biome} in ${config.label}`);
      }
    }
    stats.excludedTotal = Object.values(stats.excluded).reduce((sum, count) => sum + count, 0);
    stats.result = 'path in every sequence';
    results.cases.push(stats);
    console.log(JSON.stringify(stats, null, 2));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await mkdir(evidence, { recursive: true });
  await writeFile(resolve(evidence, 'fairness.json'), `${JSON.stringify(results, null, 2)}\n`);
}
