import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, devices } from 'playwright';

assert.ok(process.env.UI_TEST_URL, 'Set UI_TEST_URL to the running preview.');
const evidenceDir = process.env.EVIDENCE_DIR;
const viewport = { width: 390, height: 844 };
const evidenceFrames = [54, 120, 156, 210];
const styles = ['FLY_SIDE', 'STAND_STUN_CATCH', 'LAUNCH_UP_CATCH', 'BARREL_ROLL_CATCH'];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function startCatch(page, lane, style) {
  return page.evaluate(({ lane, style }) => {
    const game = window.__game;
    const player = game.getPlayer();
    game.reset(42);
    game.retry();
    game.getObstacleManager().nextSpawnZ = -1e6;
    for (let i = 0; i < 60; i++) game.update(1 / 60);
    player.snapToLane(lane);
    player.teleportZ(-100);
    for (let i = 0; i < 30; i++) game.update(1 / 60);
    game.forcedPuluClashStyle = style;
    game.catchRunner(game.getRunDistance(), 'PULU_KISI_CROSSING', lane, { puluMode: 'CROSS' });
    return player.constructor.GROUND_Y;
  }, { lane, style });
}

async function sampleFrames(page, count, advance = true) {
  return page.evaluate(({ count, advance }) => {
    const game = window.__game;
    const player = game.getPlayer();
    const guardian = game.getGuardian();
    const frames = [];
    for (let i = 0; i < count; i++) {
      if (advance && game.getState() !== 'CAUGHT') break;
      if (advance) game.update(1 / 60);
      const camera = player.cameraEntity.camera;
      // The synchronous steps above don't reach PlayCanvas's prerender hook.
      camera.camera._viewMatDirty = true;
      const tuku = player.entity.getPosition();
      const screen = camera.worldToScreen(tuku);
      const guardianEntity = guardian.getEntity();
      const lakhey = guardianEntity.getPosition();
      const screenHead = camera.worldToScreen(player.headNode?.getPosition() ?? tuku);
      const guardianHead = camera.worldToScreen(
        (guardian.headNode ?? guardianEntity.findByName('MaskPlaceholder')).getPosition(),
      );
      const cameraPosition = player.cameraEntity.getPosition();
      frames.push({
        x: tuku.x, y: tuku.y, z: tuku.z, gx: lakhey.x, gy: lakhey.y, gz: lakhey.z, meter: guardian.getFollowDistance(),
        cameraX: cameraPosition.x, cameraZ: cameraPosition.z,
        screenX: screen.x, screenY: screen.y, depth: screen.z,
        screenHead: [screenHead.x, screenHead.y, screenHead.z],
        guardianHead: [guardianHead.x, guardianHead.y, guardianHead.z],
        state: game.getState(),
      });
    }
    return frames;
  }, { count, advance });
}

try {
  const page = await browser.newPage({ ...devices['Pixel 5'], viewport, serviceWorkers: 'block' });
  await page.goto(process.env.UI_TEST_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  if (evidenceDir) {
    await page.waitForFunction(() => {
      const game = window.__game;
      return game.road.streetArt.attached && game.getPlayer().modelRoot && game.getGuardian().modelRoot;
    });
  }
  await page.evaluate(() => window.__pcApp.off('update'));
  const onScreen = ([x, y, z]) => z > 0 && x >= 0 && x <= viewport.width && y >= 0 && y <= viewport.height;

  for (const lane of [-1, 0, 1]) {
    const groundY = await startCatch(page, lane, styles[0]);
    const frames = await sampleFrames(page, 1, false);
    let stepped = 0;
    const capture = lane === -1 && evidenceDir;
    for (const target of capture ? [...evidenceFrames, 240] : [240]) {
      const batch = await sampleFrames(page, target - stepped);
      frames.push(...batch);
      stepped += batch.length;
      if (capture && evidenceFrames.includes(target) && stepped === target && frames.at(-1).state === 'CAUGHT') {
        mkdirSync(evidenceDir, { recursive: true });
        await page.evaluate(() => window.__pcApp.render());
        await page.screenshot({ path: resolve(evidenceDir, `pulu-catch-${(target / 60).toFixed(1)}s.png`), scale: 'css' });
      }
    }
    const label = `lane ${lane}`;
    const last = frames.at(-1);
    const duration = (frames.length - 1) / 60;
    assert.equal(last.state, 'GAME_OVER', label);
    assert.ok(duration >= 3.4 && duration <= 3.8, `${label} duration ${duration}s`);
    const apex = Math.max(...frames.map(frame => frame.y));
    assert.ok(apex - groundY >= 3.7, `${label} apex ${apex - groundY}m`);
    const landed = frames.findIndex((frame, i) => i > 60 && frame.y <= groundY - 0.4);
    assert.ok(landed >= 90 && landed <= 144, `${label} landed at ${landed / 60}s`);
    const landing = frames[landed];
    assert.ok(Math.hypot(landing.gx - landing.x, landing.gz - landing.z) >= 1.45, `${label} landing clearance`);
    assert.ok(last.y >= 1.3 && Math.hypot(last.gx - last.x, last.gz - last.z) <= 0.8, `${label} final hold`);
    assert.ok(last.gz < last.z, `${label} Lakhey holds Tuku on the camera side`);
    for (const [i, frame] of frames.entries()) {
      const prev = frames[i - 1];
      const seconds = i / 60;
      if (seconds >= 1.65 && seconds <= 2.2) {
        assert.ok(Math.hypot(frame.gx - prev.gx, frame.gy - prev.gy, frame.gz - prev.gz) < 0.02,
          `${label} Lakhey moves during the wait at frame ${i}`);
        assert.ok(Math.hypot(frame.gx - frame.x, frame.gz - frame.z) >= 1.45,
          `${label} Lakhey crowds Tuku during the wait at frame ${i}`);
        assert.ok(onScreen(frame.guardianHead), `${label} Lakhey leaves the screen during the wait at frame ${i}`);
      }
      if (prev) {
        assert.ok(Math.hypot(frame.x - prev.x, frame.y - prev.y, frame.z - prev.z) <= 0.4, `${label} Tuku jumps at frame ${i}`);
      }
      assert.ok(frame.cameraZ > frame.z, `${label} camera passes Tuku at frame ${i}`);
      if (i === 0) continue;
      assert.ok(Math.abs(frame.cameraX) <= 3.05, `${label} camera leaves the street at frame ${i}`);
      assert.ok(frame.meter >= 0, `${label} distance meter reads ${frame.meter.toFixed(1)}m at frame ${i}`);
      assert.ok(onScreen([frame.screenX, frame.screenY, frame.depth]) && onScreen(frame.screenHead),
        `${label} Tuku leaves the screen at frame ${i}`);
      if (i >= 171) assert.ok(onScreen(frame.guardianHead), `${label} Lakhey leaves the screen during the lift at frame ${i}`);
    }
    const retryYaw = await page.evaluate(() => {
      const game = window.__game;
      game.retry();
      return game.getGuardian().getEntity().getEulerAngles().y;
    });
    assert.ok(Math.abs(retryYaw) < 0.001, `${label} Lakhey retains his catch yaw after retry: ${retryYaw}°`);
    console.log(`PASS ${label} ${duration.toFixed(2)}s, ${(apex - groundY).toFixed(2)}m apex, landing at ${(landed / 60).toFixed(2)}s`);
  }

  for (const style of styles.slice(1)) {
    await startCatch(page, 0, style);
    const frames = await sampleFrames(page, 180);
    assert.equal(frames.at(-1)?.state, 'GAME_OVER', style);
    assert.ok(Math.abs(frames.length / 60 - 2.6) <= 1 / 60 + 1e-8, `${style} duration ${frames.length / 60}s`);
    console.log(`PASS ${style} still takes 2.6s`);
  }
} finally {
  await browser.close();
}
