import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

assert.ok(process.env.UI_TEST_URL, 'Set UI_TEST_URL to the running preview.');
const url = new URL(process.env.UI_TEST_URL);
const evidence = resolve('reports/evidence/T087');
await mkdir(evidence, { recursive: true });

async function openPractice(page, distance) {
  const practiceUrl = new URL(url);
  practiceUrl.searchParams.set('start', distance);
  await page.goto(practiceUrl.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  await page.evaluate(() => {
    const game = window.__game;
    const { road } = game;
    window.stepPractice = game.update.bind(game);
    game.update = () => {}; // Keep rendering and atmospheric interpolation live.
    window.lapLights = [road.lanternMat, road.windowMat, road.archLanternMat];
  });
}

async function waitForStreet(page) {
  await page.waitForFunction(() => {
    const { streetArt } = window.__game.road;
    return streetArt.template && streetArt.texturesPending === 0 &&
      window.lapLights.every(material => material.emissiveMap);
  });
  await page.evaluate(() => window.__game.road.attachStreetArt());
  await page.waitForFunction(() => {
    const { road } = window.__game;
    const { streetArt } = road;
    const batcher = window.__pcApp.batcher;
    const roadBatches = batcher.getBatches(road.roadGroupId);
    const streetBatches = batcher.getBatches(streetArt.groupId);
    const includesLight = (batches, source) => batches.some(batch =>
      batch.origMeshInstances[0]?.material === source && batch.meshInstance.material.emissiveMap === source.emissiveMap);
    return window.lapLights.every(light => includesLight(roadBatches, light)) &&
      [streetArt.window, streetArt.bulb].every(light => includesLight(streetBatches, light));
  });
}

async function capture(page, filename) {
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(resolve => requestAnimationFrame(resolve));
    await new Promise(resolve => setTimeout(resolve, 500));
  });
  await page.screenshot({ path: resolve(evidence, filename), type: 'jpeg', quality: 70 });
}

async function readLights(page) {
  return page.evaluate(() => {
    const { road } = window.__game;
    const { streetArt } = road;
    const primaryLights = window.lapLights;
    const sources = [...primaryLights, road.lampHaloMat, streetArt.window, streetArt.bulb];
    const groups = [road.roadGroupId, streetArt.groupId].filter(id => id !== undefined);
    const batches = groups.flatMap(id => window.__pcApp.batcher.getBatches(id));
    const materialState = (material, originalMap) => {
      const rgb = ({ r, g, b }) => [r, g, b];
      return {
        emissive: rgb(material.emissive), diffuse: rgb(material.diffuse),
        noDiffuseMap: material.diffuseMap === null,
        hasEmissiveMap: Boolean(material.emissiveMap),
        originalDiffuseMap: Boolean(originalMap) && material.diffuseMap === originalMap,
        originalEmissiveMap: Boolean(originalMap) && material.emissiveMap === originalMap,
        channel: material.emissiveMapChannel,
      };
    };
    return sources.map((source, index) => {
      const originalMap = window.originalLapDiffuseMaps?.[index];
      const rendered = batches.filter(batch => batch.origMeshInstances[0]?.material === source)
        .map(batch => materialState(batch.meshInstance.material, originalMap));
      return { ...materialState(source, originalMap), rendered };
    });
  });
}

async function assertLapLights(page) {
  const lights = await readLights(page);
  for (const [index, source] of lights.entries()) {
    assert.ok(source.rendered.length, `light ${index} has a rendered batch`);
    const { rendered, ...state } = source;
    for (const batch of rendered) assert.deepEqual(batch, state, `light ${index} batch matches source`);
    if (index < 3) {
      assert.ok(state.noDiffuseMap && state.originalEmissiveMap, `light ${index} keeps its mask only`);
      assert.deepEqual(state.diffuse, state.emissive.map(channel => channel * 0.2));
      assert.ok(Math.max(...state.emissive) <= [1.35, 1.08, 1.40][index]);
    }
    assert.equal(state.channel, index < 4 ? 'r' : 'rgb');
  }
  return lights.map(light => light.emissive);
}

async function assertCycleLights(page) {
  for (const light of (await readLights(page)).slice(0, 3)) {
    for (const state of [light, ...light.rendered]) {
      assert.ok(state.originalDiffuseMap && state.originalEmissiveMap, 'original texture objects restored');
      assert.deepEqual(state.diffuse, [1, 1, 1]);
      assert.equal(state.channel, 'rgb');
    }
  }
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const [name, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
    const options = { viewport, isMobile: name === 'mobile', hasTouch: name === 'mobile', serviceWorkers: 'block' };
    const base = await browser.newPage(options);
    await openPractice(base, 1300);
    await waitForStreet(base);
    await base.locator('#btn-play').click();
    await base.evaluate(() => {
      window.stepPractice(0);
      window.originalLapDiffuseMaps = window.lapLights.map(material => material.diffuseMap);
    });
    await assertCycleLights(base);
    await capture(base, `${name}-base-1300.jpg`);
    await base.close();

    const page = await browser.newPage(options);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.practiceStorageWrites = [];
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          if (this === localStorage) window.practiceStorageWrites.push([method, args[0]]);
          return original.apply(this, args);
        };
      }
    });
    await openPractice(page, 2040);
    await waitForStreet(page);
    await page.evaluate(() => {
      window.originalLapDiffuseMaps = window.lapLights.map(material => material.diffuseMap);
    });
    await page.locator('#btn-play').click();
    assert.equal(await page.evaluate(() => window.__game.getRunDistance()), 2040);
    assert.ok(await page.locator('#hud-practice').isVisible());

    await page.evaluate(() => {
      const game = window.__game;
      // Isolate gate scoring from randomly placed hazards and first-frame Domain feedback.
      game.checkSweptCollisions = () => null;
      window.stepPractice(1 / 120);
      window.lapEffects = { bell: 0, celebration: 0 };
      for (const [target, method, key] of [
        [game.getSound(), 'playGhantiBellChime', 'bell'],
        [game.getFx(), 'emitToranaMilestoneCelebration', 'celebration'],
      ]) {
        const original = target[method];
        target[method] = function (...args) {
          window.lapEffects[key]++;
          return original.apply(this, args);
        };
      }
    });

    const palettes = [];
    for (const [lap, gate] of [[1, 2100], [2, 2520], [3, 2940], [4, 3360]]) {
      const event = await page.evaluate(gate => {
        const game = window.__game;
        const score = game.getScoreManager();
        game.getPlayer().teleportZ(-(gate - 0.1));
        window.stepPractice(0);
        const pointsBefore = score.getBonusScore();
        const multiplierBefore = score.getMultiplier();
        const effectsBefore = { ...window.lapEffects };
        game.getPlayer().teleportZ(-(gate + 0.1));
        window.stepPractice(1 / 120);
        const title = document.getElementById('run-feedback-text').textContent;
        const points = document.getElementById('run-feedback-points').textContent;
        const gatePoints = 150 * multiplierBefore;
        const lapPoints = 500 * Math.min(8, multiplierBefore + 1);
        const gain = score.getBonusScore() - pointsBefore;
        window.stepPractice(0);
        return {
          title, points, lapPoints, expected: gatePoints + lapPoints,
          gain, repeatedGain: score.getBonusScore() - pointsBefore,
          bell: window.lapEffects.bell - effectsBefore.bell,
          celebration: window.lapEffects.celebration - effectsBefore.celebration,
        };
      }, gate);
      assert.equal(event.title, `LAP ${lap}`);
      assert.equal(event.points, `+${event.lapPoints}`);
      assert.equal(event.gain, event.expected);
      assert.equal(event.repeatedGain, event.gain);
      assert.equal(event.bell, 1);
      assert.equal(event.celebration, 1);
      if (lap <= 3) {
        // Compare the same 40 m loop offset as the amber reference.
        await page.evaluate(distance => {
          window.__game.getPlayer().teleportZ(-distance);
          window.stepPractice(0);
        }, gate + 40);
        await capture(page, `${name}-lap-${lap}.jpg`);
      }
      palettes.push(await assertLapLights(page));
      if (lap === 3) {
        await page.evaluate(distance => {
          window.__game.getPlayer().teleportZ(-distance);
          window.stepPractice(0);
        }, gate + 356);
        assert.ok(await page.evaluate(() => window.__game.isLakheyDomainActive()));
        await assertCycleLights(page);
      }
    }
    const [rose, lotus, saffron] = palettes;
    assert.ok(rose[0][0] > rose[0][2] && rose[0][2] > rose[0][1], 'rose lanterns');
    assert.ok(rose[1][0] > rose[1][1] && rose[1][1] > rose[1][2], 'marigold windows');
    assert.ok(lotus.every(([r, g, b]) => b > g && g > r), 'lotus blue-white');
    assert.ok(saffron[0][0] > saffron[0][1] && saffron[0][1] > saffron[0][2], 'saffron lanterns');
    assert.ok(saffron[1][1] < rose[1][1] && saffron[2][1] < rose[2][1], 'deeper red windows and arch');
    assert.deepEqual(palettes[0], palettes[3]);

    const summary = await page.evaluate(() => {
      const game = window.__game;
      game.catchRunner(game.getRunDistance(), 'PULU_KISI_CROSSING');
      for (let step = 0; step < 100 && game.getState() !== 'GAME_OVER'; step++) window.stepPractice(0.05);
      const rank = document.getElementById('modal-lap-rank').textContent;
      game.retry();
      return { rank, retryDistance: game.getRunDistance(), retryPalette: game.road.lapPaletteIndex };
    });
    assert.deepEqual(summary, { rank: 'Guardian Legend · Lap 4', retryDistance: 2040, retryPalette: -1 });
    await assertCycleLights(page);
    const race = await page.evaluate(() => {
      const game = window.__game;
      game.prepareRace(42);
      game.startPreparedRace();
      return { raceDistance: game.getRunDistance(), practice: game.isPracticeRun() };
    });
    assert.deepEqual(race, { raceDistance: 0, practice: false });
    assert.ok(!(await page.locator('#hud-practice').isVisible()));
    assert.deepEqual(await page.evaluate(() => window.practiceStorageWrites), []);
    assert.deepEqual(errors, []);
    console.log(`PASS laps, retry, practice storage and Friend Race isolation at ${viewport.width}×${viewport.height}`);
    await page.close();
  }

  const late = await browser.newPage({ serviceWorkers: 'block' });
  let releaseTextures;
  const texturesPending = new Promise(resolve => { releaseTextures = resolve; });
  await late.route(/\/tex_(lantern_amber|window_sanjhya)\.webp(?:\?|$)/, async route => {
    await texturesPending;
    await route.continue();
  });
  try {
    await openPractice(late, 2560);
    await late.locator('#btn-play').click();
    assert.equal(await late.evaluate(() => window.__game.road.lapPaletteIndex), 1);
    for (const light of (await readLights(late)).slice(0, 3)) {
      assert.ok(light.noDiffuseMap && !light.hasEmissiveMap);
      assert.equal(light.channel, 'r');
    }
  } finally {
    releaseTextures();
  }
  await waitForStreet(late);
  await late.evaluate(() => {
    window.originalLapDiffuseMaps = window.lapLights.map(material => material.emissiveMap);
  });
  const latePalette = await assertLapLights(late);
  assert.ok(latePalette.every(([r, g, b]) => b > g && g > r), 'late textures preserve lotus blue-white');
  await late.close();
  console.log('PASS practice start applies Lap 2 before the lamp and window textures finish loading');
} finally {
  await browser.close();
}
