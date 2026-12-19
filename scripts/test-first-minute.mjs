// T051: production UI, real input/pickup producers, controlled simulation and camera transforms.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4190';
const baseline = process.env.FIRST_MINUTE_BASELINE === '1';
const directory = resolve(process.env.FIRST_MINUTE_EVIDENCE_DIR || 'reports/evidence/T051');
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const checks = [], errors = [];
const record = (name, details = 'passed') => { checks.push({ name, details }); console.log(`PASS ${name}`); };
const shot = (page, name) => page.screenshot({ path: resolve(directory, `${name}-${baseline ? 'before' : 'after'}-390.jpg`),
  type: 'jpeg', quality: 70, scale: 'css' });
const text = page => page.locator('#run-feedback-text').textContent();
async function open(width = 390, height = 844, blocked = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width !== 1280, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(blocked => {
    if (blocked) Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    else localStorage.setItem('lakhey-run.controls.v1', 'seen');
  }, blocked);
  await load(page);
  return { context, page };
}
async function load(page, reload = false) {
  if (reload) await page.reload(); else await page.goto(origin);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__pcApp.off('update'));
}
async function start(page) {
  await page.click('#btn-play');
  if (await page.locator('#controls-tutorial').evaluate(el => el.open)) await page.click('#tutorial-skip');
}
async function settle(page) {
  await page.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 95; i++) g.update(1 / 60);
    g.getObstacleManager().reset(); g.getObstacleManager().nextSpawnZ = -1e6;
  });
}
async function pickup(page, type) {
  return page.evaluate(type => {
    const g = window.__game, p = g.getPlayer();
    g.getBlessingManager().spawnBlessing(type, p.getTelemetry().targetLane, p.getZ() - 2, .75);
    for (let i = 0; i < 30; i++) {
      g.update(1 / 60);
      if (g.getActiveSkillCallout()?.type === (type === 'SEL_ROTI_SHIELD' ? 'BLESSING_COLLECTED' : 'SAMAY_BAJI_OFFERING')) break;
    }
    return { callout: g.getActiveSkillCallout(), distraction: g.offeringDistractionTimer };
  }, type);
}
async function tease(page) { await page.click('#btn-tease'); }
async function swipeLeft(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 220, y: 430 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 430 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
async function measureIntro(page) {
  return page.evaluate(() => {
    const g = window.__game, p = g.getPlayer(), camera = window.__pcApp.root.findByName('MainCamera');
    const distances = [];
    let normalAt = null;
    for (let i = 1; i <= 100; i++) {
      g.update(.01);
      distances.push(p.getTelemetry().distance);
      const relativeZ = camera.getPosition().z - p.getZ();
      if (normalAt === null && Math.abs(relativeZ - 6.6) < .0001) normalAt = i * .01;
    }
    for (let i = 101; i <= 160; i++) {
      g.update(.01); distances.push(p.getTelemetry().distance);
      const relativeZ = camera.getPosition().z - p.getZ();
      if (normalAt === null && Math.abs(relativeZ - 6.6) < .0001) normalAt = i * .01;
    }
    return { normalAt, distances };
  });
}
try {
  if (baseline) {
    const { context, page } = await open();
    await shot(page, 'home'); await start(page); await settle(page); await shot(page, 'run');
    await tease(page); await shot(page, 'tease');
    await page.evaluate(() => window.__game.retry()); await settle(page);
    await pickup(page, 'SAMAY_BAJI_OFFERING'); await shot(page, 'pickup');
    await context.close(); record('Before captures');
  } else {
    for (const [width, height] of [[390, 844], [844, 390], [1280, 800]]) {
      const { context, page } = await open(width, height);
      assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).count(), 1);
      assert.equal(await page.locator('.controls-overlay').isVisible(), false);
      for (const id of ['btn-settings', 'btn-audio-toggle', 'btn-help']) assert.equal(await page.locator(`#${id}`).isVisible(), true);
      const hint = await page.locator('#home-controls-hint').innerText();
      assert.equal(hint, width === 1280 ? 'Arrow keys or WASD · Space to jump' : 'Swipe to move, jump and slide');
      assert.equal(await page.getByRole('button', { name: 'Add to home screen', exact: true }).isVisible(), width !== 1280);
      assert.equal(await page.getByRole('button', { name: 'Home screen', exact: true }).count(), 0);
      if (width === 390) await shot(page, 'home');
      record(`A/H home ${width}`, hint);
      await start(page);
      for (const id of ['left', 'jump', 'slide', 'right']) assert.equal(await page.locator(`#btn-${id}`).isVisible(), false);
      for (const id of ['tease', 'toggle-run']) assert.equal(await page.locator(`#btn-${id}`).isVisible(), true);
      if (width === 390) {
        const first = await measureIntro(page);
        await shot(page, 'run');
        await swipeLeft(page);
        assert.equal(await page.evaluate(() => window.__game.getPlayer().getTelemetry().targetLane), -1);
        await page.evaluate(() => window.__game.retry());
        const retry = await measureIntro(page);
        assert.ok(first.normalAt >= 1.44 && first.normalAt <= 1.46, JSON.stringify(first.normalAt));
        assert.ok(retry.normalAt <= .5, JSON.stringify(retry.normalAt));
        assert.deepEqual(retry.distances, first.distances, 'Camera shortening preserves every distance sample');
        record('I camera timing / unchanged start movement', { first: first.normalAt, retry: retry.normalAt });
        await tease(page);
        assert.match(await page.locator('#first-minute-hint').innerText(), /Lakhey comes closer.*4\.5 seconds.*speed boost/);
        await page.evaluate(() => {
          const g = window.__game;
          const obstacles = g.getObstacleManager();
          obstacles.nextSpawnZ = -1e6;
          obstacles.spawnRiverGap(-160);
          g.setDebugDistance(141);
          g.update(0);
        });
        assert.match(await text(page), /RUSHING RIVER SURGE!/);
        // The page is frozen. Send one telemetry update after the warning timer clears.
        await page.locator('#run-feedback[data-kind="warning"]').waitFor({ state: 'hidden' });
        await page.evaluate(() => window.__game.notifyTelemetry());
        assert.equal(await text(page), 'Clear the next hazard!');
        await shot(page, 'tease');
        // Expiry of routine timers must never hide an active dare instruction; resume restores it.
        await page.waitForTimeout(1500);
        assert.equal(await page.locator('#run-feedback').isVisible(), true);
        await page.click('#btn-toggle-run'); await page.click('#btn-resume');
        assert.equal(await text(page), 'Clear the next hazard!');
        await page.evaluate(() => window.__game.retry()); await settle(page); await tease(page);
        assert.ok(!await page.locator('#first-minute-hint').isVisible() || !/4\.5/.test(await page.locator('#first-minute-hint').innerText()));
        await load(page, true); await start(page); await settle(page); await tease(page);
        assert.equal(await page.locator('#first-minute-hint').isVisible(), false);
        record('E persistent first Tease / dare priority / pause');
        await page.evaluate(() => window.__game.retry()); await settle(page);
        const offering = await pickup(page, 'SAMAY_BAJI_OFFERING');
        assert.equal(offering.callout.type, 'SAMAY_BAJI_OFFERING');
        assert.match(await text(page), /Samay Baji.*Lakhey stops.*2\.8.*lead/i);
        await shot(page, 'pickup');
        assert.match(await page.locator('#first-minute-hint').innerText(), /2x.*skill bonuses.*hazards/i);
        await page.waitForTimeout(7200);
        await page.evaluate(() => window.__game.notifyTelemetry());
        await page.evaluate(() => window.__game.retry()); await settle(page);
        await pickup(page, 'SEL_ROTI_SHIELD');
        assert.match(await text(page), /Sel Roti.*Blocks one crash for 8\ss/);
        assert.equal(await page.locator('#first-minute-hint').isVisible(), false);
        await shot(page, 'shield');
        record('F real food pickups / G multiplier once across retries', offering);
        await page.evaluate(() => { window.__game.reset(); });
        await page.click('#btn-help');
        for (let i = 0; i < 4; i++) await page.click('#tutorial-next');
        assert.match(await page.locator('#tutorial-title').innerText(), /Tease/);
        assert.match(await page.locator('#tutorial-hint').innerText(), /4\.5/);
        await page.click('#tutorial-next');
        assert.equal(await page.locator('#tutorial-progress').innerText(), 'How to play · 6 of 6');
        assert.equal(await page.locator('#tutorial-title').innerText(), 'On the street');
        assert.match(await page.locator('#guide-shield-seconds').locator('..').innerText(), /Blocks one crash for 8 seconds/);
        assert.equal(await page.locator('#tutorial-pad').isVisible(), false);
        await page.click('#tutorial-next');
        assert.equal(await page.locator('#controls-tutorial').evaluate(el => el.open), false);
        record('How to play includes Tease');
      }
      record(`B/D run controls ${width}`);
      await context.close();
    }
    for (const blocked of [false, true]) {
      const { context, page } = await open(390, 844, blocked);
      await page.click('#btn-settings');
      assert.equal(await page.locator('#setting-buttons').isChecked(), false);
      await page.check('#setting-buttons'); await page.click('#settings-done'); await start(page);
      assert.equal(await page.locator('#btn-left').isVisible(), true);
      if (!blocked) {
        await load(page, true); await start(page);
        assert.equal(await page.locator('#btn-left').isVisible(), true);
      } else {
        await settle(page); await tease(page);
        assert.match(await page.locator('#first-minute-hint').innerText(), /4\.5/);
        await page.evaluate(() => window.__game.retry()); await settle(page); await tease(page);
        assert.equal(await page.locator('#first-minute-hint').isVisible(), false);
        await load(page, true); await start(page); await settle(page); await tease(page);
        assert.match(await page.locator('#first-minute-hint').innerText(), /4\.5/);
      }
      record(`C settings ${blocked ? 'blocked storage / session Tease fallback' : 'persisted'}`);
      await context.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  writeFileSync(resolve(directory, baseline ? 'first-minute-before.json' : 'first-minute.json'), JSON.stringify({ checks, errors }, null, 2));
  await browser.close();
}
