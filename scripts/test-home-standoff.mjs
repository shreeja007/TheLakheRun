// T057: production rigs, projected mesh bounds and deterministic simulation time.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4190';
const directory = resolve(process.env.HOME_EVIDENCE_DIR || 'reports/evidence/T057');
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const checks = [], errors = [];
const record = (name, details) => { checks.push({ name, details }); console.log(`PASS ${name}`); };
const near = (a, b, tolerance = 0.0001) => {
  assert.equal(a.length, b.length);
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < tolerance, `${i}: ${v} vs ${b[i]}`));
};
async function step(page, seconds, fps = 60) {
  await page.evaluate(({ seconds, fps }) => {
    for (let i = 0; i < Math.round(seconds * fps); i++) window.__game.update(1 / fps);
  }, { seconds, fps });
}
async function shot(page, name) {
  await page.evaluate(() => new Promise(resolve => {
    window.__pcApp.once('postrender', () => requestAnimationFrame(resolve));
    window.__pcApp.renderNextFrame = true;
  }));
  await page.screenshot({ path: resolve(directory, `${name}.jpg`), type: 'jpeg', quality: 70, scale: 'css' });
}
try {
  for (const [width, height] of [[390, 844], [844, 390], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1,
      hasTouch: width !== 1280, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
    await page.goto(origin);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => window.__pcApp.off('update'));
    await page.waitForFunction(() => window.__game.getPlayer().modelRoot && window.__game.getGuardian().modelRoot);
    await page.evaluate(() => {
      const g = window.__game;
      window.homeReset = () => { g.reset(); g.update(0); };
      window.homePose = () => [g.getPlayer(), g.getGuardian()].flatMap(c => {
        const nodes = [c.entity, c.headNode, c.leftArmNode, c.rightArmNode,
          c.leftKneeNode, c.rightKneeNode, c.torsoNode];
        return nodes.flatMap(n => {
          const p = n.getLocalPosition(), q = n.getLocalRotation();
          return [p.x, p.y, p.z, q.x, q.y, q.z, q.w];
        });
      });
      window.homeBoxes = () => {
        const camera = window.__pcApp.root.findByName('MainCamera').camera;
        const card = document.querySelector('#ready-banner').getBoundingClientRect();
        return { card: { left: card.left, right: card.right, top: card.top, bottom: card.bottom },
          characters: [g.getPlayer(), g.getGuardian()].map(c => {
            const points = [];
            for (const r of c.modelRoot.findComponents('render')) for (const mi of r.meshInstances) {
              const bounds = mi.mesh.aabb, matrix = mi.node.getWorldTransform();
              for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
                const v = c.entity.getPosition().clone().set(bounds.center.x + x * bounds.halfExtents.x,
                  bounds.center.y + y * bounds.halfExtents.y, bounds.center.z + z * bounds.halfExtents.z);
                matrix.transformPoint(v, v);
                points.push(camera.worldToScreen(v));
              }
            }
            return { name: c.entity.name, left: Math.min(...points.map(p => p.x)),
              right: Math.max(...points.map(p => p.x)), top: Math.min(...points.map(p => p.y)),
              bottom: Math.max(...points.map(p => p.y)), depth: Math.min(...points.map(p => p.z)) };
          }) };
      };
      window.homeReset();
    });
    const initial = await page.evaluate(() => window.homePose());
    const samples = [];
    let animated;
    for (let i = 0; i <= 40; i++) {
      const boxes = await page.evaluate(() => window.homeBoxes());
      samples.push(boxes);
      if (i === 0) await shot(page, `home-${width}x${height}`);
      for (const box of boxes.characters) {
        assert.ok(box.depth > 0 && box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height,
          `A viewport ${width}: ${JSON.stringify(boxes)}`);
        const c = boxes.card;
        assert.ok(box.right < c.left || box.left > c.right || box.bottom < c.top || box.top > c.bottom,
          `A card ${width}: ${JSON.stringify(boxes)}`);
      }
      if (width === 390 && [0, 2, 5].includes(i)) {
        await shot(page, `idle-${i === 0 ? 'ready' : i === 2 ? 'call' : 'answer'}`);
      }
      if (i === 6) animated = await page.evaluate(() => window.homePose());
      if (i < 40) await step(page, .5);
    }
    record(`A full rigs clear of card throughout 20s ${width}x${height}`, samples);
    for (const offset of [0, initial.length / 2]) {
      assert.ok(animated.slice(offset, offset + initial.length / 2).some((v, i) => Math.abs(v - initial[offset + i]) > .02));
    }
    await page.evaluate(() => window.homeReset());
    await step(page, 3.2);
    near(initial, await page.evaluate(() => window.homePose()));
    await step(page, 16); // Six full loops total; bounded and back at the same pose.
    near(initial, await page.evaluate(() => window.homePose()));
    record(`B active / periodic / no drift ${width}`);
    assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).count(), 1);
    assert.equal(await page.locator('#btn-play').isVisible(), true);
    assert.equal(await page.locator('.controls-overlay').isVisible(), false);
    record(`E single Play / no home bottom controls ${width}`);
    if (width === 390) {
      const poses = [];
      for (const fps of [30, 60]) {
        await page.evaluate(() => window.homeReset()); await step(page, 2, fps);
        poses.push(await page.evaluate(() => window.homePose()));
      }
      near(...poses); record('F identical idle at 2s / 30 vs 60 fps');
      await page.evaluate(() => window.homeReset()); await step(page, .8);
      const full = await page.evaluate(() => window.homePose());
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.evaluate(() => window.homeReset()); await step(page, .8);
      const gentle = await page.evaluate(() => window.homePose());
      for (const offset of [0, initial.length / 2]) {
        const amplitude = pose => Math.max(...pose.slice(offset, offset + initial.length / 2).map((v, i) => Math.abs(v - initial[offset + i])));
        assert.ok(amplitude(gentle) < amplitude(full));
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const beforeHidden = await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        return window.homePose();
      });
      await step(page, 3);
      near(beforeHidden, await page.evaluate(() => window.homePose()));
      await page.evaluate(() => delete document.hidden);
      record('Reduced-motion gentler poses / hidden tab freezes both loops');
    }
    await page.evaluate(() => window.homeReset());
    if (width === 1280) await page.keyboard.press('Space');
    else if (width === 844) await page.locator('#btn-play').tap();
    else await page.click('#btn-play');
    assert.equal(await page.evaluate(() => window.__game.getState()), 'RUNNING');
    for (const [seconds, name] of [[.22, 'dare-leap'], [.4, 'spin'], [.83, 'sprint']]) {
      await step(page, seconds);
      if (width === 390) await shot(page, `play-${name}`);
    }
    await step(page, .55);
    const chase = await page.evaluate(() => {
      const g = window.__game, p = g.getPlayer(), l = g.getGuardian();
      return { intro: p.isIntroPanning, yaw: p.entity.getEulerAngles().y,
        following: l.getZ() - p.getZ(), distance: l.getFollowDistance(), stomp: l.introStompTriggered };
    });
    assert.equal(chase.intro, false); assert.ok(Math.abs(chase.yaw) < .01);
    assert.equal(chase.distance, 4.2); assert.ok(Math.abs(chase.following - 4.2) <= .37);
    assert.equal(chase.stomp, true);
    record(`C Play / tap / Space to chase within 2s ${width}`, chase);
    if (width === 390) {
      await page.evaluate(() => {
        const g = window.__game, m = g.getObstacleManager();
        m.reset(); m.nextSpawnZ = -1e6;
        m.activateStandardObstacle('TALL_BLOCK', 0, g.getPlayer().getZ() - 2);
      });
      await step(page, .3);
      assert.equal(await page.evaluate(() => window.__game.getState()), 'CAUGHT');
      await step(page, 2.7);
      assert.equal(await page.evaluate(() => window.__game.getState()), 'GAME_OVER');
      await page.click('#btn-modal-retry');
      const duration = await page.evaluate(() => {
        const g = window.__game, p = g.getPlayer(), c = window.__pcApp.root.findByName('MainCamera');
        for (let i = 1; i <= 50; i++) {
          g.update(.01);
          if (Math.abs(c.getPosition().z - p.getZ() - 6.6) < .0001) return i * .01;
        }
        return null;
      });
      assert.ok(duration && duration <= .5); record('D actual catch / Retry camera <= .5s', duration);
    }
    await context.close();
  }
  const imageBytes = readdirSync(directory).filter(f => f.endsWith('.jpg')).reduce((sum, f) => sum + statSync(resolve(directory, f)).size, 0);
  assert.ok(imageBytes < 3_000_000); record('JPEG evidence under 3 MB', imageBytes);
  assert.deepEqual(errors, []);
} finally {
  writeFileSync(resolve(directory, 'home-standoff.json'), JSON.stringify({ origin, browser: browser.version(), checks, errors }, null, 2));
  await browser.close();
}
