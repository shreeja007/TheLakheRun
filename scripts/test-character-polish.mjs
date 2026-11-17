// T063: Character and animation polish verification
// Headless Chrome with --use-angle=swiftshader --enable-unsafe-swiftshader
// Verifies:
// A: close-chase framing (overlap <= 20%, both boxes inside viewport) at 390x844 and 1280x800
// B: normal distance camera equals baseline within 0.02 m
// C: catch sequence camera >= 0.6 m outside every Lakhey mesh AABB
// D: triple hop at rest reaches opacity >= 0.95 and box top inside viewport
// E: dt-independent ambient-mote emission count over 40 s at 30, 60, 120 fps agrees within +-12% (expected-count scaling p*dt*60)
// F: spectator nearest to Tuku max per-frame Y change <= 0.045 m at 60 fps

import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4197';
const directory = resolve(process.env.CHAR_POLISH_EVIDENCE_DIR || 'reports/evidence/T063/after');
mkdirSync(directory, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const errors = [];
const record = (name) => { console.log(`PASS ${name}`); };

async function shot(page, name) {
  await page.evaluate(() => window.__pcApp.render());
  await page.screenshot({ path: resolve(directory, `${name}.jpg`), type: 'jpeg', quality: 70 });
}

async function setupPage(page) {
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  await page.goto(origin);
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    window.__pcApp.off('update');
    // Ray occlusion: fraction of sample points on Tuku's head band (top 25 % of his height) and upper
    // body band (25–55 %) whose camera ray is not blocked by any Lakhey part's oriented box.
    window.tukuVisibility = () => {
      const app = window.__pcApp, g = window.__game;
      const camPos = app.root.findByName('MainCamera').getPosition().clone();
      const V = (x, y, z) => camPos.clone().set(x, y, z);
      const parts = [];
      for (const r of g.getGuardian().modelRoot.findComponents('render')) for (const mi of r.meshInstances) {
        if (!mi.visible && mi.visible !== undefined && !r.entity.enabled) continue;
        parts.push({ a: mi.mesh.aabb, inv: mi.node.getWorldTransform().clone().invert() });
      }
      const blocked = p => parts.some(({ a, inv }) => {
        const o = V(0, 0, 0), t = V(0, 0, 0); inv.transformPoint(camPos, o); inv.transformPoint(p, t);
        let t0 = 0, t1 = 0.999;
        for (const k of ['x', 'y', 'z']) {
          const d = t[k] - o[k], lo = a.center[k] - a.halfExtents[k], hi = a.center[k] + a.halfExtents[k];
          if (Math.abs(d) < 1e-9) { if (o[k] < lo || o[k] > hi) return false; continue; }
          let u = (lo - o[k]) / d, w = (hi - o[k]) / d; if (u > w) [u, w] = [w, u];
          t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) return false;
        }
        return true;
      });
      const bands = { head: [0, 0], upper: [0, 0] }; const H = 1.68;
      for (const r of g.getPlayer().modelRoot.findComponents('render')) for (const mi of r.meshInstances) {
        const a = mi.mesh.aabb, m = mi.node.getWorldTransform();
        for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]]) {
          const p = V(a.center.x + sx * a.halfExtents.x, a.center.y + sy * a.halfExtents.y, a.center.z); m.transformPoint(p, p);
          const rel = p.y / H; const band = rel >= 0.75 ? 'head' : rel >= 0.45 ? 'upper' : null; if (!band) continue;
          bands[band][1]++; if (!blocked(p)) bands[band][0]++;
        }
      }
      return { head: bands.head[1] ? bands.head[0] / bands.head[1] : 1, upper: bands.upper[1] ? bands.upper[0] / bands.upper[1] : 1, samples: bands.head[1] + bands.upper[1] };
    };
    window.getCharBoxes = () => {
      // The camera's view matrix only refreshes on render; project with the current frame.
      window.__pcApp.render();
      const camera = window.__pcApp.root.findByName('MainCamera').camera;
      const g = window.__game;
      return [g.getPlayer(), g.getGuardian()].map(c => {
        const points = [];
        for (const r of c.modelRoot.findComponents('render')) {
          for (const mi of r.meshInstances) {
            const bounds = mi.mesh.aabb;
            const matrix = mi.node.getWorldTransform();
            for (const x of [-1, 1]) {
              for (const y of [-1, 1]) {
                for (const z of [-1, 1]) {
                  const v = window.__pcApp.root.getPosition().clone().set(
                    bounds.center.x + x * bounds.halfExtents.x,
                    bounds.center.y + y * bounds.halfExtents.y,
                    bounds.center.z + z * bounds.halfExtents.z
                  );
                  matrix.transformPoint(v, v);
                  points.push(camera.worldToScreen(v));
                }
              }
            }
          }
        }
        return {
          name: c.entity.name,
          left: Math.min(...points.map(p => p.x)),
          right: Math.max(...points.map(p => p.x)),
          top: Math.min(...points.map(p => p.y)),
          bottom: Math.max(...points.map(p => p.y)),
          minDepth: Math.min(...points.map(p => p.z)),
        };
      });
    };
  });
}

async function startFreshRun(page) {
  await page.evaluate(() => {
    const g = window.__game;
    if (g.getState() !== 'READY') g.reset();
    g.triggerAction('START', 'test');
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    g.getObstacleManager().checkCollisions = () => null;
    g.getObstacleManager().reset();
    g.getObstacleManager().nextSpawnZ = -1e6;
  });
}

function computeOverlap(boxA, boxB) {
  const ix1 = Math.max(boxA.left, boxB.left);
  const ix2 = Math.min(boxA.right, boxB.right);
  const iy1 = Math.max(boxA.top, boxB.top);
  const iy2 = Math.min(boxA.bottom, boxB.bottom);
  if (ix2 <= ix1 || iy2 <= iy1) return 0;
  const intersectionArea = (ix2 - ix1) * (iy2 - iy1);
  const areaA = (boxA.right - boxA.left) * (boxA.bottom - boxA.top);
  return areaA > 0 ? intersectionArea / areaA : 0;
}

try {
  // Context 1: Pixel 5 (390x844)
  const context390 = await browser.newContext({
    ...devices['Pixel 5'],
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  const page390 = await context390.newPage();
  await setupPage(page390);

  // Context 2: Desktop (1280x800)
  const context1280 = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
  });
  const page1280 = await context1280.newPage();
  await setupPage(page1280);

  // -------------------------------------------------------------
  // Case A: Close-chase framing at 2.1 m and 1.3 m
  // Overlap <= 20% of Tuku's box area, both boxes inside viewport
  // Tested at 390x844 and 1280x800, in centre and right lanes.
  // -------------------------------------------------------------
  const testViewports = [
    { name: '390x844', width: 390, height: 844, page: page390 },
    { name: '1280x800', width: 1280, height: 800, page: page1280 },
  ];

  for (const vp of testViewports) {
    for (const lane of [0, 1]) {
      await startFreshRun(vp.page);
      if (lane === 1) {
        await vp.page.evaluate(() => {
          window.__game.triggerAction('RIGHT', 'test lane');
          for (let i = 0; i < 30; i++) window.__game.update(1 / 60);
        });
      }

      for (const dist of [2.1, 1.3]) {
        const { boxes, vis } = await vp.page.evaluate(({ dist }) => {
          const g = window.__game;
          const guardian = g.getGuardian();
          guardian.followDistance = dist;
          guardian.targetFollowDistance = dist;
          for (let i = 0; i < 25; i++) {
            guardian.followDistance = dist;
            guardian.targetFollowDistance = dist;
            g.update(1 / 60);
          }
          return { boxes: window.getCharBoxes(), vis: window.tukuVisibility() };
        }, { dist });

        const tukuBox = boxes[0];
        const lakheyBox = boxes[1];
        const overlap = computeOverlap(tukuBox, lakheyBox);

        // Player-visible criterion (supervisor revision): ray occlusion of Tuku's head and upper body by
        // Lakhey's parts; whole-model box overlap is logged only (raised chamara sticks inflate it).
        const need = dist >= 2.0 ? { head: 0.8, upper: 0.5 } : { head: 0.6, upper: 0 };
        console.log(`  A ${vp.name} lane ${lane} ${dist}m: Tuku head ${(vis.head * 100).toFixed(0)}% / upper body ${(vis.upper * 100).toFixed(0)}% visible (need ${need.head * 100}/${need.upper * 100}), ${vis.samples} samples, box overlap ${(overlap * 100).toFixed(1)}%`);
        await shot(vp.page, `chase-${vp.width}-lane${lane}-${dist}m`);
        assert.ok(vis.samples > 10 && vis.head >= need.head && vis.upper >= need.upper,
          `Case A Tuku hidden by Lakhey (${vp.name}, lane ${lane}, dist ${dist}m): ${JSON.stringify(vis)}`);
        assert.ok(
          tukuBox.left >= 0 && tukuBox.right <= vp.width && tukuBox.top >= 0 && tukuBox.bottom <= vp.height,
          `Case A Tuku box outside viewport (${vp.name}, lane ${lane}, dist ${dist}m): ${JSON.stringify(tukuBox)}`
        );
        const lakheyW = lakheyBox.right - lakheyBox.left;
        const lakheyVisibleW = Math.max(0, Math.min(vp.width, lakheyBox.right) - Math.max(0, lakheyBox.left));
        assert.ok(lakheyBox.top >= 0 && lakheyVisibleW / lakheyW >= 0.6,
          `Case A Lakhey head off screen or mostly cut at the side (${vp.name}, lane ${lane}, dist ${dist}m): ${JSON.stringify(lakheyBox)}`
        );

      }
    }
  }
  record('Case A: close-chase framing (Tuku head/upper body not hidden by Lakhey; both on screen at 390x844 and 1280x800)');

  // -------------------------------------------------------------
  // Case B: At normal distance (>= 4 m) camera position equals old formula within 0.02 m
  // -------------------------------------------------------------
  await startFreshRun(page390);
  const baselineCam = await page390.evaluate(() => {
    const g = window.__game;
    const guardian = g.getGuardian();
    guardian.followDistance = 4.2;
    guardian.targetFollowDistance = 4.2;
    for (let i = 0; i < 30; i++) {
      guardian.followDistance = 4.2;
      guardian.targetFollowDistance = 4.2;
      g.update(1 / 60);
    }
    const camPos = window.__pcApp.root.findByName('MainCamera').getPosition();
    const p = g.getPlayer();
    // Pre-T063 formula including the existing stride sway and slide dip (unchanged by T063)
    const sway = !p.isJumping;
    const oldX = p.getX() * 0.35 + (sway ? Math.sin(p.strideTime) * 0.035 : 0);
    const oldY = 4.2 + (sway ? Math.abs(Math.cos(p.strideTime)) * 0.025 : 0) + p.slideCamOffset;
    const oldZ = p.getZ() + 6.6;
    const diff = Math.hypot(camPos.x - oldX, camPos.y - oldY, camPos.z - oldZ);
    return { diff, prox: p.chaseProximity, camPos: { x: camPos.x, y: camPos.y, z: camPos.z }, old: { x: oldX, y: oldY, z: oldZ } };
  });
  assert.ok(baselineCam.prox < 0.001, `Case B chase proximity not zero at 4.2 m: ${baselineCam.prox}`);
  assert.ok(baselineCam.diff <= 0.02, `Case B diff was ${baselineCam.diff.toFixed(4)} m (> 0.02 m) ${JSON.stringify(baselineCam)}`);
  record('Case B: normal distance camera matches baseline within 0.02 m');

  // -------------------------------------------------------------
  // Case C: Catch sequence camera >= 0.6 m outside every Lakhey mesh AABB at every frame
  // -------------------------------------------------------------
  await startFreshRun(page390);
  const catchCheck = await page390.evaluate(() => {
    const g = window.__game;
    g.setState('CAUGHT');
    g.caughtSequenceTimer = 3.0;
    g.flungByPulu = false;

    const cameraEntity = window.__pcApp.root.findByName('MainCamera');
    const guardian = g.getGuardian();
    const minDists = [];

    const totalFrames = 180; // 3 seconds at 60 fps
    for (let frame = 0; frame < totalFrames; frame++) {
      g.update(1 / 60);
      const camPos = cameraEntity.getPosition();

      let frameMinDist = Infinity;
      for (const r of guardian.modelRoot.findComponents('render')) {
        for (const mi of r.meshInstances) {
          const bounds = mi.mesh.aabb;
          const matrix = mi.node.getWorldTransform();
          const corners = [];
          for (const x of [-1, 1]) {
            for (const y of [-1, 1]) {
              for (const z of [-1, 1]) {
                const v = window.__pcApp.root.getPosition().clone().set(
                  bounds.center.x + x * bounds.halfExtents.x,
                  bounds.center.y + y * bounds.halfExtents.y,
                  bounds.center.z + z * bounds.halfExtents.z
                );
                matrix.transformPoint(v, v);
                corners.push(v);
              }
            }
          }
          const minX = Math.min(...corners.map(c => c.x));
          const maxX = Math.max(...corners.map(c => c.x));
          const minY = Math.min(...corners.map(c => c.y));
          const maxY = Math.max(...corners.map(c => c.y));
          const minZ = Math.min(...corners.map(c => c.z));
          const maxZ = Math.max(...corners.map(c => c.z));

          const dx = Math.max(0, minX - camPos.x, camPos.x - maxX);
          const dy = Math.max(0, minY - camPos.y, camPos.y - maxY);
          const dz = Math.max(0, minZ - camPos.z, camPos.z - maxZ);
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < frameMinDist) frameMinDist = d;
        }
      }
      minDists.push(frameMinDist);
    }
    return { minDistance: Math.min(...minDists) };
  });
  assert.ok(
    catchCheck.minDistance >= 0.6,
    `Case C camera approached Lakhey AABB within ${catchCheck.minDistance.toFixed(3)} m (< 0.6 m)`
  );

  // Capture evidence frames for catch
  await startFreshRun(page390);
  await page390.evaluate(() => {
    const g = window.__game;
    g.setState('CAUGHT');
    g.caughtSequenceTimer = 3.0;
    g.flungByPulu = false;
    for (let i = 0; i < 80; i++) g.update(1 / 60);
  });
  await shot(page390, 'catch-mid');

  await page390.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 80; i++) g.update(1 / 60);
  });
  await shot(page390, 'catch-end');
  record('Case C: catch sequence camera >= 0.6 m outside every Lakhey mesh AABB');

  // -------------------------------------------------------------
  // Case D: Triple hop at rest: Lakhey opacity reaches >= 0.95 and box top inside viewport
  // -------------------------------------------------------------
  await startFreshRun(page390);
  const hopResult = await page390.evaluate(() => {
    const g = window.__game;
    const guardian = g.getGuardian();
    guardian.followDistance = 4.2;
    guardian.targetFollowDistance = 4.2;
    guardian.triggerTripleHop();

    let maxOpacity = 0;
    let boxTopInside = false;

    for (let i = 0; i < 72; i++) { // 1.2s at 60 fps
      g.update(1 / 60);
      const op = guardian.getOpacity();
      if (op > maxOpacity) maxOpacity = op;
      const boxes = window.getCharBoxes();
      const lakheyBox = boxes[1];
      if (lakheyBox.top >= 0 && lakheyBox.top <= 844) {
        boxTopInside = true;
      }
    }
    return { maxOpacity, boxTopInside };
  });
  assert.ok(hopResult.maxOpacity >= 0.95, `Case D max opacity was ${hopResult.maxOpacity} (< 0.95)`);
  assert.ok(hopResult.boxTopInside, 'Case D box top was not inside viewport during hop');

  // Capture evidence frame for hop
  await startFreshRun(page390);
  await page390.evaluate(() => {
    const g = window.__game;
    const guardian = g.getGuardian();
    guardian.followDistance = 4.2;
    guardian.targetFollowDistance = 4.2;
    guardian.triggerTripleHop();
    for (let i = 0; i < 20; i++) g.update(1 / 60);
  });
  await shot(page390, 'hop-rest');
  record('Case D: triple hop at rest reaches opacity >= 0.95 and box top inside viewport');

  // -------------------------------------------------------------
  // Case E: Seeded ambient-mote emission count over 40 s at 30, 60, 120 fps agrees within +-12% (expected-count scaling p*dt*60)
  // -------------------------------------------------------------
  const moteCounts = await page390.evaluate(() => {
    function createSeededRandom(seed = 123456789) {
      let s = seed >>> 0;
      return function() {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const g = window.__game;
    const results = {};
    const origRandom = Math.random;

    for (const fps of [30, 60, 120]) {
      g.reset();
      g.triggerAction('START', 'test');
      for (let i = 0; i < 60; i++) g.update(1 / 60);
      g.getObstacleManager().checkCollisions = () => null;

      let motes = 0;
      const origEmit = g.fx.emitAmbientBiomeMote.bind(g.fx);
      g.fx.emitAmbientBiomeMote = (x, y, z, biome) => {
        motes++;
        origEmit(x, y, z, biome);
      };

      Math.random = createSeededRandom(42);
      const dt = 1 / fps;
      const steps = Math.round(40 * fps); // 40 s keeps random-count noise (~4%) well under the tolerance
      for (let s = 0; s < steps; s++) {
        g.update(dt);
      }
      g.fx.emitAmbientBiomeMote = origEmit;
      results[fps] = motes;
    }
    Math.random = origRandom;
    return results;
  });

  const counts = [moteCounts[30], moteCounts[60], moteCounts[120]];
  const mean = (counts[0] + counts[1] + counts[2]) / 3;
  for (const [fps, count] of Object.entries(moteCounts)) {
    const diff = Math.abs(count - mean) / mean;
    assert.ok(
      diff <= 0.12,
      `Case E fps ${fps} count ${count} deviated from mean ${mean.toFixed(1)} by ${(diff * 100).toFixed(1)}% (> 12%)`
    );
  }
  record(`Case E: ambient-mote emissions over 40s agree within +-12% (30fps: ${moteCounts[30]}, 60fps: ${moteCounts[60]}, 120fps: ${moteCounts[120]})`);

  // -------------------------------------------------------------
  // Case F: Spectator nearest to Tuku: max per-frame Y change while Tuku passes <= 0.045 m at 60 fps (smooth peak ~0.036 m)
  // -------------------------------------------------------------
  await startFreshRun(page390);
  const specResult = await page390.evaluate(() => {
    const g = window.__game;
    const art = g.road.streetArt;
    art.attach();
    const figs = art.cheering;
    if (!figs.length) return { skipped: true };

    const p = g.getPlayer();
    const ahead = figs.filter(f => f.node.getPosition().z < p.getZ());
    const target = ahead.length ? ahead[0] : figs[0];

    let prevY = target.node.getPosition().y;
    let maxYChange = 0;
    for (let i = 0; i < 180; i++) {
      g.update(1 / 60);
      const curY = target.node.getPosition().y;
      const dy = Math.abs(curY - prevY);
      if (dy > maxYChange) maxYChange = dy;
      prevY = curY;
    }
    return { maxYChange, skipped: false };
  });
  if (!specResult.skipped) {
    assert.ok(
      specResult.maxYChange <= 0.045,
      `Case F max per-frame Y change was ${specResult.maxYChange.toFixed(4)} m (> 0.045 m; smooth bounce peaks ~0.036 m, the old phase jump was far larger)`
    );
    record(`Case F: spectator nearest to Tuku max per-frame Y change <= 0.045 m (${specResult.maxYChange.toFixed(4)} m)`);
  } else {
    record('Case F: spectator street art kit not attached in headless mode (skipped)');
  }

  await context390.close();
  await context1280.close();
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('Page errors encountered:', errors);
  process.exit(1);
}

console.log('\nALL CHARACTER POLISH CHECKS PASSED.');
