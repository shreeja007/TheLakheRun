// Regression checks for the 2026-11-20 QA fixes (reports/QA_REVIEW_2026-11-20.md).
// QA-01 a Pulu Kisi charge reused from the pool after a shield hit is visible and updated
// QA-02 a held (repeating) P key does not toggle pause again
// QA-03/08 Lakhey's materials return to opaque BLEND_NONE (3) after a fade, never BLEND_SUBTRACTIVE (0)
// QA-04 retry after a later biome does not play a Durbar entry chime on the first frame
// QA-05 retry keeps the coin/food seed of a seeded run
// QA-06 coin vertical alignment: jumping clears ground coins; running/sliding under U-arc requires jumping
// R2-02 a water splash does not leave later coin sparkles cyan (each particle has its own material)
// QA-09 Lakhey's fade reaches the batched (cloned) materials that are actually drawn
// Usage: UI_TEST_URL=http://127.0.0.1:4380 node scripts/test-qa-fixes.mjs

import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4197';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const record = (name) => console.log(`PASS ${name}`);

try {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  await page.goto(origin);
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  await page.waitForTimeout(2500); // let the GLB models load
  await page.evaluate(() => window.__pcApp.off('update'));

  const freshRun = () => page.evaluate(() => {
    const g = window.__game;
    if (g.getState() !== 'READY') g.reset();
    g.triggerAction('START', 'test');
    g.getObstacleManager().reset();
    g.getObstacleManager().nextSpawnZ = -1e6;
  });

  // QA-01
  await freshRun();
  const qa01 = await page.evaluate(() => {
    const g = window.__game; const om = g.getObstacleManager(); const p = g.getPlayer();
    // Take every pooled Pulu Kisi through a shield clear, recycle it, then start a charge.
    om.activatePuluCharge(p.getZ() - 40, 1);
    const first = om.getActiveObstacles().find(o => o.puluMode === 'CHARGE');
    if (!first) return { skipped: true };
    om.clearShieldHit(first);
    first.z = p.getZ() + 50; // behind the camera so the next update recycles it
    g.update(1 / 60);
    const pooled = !om.getActiveObstacles().includes(first);
    // Pop until the recycled one comes back (pool is LIFO, so it is next).
    om.activatePuluCharge(p.getZ() - 40, 1);
    const again = om.getActiveObstacles().find(o => o.puluMode === 'CHARGE');
    return { pooled, same: again === first, clearedByShield: again?.clearedByShield, enabled: again?.entity.enabled };
  });
  assert.ok(!qa01.skipped, 'a Pulu Kisi charge could be started');
  assert.equal(qa01.pooled, true, 'the shield-cleared Pulu Kisi was recycled');
  assert.equal(qa01.same, true, 'the recycled Pulu Kisi was reused');
  assert.equal(qa01.clearedByShield, false, 'reused charge is not flagged shield-cleared (would be invisible but solid)');
  assert.equal(qa01.enabled, true, 'reused charge entity is enabled');
  record('QA-01 a reused Pulu Kisi charge is visible and active after a shield hit');

  // QA-02
  await freshRun();
  await page.evaluate(() => document.getElementById('application-canvas')?.focus());
  await page.keyboard.down('KeyP');
  const afterFirst = await page.evaluate(() => window.__game.getState());
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', key: 'p', repeat: true, bubbles: true })));
  }
  const afterRepeats = await page.evaluate(() => window.__game.getState());
  await page.keyboard.up('KeyP');
  assert.equal(afterFirst, 'PAUSED', 'the first P press pauses');
  assert.equal(afterRepeats, 'PAUSED', 'repeated keydown events from a held P key do not resume');
  record('QA-02 a held P key pauses once and does not flicker');
  await page.evaluate(() => window.__game.triggerAction('PAUSE', 'test')); // resume

  // QA-03 / QA-08
  await freshRun();
  const qa08 = await page.evaluate(() => {
    const g = window.__game; const guardian = g.getGuardian();
    const mats = [...guardian.modelMaterials, ...guardian.fallbackMaterials];
    guardian.setVisualOpacity(0.4);
    const faded = mats.map(m => m.blendType);
    guardian.setVisualOpacity(1.0);
    const restored = mats.map(m => m.blendType);
    guardian.setVisualOpacity(0.4);
    guardian.reset(0);
    const afterReset = mats.map(m => ({ blend: m.blendType, opacity: m.opacity }));
    return { count: mats.length, faded, restored, afterReset };
  });
  assert.ok(qa08.count > 0, 'Lakhey has materials');
  assert.ok(qa08.faded.every(b => b === 2), 'faded materials use BLEND_NORMAL');
  assert.ok(qa08.restored.every(b => b === 3), `un-faded materials are opaque BLEND_NONE, got ${[...new Set(qa08.restored)]}`);
  assert.ok(qa08.afterReset.every(m => m.blend === 3 && m.opacity === 1), 'guardian reset restores opaque materials');
  record('QA-03/QA-08 Lakhey returns to opaque BLEND_NONE after a fade and after reset');

  // QA-09
  await freshRun();
  const qa09 = await page.evaluate(() => {
    const g = window.__game; const gu = g.getGuardian();
    const batches = (window.__pcApp.batcher._batchList || []).filter(b => b.batchGroupId === gu.batchGroupId && b.meshInstance);
    gu.setVisualOpacity(0.4, true);
    const faded = batches.map(b => [b.meshInstance.material.blendType, +b.meshInstance.material.opacity.toFixed(2)]);
    gu.setVisualOpacity(1.0, true);
    const opaque = batches.map(b => [b.meshInstance.material.blendType, +b.meshInstance.material.opacity.toFixed(2)]);
    return { groupId: gu.batchGroupId, count: batches.length, faded, opaque };
  });
  assert.ok(qa09.groupId !== undefined && qa09.count > 0, `Lakhey has drawn batches (group ${qa09.groupId}, ${qa09.count})`);
  assert.ok(qa09.faded.every(([b, o]) => b === 2 && o === 0.4), `drawn batch materials fade to 0.4: ${JSON.stringify(qa09.faded)}`);
  assert.ok(qa09.opaque.every(([b, o]) => b === 3 && o === 1), 'drawn batch materials return to opaque');
  record('QA-09 Lakhey fade reaches the batched materials on screen');

  // R2-02
  const r202 = await page.evaluate(() => {
    const fx = window.__game.fx;
    fx.reset();
    fx.emitWaterSplash(0, 0.5, -10);
    fx.emitCoinSparkle(0, 1, -12);
    const sparkles = fx.pool.filter(p => p.category === 'SPARKLE' && p.active);
    const shared = new Set(fx.pool.filter(p => p.category === 'SPARKLE').map(p => p.material)).size;
    const cyan = sparkles.filter(p => p.material.diffuse.r < 0.8 && p.material.diffuse.b > 0.9).length;
    const gold = sparkles.filter(p => p.material.diffuse.r > 0.95 && p.material.diffuse.b < 0.5).length;
    fx.reset();
    return { active: sparkles.length, shared, cyan, gold };
  });
  assert.ok(r202.shared > 1, `sparkle particles have their own materials (${r202.shared})`);
  assert.ok(r202.gold > 0 && r202.cyan > 0, `splash stays cyan and coin sparkles stay gold (gold ${r202.gold}, cyan ${r202.cyan})`);
  record('R2-02 coin sparkles stay gold after a water splash');

  // QA-04
  await freshRun();
  const qa04 = await page.evaluate(() => {
    const g = window.__game;
    let chimes = [];
    const orig = g.sound.playBiomeEntryFlourish.bind(g.sound);
    g.sound.playBiomeEntryFlourish = (type) => { chimes.push(type); };
    g.lastBiomeType = 'RIVER_CAUSEWAY'; // as if the last run died in a later biome
    g.setState('GAME_OVER');
    g.retry();
    chimes = [];
    for (let i = 0; i < 5; i++) g.update(1 / 60);
    g.sound.playBiomeEntryFlourish = orig;
    return chimes;
  });
  assert.deepEqual(qa04, [], 'no biome entry chime in the first frames of a retry');
  record('QA-04 retry does not play a false Durbar entry chime');

  // QA-05
  const qa05 = await page.evaluate(() => {
    const g = window.__game;
    g.reset(12345);
    const snap = () => ({ coins: g.collectibleManager.currentPrngState, food: g.blessingManager.currentPrngState });
    const afterReset = snap();
    g.triggerAction('START', 'test');
    g.setState('GAME_OVER');
    g.retry();
    const afterRetry = snap();
    return { afterReset, afterRetry };
  });
  assert.deepEqual(qa05.afterRetry, qa05.afterReset, 'retry restores the same coin and food PRNG state as the seeded reset');
  record('QA-05 retry keeps the seeded coin/food layout');

  // QA-06 Coin vertical isolation (ground coins vs jump, and U-shape vault arc vs straight run)
  const qa06 = await page.evaluate(() => {
    const out = {};
    for (const fps of [60, 30]) {
      const dt = 1 / fps;
      const runIsolated = (setupFn) => {
        const g = window.__game;
        const p = g.getPlayer();
        const om = g.getObstacleManager();
        const cm = g.getCollectibleManager();
        g.reset(777);
        g.triggerAction('START', 'test');
        om.reset(777);
        om.nextSpawnZ = -1e6;
        cm.reset(777);
        cm.nextSpawnZ = -1e6;
        for (let i = 0; i < fps * 2; i++) g.update(dt);
        om.reset(777);
        om.nextSpawnZ = -1e6;
        cm.reset(777);
        cm.nextSpawnZ = -1e6;
        const startCoins = g.getScoreManager().getCoins();
        setupFn(g, p, cm);
        const steps = Math.round(fps * 1.1);
        for (let i = 0; i < steps; i++) g.update(dt);
        return g.getScoreManager().getCoins() - startCoins;
      };

      out[`fps${fps}`] = {
        groundRun: runIsolated((g, p, cm) => {
          cm.spawnGroundTrail(0, p.getZ() - 4.0, 4);
        }),
        jumpOverGround: runIsolated((g, p, cm) => {
          cm.spawnGroundTrail(0, p.getZ() - 3.6, 1);
          g.triggerAction('JUMP', 'test');
        }),
        groundUnderVaultArc: runIsolated((g, p, cm) => {
          cm.spawnVaultArc(0, p.getZ() - 5.0);
        }),
        jumpThroughVaultArc: runIsolated((g, p, cm) => {
          cm.spawnVaultArc(0, p.getZ() - 3.6);
          g.triggerAction('JUMP', 'test');
        }),
        slideOverGround: runIsolated((g, p, cm) => {
          cm.spawnGroundTrail(0, p.getZ() - 3.0, 3);
          g.triggerAction('SLIDE', 'test');
        }),
        slideUnderVaultArc: runIsolated((g, p, cm) => {
          cm.spawnVaultArc(0, p.getZ() - 4.5);
          g.triggerAction('SLIDE', 'test');
        }),
      };
    }
    return out;
  });
  for (const fpsKey of ['fps60', 'fps30']) {
    const r = qa06[fpsKey];
    assert.equal(r.groundRun, 4, `${fpsKey}: running straight collects all 4 ground coins (got ${r.groundRun})`);
    assert.equal(r.jumpOverGround, 0, `${fpsKey}: jumping over ground coin collects 0 coins (got ${r.jumpOverGround})`);
    assert.equal(r.groundUnderVaultArc, 0, `${fpsKey}: running straight under U-arc collects 0 coins (got ${r.groundUnderVaultArc})`);
    assert.equal(r.jumpThroughVaultArc, 5, `${fpsKey}: jumping through U-arc collects all 5 coins (got ${r.jumpThroughVaultArc})`);
    assert.equal(r.slideOverGround, 3, `${fpsKey}: sliding along ground collects all 3 ground coins (got ${r.slideOverGround})`);
    assert.equal(r.slideUnderVaultArc, 0, `${fpsKey}: sliding under U-arc collects 0 coins (got ${r.slideUnderVaultArc})`);
  }
  record('QA-06 ground coins stay untouched when jumping and U-arc coins require jumping at 30/60fps');

  assert.deepEqual(errors, [], `no page errors: ${errors.join(' | ')}`);
  record('No page errors');
} finally {
  await browser.close();
}
