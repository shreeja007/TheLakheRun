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
const shot = (page, id, width) => width === 390 || id.startsWith('T082-round-2-')
  ? page.screenshot({ path: resolve(directory, `${id}-${baseline ? 'before' : 'after'}-${width}.jpg`), type: 'jpeg', quality: 70, scale: 'css' })
  : Promise.resolve();
const visible = async (page, selector) => page.locator(selector).isVisible();
const inside = async (page, selector) => page.locator(selector).evaluate(el => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
});
const timerLayout = (page, selectors) => page.evaluate(selectors => {
  const box = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
  const timer = box('#hud-shield-badge'), sound = box('#btn-audio-toggle');
  const rightInset = parseFloat(getComputedStyle(document.getElementById('overlay')).paddingRight);
  const neighbors = selectors.map(selector => ({ selector, ...box(selector) }));
  return {
    timer, gap: timer.top - sound.bottom, rightAligned: timer.right === sound.right && timer.right === innerWidth - rightInset,
    neighborsVisible: neighbors.every(rect => rect.width > 0 && rect.height > 0),
    overlaps: neighbors.filter(rect =>
      timer.left < rect.right && timer.right > rect.left && timer.top < rect.bottom && timer.bottom > rect.top
    ).map(rect => rect.selector),
  };
}, selectors);
const visibleRunHud = ['.guardian-bar', '#run-feedback', '#btn-toggle-run', '#btn-tease'];
const round2Width = width => [320, 390, 844].includes(width);
try {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [667, 375], [1280, 800]]) {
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
          '.guardian-bar', '#run-feedback', '#btn-audio-toggle'];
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
        const shield = document.getElementById('hud-shield-badge');
        const pill = shield.getBoundingClientRect();
        const shieldFits = [...shield.children].every(child => {
          const bounds = child.getBoundingClientRect();
          return bounds.width > 0 && bounds.height > 0 &&
            bounds.left > pill.left && bounds.right < pill.right &&
            bounds.top > pill.top && bounds.bottom < pill.bottom;
        });
        return { text: score.textContent, fits: score.scrollWidth <= score.clientWidth,
          shieldFits,
          inside: boxes.every(r => r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight),
          boxes, overlaps };
      });
      check(`A ${width} ${distance}`, layout.text === `${distance}m` && layout.fits && layout.shieldFits &&
        layout.inside && !layout.overlaps.length, layout);
      if (distance === 12345) await shot(page, 'P-01', width);
    }
    if (round2Width(width)) {
      const readBadge = () => page.locator('#hud-shield-badge').evaluate(el => ({
        fill: 1 - parseFloat(getComputedStyle(el.querySelector('.shield-timer-ring')).strokeDashoffset),
        animation: getComputedStyle(el.querySelector('.shield-timer-ring')).animationName,
        text: el.textContent.trim(),
        height: el.getBoundingClientRect().height,
        warning: el.classList.contains('is-expiring'),
        outline: getComputedStyle(el).borderColor,
        aura: window.__game.getPlayer().shieldRingEntity.enabled,
        protected: window.__game.isPrasadShieldActive(),
      }));
      const leftPositions = () => page.evaluate(() => ['.score-board', '.guardian-bar', '.feedback-slot']
        .map(selector => {
          const { x, y, width } = document.querySelector(selector).getBoundingClientRect();
          return { x, y, width };
        }));
      const step = frames => page.evaluate(frames => {
        const game = window.__game;
        const aura = new Set();
        for (let i = 0; i < frames; i++) {
          game.update(1 / 60);
          aura.add(game.getPlayer().shieldRingEntity.enabled);
        }
        return [...aura];
      }, frames);
      await page.evaluate(() => {
        const game = window.__game;
        game.retry();
        game.getObstacleManager().nextSpawnZ = game.getBlessingManager().nextSpawnZ = -1e6;
      });
      const beforePickup = await leftPositions();
      await page.evaluate(() => {
        const game = window.__game;
        game.activatePrasadShield();
        game.setSkillCallout({ type: 'BLESSING_COLLECTED', title: 'Sel Roti shield', points: 100 });
        game.notifyTelemetry();
      });
      const full = await readBadge();
      const pickupLayout = await timerLayout(page, visibleRunHud);
      const pickupText = await page.locator('#run-feedback').textContent();
      check(`Shield timer below Sound and clear of pickup toast ${width}`, pickupLayout.gap === 8 &&
        pickupLayout.rightAligned && pickupLayout.neighborsVisible && !pickupLayout.overlaps.length &&
        JSON.stringify(await leftPositions()) === JSON.stringify(beforePickup) &&
        !!await page.getByRole('timer', { name: 'Sel Roti shield time remaining' }).count() &&
        /Blocks one crash for 8\ss/.test(pickupText), pickupLayout);
      await shot(page, 'T082-round-2-pickup', width);
      await step(359);
      const beforeWarning = await readBadge();
      await step(1);
      const warning = await readBadge();
      await page.evaluate(() => {
        const game = window.__game;
        game.setSkillCallout({ type: 'PULU_KISI_CHARGE', title: 'Pulu Kisi charges! Change lanes!', points: 0 });
        game.notifyTelemetry();
      });
      const warningLayout = await timerLayout(page, visibleRunHud);
      check(`Shield timer clear of hazard warning ${width}`, warningLayout.neighborsVisible &&
        !warningLayout.overlaps.length && await page.locator('#run-feedback').getAttribute('data-kind') === 'warning', warningLayout);
      await shot(page, 'T082-round-2-warning', width);
      const flicker = await step(25);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const motionAura = await step(24);
      const reducedMotion = await readBadge();
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const setReduceShake = checked => page.locator('#setting-shake').evaluate((el, checked) => {
        el.checked = checked;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, checked);
      await setReduceShake(true);
      const shakeAura = await step(24);
      const reducedShake = await readBadge();
      await setReduceShake(false);
      const beforeExpiry = await leftPositions();
      await step(47);
      check(`Shield countdown ${width}`, full.text === '8 s' && full.fill === 1 && full.animation === 'none' &&
        beforeWarning.text === '3 s' && beforeWarning.fill > 0.25 && beforeWarning.animation === 'none' &&
        warning.text === '2 s' && Math.abs(warning.fill - 0.25) < 1e-5 && warning.animation === 'shield-expiring' &&
        !full.warning && warning.warning && warning.height === full.height && full.aura && beforeWarning.aura &&
        flicker.includes(true) && flicker.includes(false) &&
        reducedMotion.animation === 'none' && reducedShake.animation === 'none' && reducedMotion.text === '2 s' &&
        reducedMotion.fill === 0.25 && reducedShake.text === '1 s' && reducedShake.fill === 0.125 &&
        [warning, reducedMotion, reducedShake].every(badge => badge.warning && badge.protected &&
          badge.outline === 'rgb(253, 243, 225)') &&
        motionAura.length === 1 && motionAura[0] && shakeAura.length === 1 && shakeAura[0] &&
        !await visible(page, '#hud-shield-badge') && JSON.stringify(await leftPositions()) === JSON.stringify(beforeExpiry),
      { full, beforeWarning, warning, reducedMotion, reducedShake, flicker, motionAura, shakeAura });
      await page.evaluate(() => {
        const game = window.__game;
        const progression = game.getProgression();
        progression.awardCoins(40);
        progression.buyStarterShield();
        game.retry();
      });
      const charm = await readBadge();
      check(`Charm countdown starts at 15 s ${width}`, charm.protected && charm.text === '15 s' && charm.fill === 1, charm);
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
    if (round2Width(width)) {
      await page.evaluate(() => {
        const race = window.__friendRace, game = window.__game;
        game.prepareRace(race.room.seed);
        game.startPreparedRace();
        race.startedRound = race.room.round;
        race.receiveRoom({ ...race.room, phase: 'RUNNING' });
        race.dialog.close();
        game.activatePrasadShield();
        game.setSkillCallout({ type: 'BLESSING_COLLECTED', title: 'Sel Roti shield', points: 100 });
        game.notifyTelemetry();
      });
      const layout = await timerLayout(page, ['.guardian-bar', '#run-feedback', '#btn-tease', '#race-hud']);
      check(`Shield timer clear of Friend Race HUD ${width}`, layout.gap === 8 && layout.rightAligned &&
        layout.neighborsVisible && !layout.overlaps.length, layout);
      await shot(page, 'T082-round-2-race', width);
    }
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
