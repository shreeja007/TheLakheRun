// T056: production-engine contacts, frame telemetry and before/after review strips.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const baseline = process.env.SHIELD_BASELINE === '1';
const phase = baseline ? 'before' : 'after';
const directory = resolve(process.env.SHIELD_EVIDENCE_DIR || `reports/evidence/T056/${phase}`);
mkdirSync(directory, { recursive: true });
const types = ['LOW_BARRIER', 'TALL_BLOCK', 'ROLLING_MATKA', 'OVERHEAD_BEAM',
  'GHAT_STEPS', 'BRIDGE_ROPE', 'PRAYER_FLAG_GALE', 'SLIDING_GATE', 'PULU_KISI_CROSSING'];
const modes = ['standing', 'lane-change', 'jump', 'slide'];
const errors = [], cases = [], checks = [], lifecycle = [], frameRates = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 },
  isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
function check(name, fn) {
  try { fn(); checks.push({ name, passed: true }); }
  catch (error) { checks.push({ name, passed: false, error: error.message }); }
}

try {
  await page.addInitScript(() => {
    localStorage.setItem('lakhey-run.controls.v1', 'seen');
    // Reproducible grace-period flash/shake samples without changing the game bundle.
    let seed = 56;
    Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  });
  await page.goto(process.env.UI_TEST_URL || 'http://127.0.0.1:4190');
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  await page.evaluate(() => { window.__pcApp.off('update'); window.__pcApp.autoRender = false; });
  await page.waitForFunction(() => Boolean(window.__pcApp.root.findByName('Tuku_3D_Blockout')));
  await page.click('#btn-play');
  await page.evaluate(() => {
    const g = window.__game, p = g.getPlayer(), m = g.getObstacleManager();
    const dt = 1 / 60;
    window.prepareShieldCase = (type, mode, withObstacle = true, fps = 60) => {
      const step = 1 / fps;
      g.retry();
      // Retry deliberately preserves stride phase; align it for paired pose comparisons.
      p.strideTime = 0; p.lastStepPhase = 0;
      m.reset(56); m.nextSpawnZ = -1e6;
      g.getCollectibleManager().reset(); g.getCollectibleManager().nextSpawnZ = -1e6;
      g.getBlessingManager().reset(); g.getBlessingManager().nextSpawnZ = -1e6;
      for (let i = 0; i < 120; i++) g.update(dt);
      m.reset(56); m.nextSpawnZ = -1e6;
      // Use the actual collectedShield path, rather than toggling internal shield flags.
      g.getBlessingManager().spawnBlessing('SEL_ROTI_SHIELD', 0, p.getZ() - 0.1, 0.75);
      g.update(dt);
      if (!g.isPrasadShieldActive()) throw new Error('Shield pickup failed');
      if (mode === 'lane-change') { p.moveRight(0); g.update(dt); }
      if (mode === 'jump') {
        p.jump(0);
        // Low props are hit on descent; tall props are hit near the apex.
        const low = ['LOW_BARRIER', 'ROLLING_MATKA', 'GHAT_STEPS'].includes(type);
        for (let i = 0; i < (low ? 36 : 18); i++) g.update(dt);
      }
      if (mode === 'slide') { p.slide(0); for (let i = 0; i < 18; i++) g.update(dt); }
      let obstacle;
      if (withObstacle) {
        const z = p.getZ() - 0.3;
        if (type === 'SLIDING_GATE') {
          m.activateSlidingGate(0, z, 0);
          // Contact at the real gate's mid-travel phase, with its normal velocity/bounds.
          m.getActiveObstacles().at(-1).slidePhase = 0.325 * Math.PI * 2;
          m.update(0, p.getZ(), p.getSpeed());
        }
        else if (type === 'PULU_KISI_CROSSING') {
          m.activatePuluKisi(z, 1);
          const o = m.getActiveObstacles().at(-1);
          o.puluIsDashing = true; o.puluAnimTime = 1.5;
          m.update(0, p.getZ(), p.getSpeed()); // actual crossing midpoint, real bounds
        } else m.activateStandardObstacle(type, 0, z);
        obstacle = m.getActiveObstacles().at(-1);
        if (!obstacle || obstacle.type !== type) throw new Error(`Spawn failed: ${type}`);
      }
      window.shieldCase = { type, mode, obstacle, step, frame: -1 };
      return window.sampleShieldFrame();
    };
    const vec = v => [v.x, v.y, v.z];
    window.sampleShieldFrame = () => {
      const c = window.shieldCase, o = c.obstacle;
      const position = o?.entity.getPosition();
      return { frame: c.frame, time: c.frame * c.step,
        x: p.getX(), y: p.getY(), z: p.getZ(), speed: p.getSpeed(),
        lane: p.getTelemetry().lane, targetLane: p.getTelemetry().targetLane,
        state: g.getState(), jump: p.isJumping, slide: p.isSliding, dodge: p.isDodge(),
        stumble: p.isStumbling, flash: p.collisionFlashTimer, grace: g.getShieldGraceTimer(),
        shield: g.isPrasadShieldActive(), hitstop: g.hitstopTimer, timeScale: g.timeScale,
        entityAngles: vec(p.entity.getEulerAngles()),
        joints: Object.fromEntries(['leftLegNode', 'rightLegNode', 'leftArmNode', 'torsoNode', 'headNode']
          .map(key => [key, vec(p[key].getLocalEulerAngles())])),
        camera: vec(p.cameraEntity.getPosition()),
        obstacle: o ? { enabled: o.entity.enabled, y: position.y,
          active: m.getActiveObstacles().includes(o), contact: o.hasTriggeredCollision,
          broken: o.flagBreakTime !== undefined, skillChecked: o.hasTriggeredSkillCheck,
          bounds: { ...o.bounds }, guideEnabled: o.guideTrackEntity?.enabled ?? false } : null };
    };
    window.stepShieldFrame = () => {
      g.update(window.shieldCase.step); window.shieldCase.frame++;
      return window.sampleShieldFrame();
    };
    window.captureShieldFrame = () => {
      window.__pcApp.batcher.updateAll(); window.__pcApp.render();
    };
  });

  // Each contact records 2.5 seconds at 60 Hz; controls establish normal movement/pose.
  for (const type of types) for (const mode of modes) {
    const reference = await page.evaluate(({ type, mode }) => {
      const frames = [window.prepareShieldCase(type, mode, false)];
      for (let i = 0; i <= 150; i++) frames.push(window.stepShieldFrame());
      return frames;
    }, { type, mode });
    const frames = await page.evaluate(({ type, mode }) => {
      const frames = [window.prepareShieldCase(type, mode)];
      for (let i = 0; i <= 150; i++) frames.push(window.stepShieldFrame());
      return frames;
    }, { type, mode });
    const contactIndex = frames.findIndex(s => s.obstacle?.contact || !s.shield);
    const absorbed = frames.some(s => !s.shield);
    const passUnder = mode === 'slide' && ['OVERHEAD_BEAM', 'BRIDGE_ROPE', 'PRAYER_FLAG_GALE'].includes(type);
    const soft = type === 'PRAYER_FLAG_GALE' && !passUnder;
    const contact = frames[contactIndex];
    const post = frames.slice(Math.max(1, contactIndex));
    const lastStumble = post.filter(s => s.stumble).at(-1)?.time ?? -1;
    const ratios = frames.slice(1).map((s, i) => Math.abs(s.z - frames[i].z) / (s.speed / 60));
    const metrics = { absorbed, passUnder, soft, contactTime: contact?.time,
      lastStumble, minForwardRatio: Math.min(...ratios), maxForwardRatio: Math.max(...ratios),
      maxXDeviation: Math.max(...frames.map((s, i) => Math.abs(s.x - reference[i].x))),
      maxZDeviation: Math.max(...frames.map((s, i) => Math.abs(s.z - reference[i].z))),
      maxCameraStep: Math.max(...frames.slice(1).map((s, i) => Math.hypot(...s.camera.map((v, j) => v - frames[i].camera[j])))) };
    const label = `${type}/${mode}`;
    check(`${label}: contact classification`, () => {
      assert.equal(absorbed, !passUnder && !soft);
      assert.equal(contactIndex >= 0, !passUnder);
    });
    if (absorbed) {
      check(`${label}: running at 1.5s, shield spent, grace expired`, () => {
        const s = post.find(s => s.time >= contact.time + 1.5 - 1e-8);
        assert.equal(s.state, 'RUNNING'); assert.equal(s.shield, false); assert.ok(s.grace <= 0);
      });
      check(`${label}: obstacle cleared immediately`, () => {
        assert.ok(!contact.obstacle.enabled || contact.obstacle.y < -100 || !contact.obstacle.active);
        assert.equal(contact.obstacle.guideEnabled, false);
      });
      check(`${label}: continuous x/z and normal pace`, () => {
        assert.ok(metrics.minForwardRatio >= 0.99, `minimum pace ${metrics.minForwardRatio}`);
        assert.ok(metrics.maxForwardRatio <= 1.5);
        for (let i = 1; i < frames.length; i++) {
          const dx = Math.abs(frames[i].x - frames[i - 1].x);
          const normalDx = Math.abs(reference[i].x - reference[i - 1].x);
          assert.ok(dx <= Math.max(normalDx * 1.5, 1e-7), `lateral step ${dx} > normal ${normalDx}`);
        }
      });
      check(`${label}: action finishes and run pose restored within 0.4s`, () => {
        for (let i = contactIndex; i < frames.length; i++) {
          const s = frames[i], r = reference[i];
          assert.equal(s.jump, r.jump); assert.equal(s.slide, r.slide); assert.equal(s.dodge, r.dodge);
          assert.equal(s.targetLane, r.targetLane); assert.equal(s.stumble, false);
          assert.ok(Math.abs(s.y - r.y) < 1e-6);
          assert.deepEqual(s.joints, r.joints);
        }
        const s = post.find(s => s.time >= contact.time + 0.4 - 1e-8);
        assert.equal(s.jump || s.slide || s.dodge || s.stumble, false);
        assert.equal(frames.at(-1).lane, mode === 'lane-change' ? 1 : 0);
      });
      check(`${label}: no repeat hit in 2.5s`, () => {
        assert.ok(post.every(s => s.state === 'RUNNING'));
      });
      // Replay to exactly +2s, then introduce an ordinary new hazard in the final lane.
      const second = await page.evaluate(({ type, mode }) => {
        window.prepareShieldCase(type, mode);
        for (let i = 0; i <= 120; i++) window.stepShieldFrame();
        const g = window.__game, p = g.getPlayer();
        const before = { shield: g.isPrasadShieldActive(), grace: g.getShieldGraceTimer() };
        g.getObstacleManager().activateStandardObstacle('TALL_BLOCK', p.getTelemetry().targetLane, p.getZ() - 0.3);
        g.update(1 / 60);
        return { before, state: g.getState(), cause: g.pendingGameOverData?.obstacleType };
      }, { type, mode });
      check(`${label}: new unshielded hazard at +2s catches`, () => {
        assert.equal(second.before.shield, false); assert.ok(second.before.grace <= 0);
        assert.equal(second.state, 'CAUGHT'); assert.equal(second.cause, 'TALL_BLOCK');
      });
    } else {
      check(`${label}: existing duck/soft-flag rules preserved`, () => {
        assert.ok(frames.every(s => s.state === 'RUNNING' && s.shield));
        if (soft) assert.equal(contact.obstacle.broken, true);
      });
    }
    cases.push({ type, mode, metrics, frames, reference });
    console.log(`${label}: ${absorbed ? 'shield hit' : soft ? 'soft flag' : 'cleared underneath'}; stumble=${lastStumble.toFixed(3)}s, min pace=${metrics.minForwardRatio.toFixed(3)}`);
  }

  if (!baseline) {
    // A cleared moving prop must stay hidden, then return as a solid, visible pooled obstacle.
    for (const type of types.filter(t => t !== 'PRAYER_FLAG_GALE')) {
      const result = await page.evaluate(type => {
        window.prepareShieldCase(type, 'standing');
        const c = window.shieldCase, o = c.obstacle;
        const g = window.__game, p = g.getPlayer(), m = g.getObstacleManager();
        const guardianBefore = g.getGuardian().getTargetFollowDistance();
        window.stepShieldFrame();
        const graceAtContact = g.getShieldGraceTimer();
        const guardianAfter = g.getGuardian().getTargetFollowDistance();
        const hidden = [];
        for (let i = 0; i < 30; i++) hidden.push(window.stepShieldFrame().obstacle);
        m.reset(56); m.nextSpawnZ = -1e6;
        window.prepareShieldCase(type, 'standing');
        const reused = window.shieldCase.obstacle;
        const restored = { same: o === reused, enabled: reused.entity.enabled,
          y: reused.entity.getPosition().y, cleared: reused.clearedByShield,
          contact: reused.hasTriggeredCollision, skill: reused.hasTriggeredSkillCheck };
        g.activatePrasadShield();
        // Spend the newly picked shield, then reset/reuse the actual prop once grace is over.
        window.stepShieldFrame();
        for (let i = 0; i < 90; i++) g.update(1 / 60);
        m.reset(56); m.nextSpawnZ = -1e6;
        if (type === 'SLIDING_GATE') {
          m.activateSlidingGate(0, p.getZ() - 0.3, 0);
          m.getActiveObstacles().at(-1).slidePhase = 0.325 * Math.PI * 2;
          m.update(0, p.getZ(), p.getSpeed());
        } else if (type === 'PULU_KISI_CROSSING') {
          m.activatePuluKisi(p.getZ() - 0.3, 1);
          const crossing = m.getActiveObstacles().at(-1);
          crossing.puluIsDashing = true; crossing.puluAnimTime = 1.5;
          m.update(0, p.getZ(), p.getSpeed());
        } else m.activateStandardObstacle(type, 0, p.getZ() - 0.3);
        g.update(1 / 60);
        return { type, hidden, restored, graceAtContact, guardianBefore, guardianAfter,
          unshieldedReuseState: g.getState(), cause: g.pendingGameOverData?.obstacleType,
          unshieldedReuseCallout: g.getActiveSkillCallout()?.type };
      }, type);
      lifecycle.push(result);
      const isRollingPot = type === 'ROLLING_MATKA';
      check(`${type}: hidden until recycle, pool restored and unshielded reuse ${isRollingPot ? 'bursts' : 'catches'}`, () => {
        assert.ok(result.hidden.every(o => !o.enabled || o.y < -100 || !o.active));
        assert.equal(result.restored.same, true); assert.equal(result.restored.enabled, true);
        assert.equal(result.restored.y, 0); assert.equal(result.restored.cleared, false);
        assert.equal(result.restored.contact, false); assert.equal(result.restored.skill, false);
        if (isRollingPot) {
          assert.equal(result.unshieldedReuseState, 'RUNNING');
          assert.equal(result.unshieldedReuseCallout, 'POT_SMASHED');
        } else {
          assert.equal(result.unshieldedReuseState, 'CAUGHT'); assert.equal(result.cause, type);
        }
        assert.equal(result.graceAtContact, 1.2);
        assert.equal(result.guardianAfter, Math.min(4.8, result.guardianBefore + 1.4));
      });
    }
    const grace = await page.evaluate(() => {
      window.prepareShieldCase('TALL_BLOCK', 'standing');
      window.stepShieldFrame();
      const g = window.__game, p = g.getPlayer(), m = g.getObstacleManager();
      m.activateStandardObstacle('TALL_BLOCK', 0, p.getZ() - 0.3);
      const next = m.getActiveObstacles().at(-1), first = window.shieldCase.obstacle;
      const separateBefore = next.entity.enabled && next !== first && !first.entity.enabled;
      g.update(1 / 60);
      return { separateBefore, nextCleared: !next.entity.enabled, state: g.getState(),
        shield: g.isPrasadShieldActive(), grace: g.getShieldGraceTimer() };
    });
    check('Grace clears only the next contacted hazard while preserving immunity', () => {
      assert.equal(grace.separateBefore, true); assert.equal(grace.nextCleared, true);
      assert.equal(grace.state, 'RUNNING'); assert.equal(grace.shield, false);
      assert.ok(grace.grace > 1.1 && grace.grace < 1.2);
    });
    for (const fps of [24, 30, 120]) for (const type of ['TALL_BLOCK', 'PULU_KISI_CROSSING']) {
      const result = await page.evaluate(({ fps, type }) => {
        window.prepareShieldCase(type, 'standing', true, fps);
        const frames = [window.sampleShieldFrame()];
        for (let i = 0; i <= Math.ceil(2.5 * fps); i++) frames.push(window.stepShieldFrame());
        return { fps, type, frames };
      }, { fps, type });
      frameRates.push(result);
      check(`${type} at ${fps}fps: normal pace, pose and no repeat hit`, () => {
        assert.ok(result.frames.slice(1).every(s => s.state === 'RUNNING' && !s.shield && !s.stumble));
        for (let i = 1; i < result.frames.length; i++) {
          const s = result.frames[i], before = result.frames[i - 1];
          const ratio = Math.abs(s.z - before.z) / (s.speed / fps);
          assert.ok(ratio > 0.99 && ratio < 1.5);
        }
      });
    }
  }

  // Worst baseline: a solid tall crate masks the model while a permanent stumble replaces running.
  // Eleven JPEG tiles per phase, 100 ms apart; HTML provides a reviewable screenshot strip.
  await page.evaluate(() => window.prepareShieldCase('TALL_BLOCK', 'standing'));
  for (let tile = 0; tile <= 10; tile++) {
    await page.evaluate(count => {
      for (let i = 0; i < count; i++) window.stepShieldFrame();
      window.captureShieldFrame();
    }, tile === 0 ? 1 : 6);
    await page.screenshot({ path: resolve(directory, `strip-${String(tile).padStart(2, '0')}.jpg`),
      type: 'jpeg', quality: 70, scale: 'css' });
  }
  const stripHtml = `<!doctype html><meta charset="utf-8"><title>T056 ${phase}: TALL_BLOCK shield contact</title><style>body{background:#171717;color:white;font:16px sans-serif}main{display:flex;gap:8px}figure{margin:0}img{width:195px}figcaption{text-align:center}</style><h1>T056 ${phase}: shield contact, 0–1 seconds</h1><main>${Array.from({ length: 11 }, (_, i) => `<figure><img src="strip-${String(i).padStart(2, '0')}.jpg"><figcaption>+${i * 100} ms</figcaption></figure>`).join('')}</main>`;
  writeFileSync(resolve(directory, 'strip.html'), stripHtml);
  const sheet = await context.newPage();
  await sheet.setViewportSize({ width: 2250, height: 540 });
  await sheet.setContent(stripHtml.replace(/src="(strip-\d+.jpg)"/g, (_, file) =>
    `src="data:image/jpeg;base64,${readFileSync(resolve(directory, file)).toString('base64')}"`));
  await sheet.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
  await sheet.screenshot({ path: resolve(directory, 'strip.jpg'), type: 'jpeg', quality: 70 });
  await sheet.close();
  check('No browser errors', () => assert.deepEqual(errors, []));
} finally {
  writeFileSync(resolve(directory, 'frames.json.gz'), gzipSync(JSON.stringify({ phase,
    browser: browser.version(), viewport: [390, 844], cases, lifecycle, frameRates, errors })));
  writeFileSync(resolve(directory, 'summary.json'), JSON.stringify({ phase,
    scenarios: cases.length, checks, metrics: cases.map(({ type, mode, metrics }) => ({ type, mode, ...metrics })), errors }, null, 2));
  await browser.close();
}
const failed = checks.filter(c => !c.passed);
console.log(`${checks.length - failed.length}/${checks.length} shield checks passed (${cases.length} scenarios).`);
for (const c of failed) console.error(`FAIL ${c.name}: ${c.error}`);
if (failed.length && !baseline) process.exitCode = 1;
