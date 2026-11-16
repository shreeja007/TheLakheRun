// T050: real HUD/state checks against a local production preview. No external requests.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4190';
const baseline = process.env.HUD_BASELINE === '1';
const directory = resolve(process.env.HUD_EVIDENCE_DIR || 'reports/evidence/T050');
const finishDistance = Number(readFileSync(new URL('../src/game/Difficulty.ts', import.meta.url), 'utf8')
  .match(/RACE_TOTAL_DISTANCE\s*=\s*(\d+)/)[1]);
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const checks = [], errors = [];
const check = (name, pass, details) => {
  checks.push({ name, pass, details });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`);
};
const shot = (page, id, width) => width === 390
  ? page.screenshot({ path: resolve(directory, `${id}-${baseline ? 'before' : 'after'}-390.jpg`), type: 'jpeg', quality: 70, scale: 'css' })
  : Promise.resolve();
const visible = async (page, selector) => page.locator(selector).isVisible();
const inside = async (page, selector) => page.locator(selector).evaluate(el => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
});
try {
  for (const [width, height] of [[390, 844], [844, 390], [667, 375], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width !== 1280,
      deviceScaleFactor: 1, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('lakhey-run.controls.v1', 'seen');
      localStorage.setItem('lakhey_run_best_distance', '0');
    });
    await page.goto(origin + '/?debug=1');
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => window.__pcApp.off('update'));
    const label = await page.locator('#tri-val').evaluate(el => el.parentElement.textContent);
    check(`H ${width}`, /Forward draws:/.test(label) && !/\bTris:/.test(label), label);
    await shot(page, 'P-15', width);
    // Normal HUD for all other cases.
    await page.evaluate(() => document.documentElement.classList.remove('debug-hud'));
    await page.click('#btn-settings');
    check(`E ${width}`, await inside(page, '#settings-done'), await page.locator('#settings-done').boundingBox());
    await shot(page, 'P-12', width);
    await page.click('#settings-done');
    await page.click('#btn-play');
    // Case A uses actual telemetry; freeze only simulation, retaining normal render/layout.
    for (const distance of [6, 1234, 12345]) {
      await page.evaluate(distance => {
        const game = window.__game, score = game.getScoreManager();
        game.setDebugDistance(distance);
        score.currentCoins = 999; score.multiplier = 2; score.multiplierTimer = 3;
        game.activatePrasadShield();
        game.notifyTelemetry();
      }, distance);
      await page.waitForTimeout(200); // coin pop settles before box measurement
      const layout = await page.evaluate(() => {
        const score = document.getElementById('hud-score-val');
        const selectors = ['#hud-score-val', '#hud-coin-badge', '#hud-shield-badge', '#hud-multiplier-pill',
          '.guardian-bar', '#run-feedback', '.top-right-bar'];
        const boxes = selectors.map(selector => {
          const el = document.querySelector(selector), r = el.getBoundingClientRect();
          return { selector, x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        }).filter(r => r.width && r.height);
        const overlaps = [];
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          if (Math.min(a.right, b.right) - Math.max(a.x, b.x) > .5 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > .5) overlaps.push([a.selector, b.selector]);
        }
        return { text: score.textContent, fits: score.scrollWidth <= score.clientWidth,
          inside: boxes.every(r => r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight),
          boxes, overlaps };
      });
      check(`A ${width} ${distance}`, layout.text === `${distance}m` && layout.fits && layout.inside && !layout.overlaps.length, layout);
      if (distance === 12345) await shot(page, 'P-01', width);
    }
    // Restart to remove forced pickups/distance. Let normal seeded collisions end the run.
    await page.evaluate(() => {
      const game = window.__game;
      game.handleAction('RESET'); game.handleAction('START');
      for (let i = 0; i < 1800 && game.getState() === 'RUNNING'; i++) game.update(1 / 60);
    });
    const contact = await page.evaluate(() => ({ state: window.__game.getState(), distance: window.__game.getRunDistance(),
      text: document.getElementById('hud-score-val').textContent, z: window.__game.getPlayer().getZ() }));
    await page.evaluate(() => {
      const game = window.__game;
      for (let i = 0; i < 200; i++) game.update(1 / 60);
      window.__pcApp.on('update', dt => game.update(Math.min(dt, .1)));
    });
    await page.waitForTimeout(1500);
    const ended = await page.evaluate(() => ({ state: window.__game.getState(),
      hud: document.getElementById('hud-score-val').textContent,
      result: document.getElementById('modal-distance-val').textContent,
      best: localStorage.getItem('lakhey_run_best_distance'), z: window.__game.getPlayer().getZ() }));
    check(`B ${width}`, contact.state === 'CAUGHT' && ended.state === 'GAME_OVER' &&
      ended.hud === ended.result && parseFloat(ended.hud) === Number(ended.best) && ended.hud === contact.text && ended.z !== contact.z,
    { contact, ended });
    await shot(page, 'P-09', width);
    const actions = [];
    for (const id of ['#btn-play', '#btn-toggle-run', '#btn-modal-retry']) if (await visible(page, id)) actions.push(id);
    check(`C ${width}`, !await visible(page, '#btn-tease') && actions.length === 1, actions);
    await shot(page, 'P-13', width);
    await page.click('#btn-modal-retry');
    check(`D ${width}`, await visible(page, '#btn-tease') && await page.evaluate(() => window.__game.getState() === 'RUNNING'));
    await page.evaluate(() => { window.__pcApp.off('update'); window.__game.handleAction('RESET'); window.__friendRace.open(); });
    // No service: explicitly close the socket even when the preview has a race plugin.
    await page.routeWebSocket('**/race/ws', socket => socket.close());
    await page.click('#race-create');
    await page.waitForFunction(() => /Cannot reach|Could not|Connection/.test(document.getElementById('race-status').textContent));
    check(`F ${width}`, await inside(page, '#race-back'), await page.locator('#race-back').boundingBox());
    // Drive the existing room renderer with server-shaped fixtures; no race mechanics are stubbed in the game.
    const entry = await page.locator('#race-description').textContent();
    check(`entry copy ${width}`, entry.replaceAll(',', '').includes(String(finishDistance)) && /caught/i.test(entry) && !entry.includes('Farthest distance wins'), entry);
    await page.evaluate(() => {
      // This is an isolated copy fixture, not a connected race; disable its transport watchdog.
      clearInterval(window.__friendRace.timer);
      window.__friendRace.receiveRoom({ type: 'room', code: 'ABC234', phase: 'LOBBY', round: 1,
        seed: 123, course: 'friend-race-v1', startAt: 0, serverNow: Date.now(), winner: null, reason: '', players: [] });
    });
    const lobby = await page.locator('#race-description').textContent();
    check(`G ${width}`, lobby.replaceAll(',', '').includes(String(finishDistance)) && !lobby.includes('Farthest distance wins') && /caught/i.test(lobby), lobby);
    await shot(page, 'P-10', width);
    for (const reason of ['Farthest distance wins.', 'First to the finish line in 65.00s!', 'A tie to the nearest tenth of a metre.']) {
      await page.evaluate(reason => window.__friendRace.receiveRoom({ ...window.__friendRace.room, phase: 'RESULT', reason }), reason);
      const copy = await page.locator('#race-description').textContent();
      check(`result copy ${width} ${reason}`, copy.replaceAll(',', '').includes(String(finishDistance)) && !copy.includes('Farthest distance wins') &&
        (reason.startsWith('Farthest') ? /Neither runner reached the finish/.test(copy) : copy.includes(reason)), copy);
    }
    await page.click('#race-back');
    await context.close();
  }
  check('page exceptions', errors.length === 0, errors);
  writeFileSync(resolve(directory, `hud-${baseline ? 'before' : 'after'}.json`), JSON.stringify({ browser: browser.version(), checks, errors }, null, 2));
  if (!baseline) assert.equal(checks.filter(c => !c.pass).length, 0, 'HUD checks failed; see JSON');
  console.log(`${checks.filter(c => c.pass).length}/${checks.length} checks passed${baseline ? ' (baseline; failures expected)' : ''}`);
} finally { await browser.close(); }
