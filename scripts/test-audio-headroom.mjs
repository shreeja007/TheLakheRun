// T053: Audio Headroom (T049 P-05) Verification Suite
// Taps Web Audio signal after the final stage (DynamicsCompressorNode limiter) feeding destination.
// Verifies master headroom, limiter stage, peak bounds (<= 0.95), zero samples > 1.0,
// lively mix RMS (>= 0.12), mute behaviour within 500ms, and independent bus volume sliders.

import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4191';
const directory = resolve(process.env.AUDIO_EVIDENCE_DIR || 'reports/evidence/T053');
mkdirSync(directory, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const out = {
  cases: {},
  audioBus: {},
  passed: false,
};

const save = () => {
  writeFileSync(resolve(directory, 'audio-headroom-verification.json'), JSON.stringify(out, null, 2));
};

try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));

  // Start run and unlock audio
  await page.click('#btn-play');
  await page.waitForTimeout(1800);

  // Install audio tap after the final stage feeding destination (DynamicsCompressorNode limiter)
  await page.evaluate(() => {
    const g = window.__game;
    g.getObstacleManager().checkCollisions = () => null;
    window.audioCalls = {};
    const sound = g.getSound();

    for (const method of Object.getOwnPropertyNames(Object.getPrototypeOf(sound)).filter(k => k.startsWith('play'))) {
      const original = sound[method].bind(sound);
      sound[method] = function(...args) {
        window.audioCalls[method] = (window.audioCalls[method] || 0) + 1;
        return original(...args);
      };
    }

    // Tap after the final stage that feeds destination:
    const finalNode = sound.outputNode || sound.limiterNode || sound.limiter || sound.masterGain;
    const analyser = sound.ctx.createAnalyser();
    analyser.fftSize = 2048;
    finalNode.connect(analyser);
    window.audioProbe = { analyser, buffer: new Float32Array(2048) };
  });

  async function measure(durationMs, label, trigger) {
    if (trigger) await page.evaluate(trigger);
    return page.evaluate(async ({ durationMs, label }) => {
      const { analyser, buffer } = window.audioProbe;
      let peak = 0;
      let squares = 0;
      let n = 0;
      let over1 = 0;
      const begin = performance.now();
      while (performance.now() - begin < durationMs) {
        analyser.getFloatTimeDomainData(buffer);
        for (const v of buffer) {
          const abs = Math.abs(v);
          if (abs > peak) peak = abs;
          squares += v * v;
          n++;
          if (abs > 1.0) over1++;
        }
        await new Promise(r => setTimeout(r, 20));
      }
      return {
        label,
        peak,
        rms: Math.sqrt(squares / (n || 1)),
        samples: n,
        over1,
      };
    }, { durationMs, label });
  }

  console.log('Running Case 1: Normal 20 s run...');
  const normalRunDuration = Number(process.env.AUDIO_TEST_NORMAL_MS || 20000);
  const normalRun = await measure(normalRunDuration, 'normal run');
  out.cases.normalRun = normalRun;
  console.log(`Normal run: peak=${normalRun.peak.toFixed(4)}, samples>1.0=${normalRun.over1}, RMS=${normalRun.rms.toFixed(4)}`);

  assert.ok(
    normalRun.peak <= 0.95,
    `Normal run peak must be <= 0.95, got ${normalRun.peak} (T049 was 1.685)`
  );
  assert.equal(
    normalRun.over1,
    0,
    `Normal run samples above 1.0 must be 0, got ${normalRun.over1} (T049 was 1,542)`
  );
  assert.ok(
    normalRun.rms >= 0.12,
    `Normal run RMS must remain lively (>= 0.12), got ${normalRun.rms} (T049 was 0.244)`
  );

  console.log('Running Case 2: Overlapping Tease + reward + pickup...');
  const overlapRun = await measure(2500, 'Tease + reward + pickup', () => {
    const g = window.__game;
    g.triggerAction('TEASE', 'audit');
    g.getSound().playBlessingPickup();
    g.getSound().playCoinPickup(8);
    g.getSound().playMultiplierUp(3);
  });
  out.cases.overlapRun = overlapRun;
  console.log(`Overlapping effects: peak=${overlapRun.peak.toFixed(4)}, samples>1.0=${overlapRun.over1}, RMS=${overlapRun.rms.toFixed(4)}`);

  assert.ok(
    overlapRun.peak <= 0.95,
    `Overlapping Tease + reward + pickup peak must be <= 0.95, got ${overlapRun.peak} (T049 was 1.946)`
  );
  assert.equal(
    overlapRun.over1,
    0,
    `Overlapping effects samples above 1.0 must be 0, got ${overlapRun.over1}`
  );

  console.log('Running Case 3: Mute within 500 ms...');
  await page.evaluate(() => window.__game.toggleAudio());
  await page.waitForTimeout(500); // 500 ms settling window
  const muteRun = await measure(1500, 'mute');
  out.cases.muteRun = muteRun;
  console.log(`Mute run: peak=${muteRun.peak.toFixed(4)}, over1=${muteRun.over1}`);

  assert.equal(
    muteRun.peak,
    0,
    `Mute peak must be 0 after 500 ms, got ${muteRun.peak}`
  );

  // Restore unmuted audio
  await page.evaluate(() => window.__game.toggleAudio());

  console.log('Running Case 4: Music slider 0 / effects slider 0...');
  // Settings is hidden during a run; return to the ready screen first.
  await page.evaluate(() => window.__game.triggerAction('RESET', 'Audio test'));
  await page.click('#btn-settings');
  await page.locator('#setting-music').fill('0');
  await page.locator('#setting-music').dispatchEvent('input');
  await page.waitForTimeout(600);

  const musicZero = await page.evaluate(() => window.__game.getSound().musicBus.gain.value);
  assert.ok(musicZero < 0.001, `Music slider 0 must set musicBus gain to 0, got ${musicZero}`);

  await page.locator('#setting-effects').fill('0');
  await page.locator('#setting-effects').dispatchEvent('input');
  await page.waitForTimeout(600);

  const effectsZero = await page.evaluate(() => window.__game.getSound().effectsBus.gain.value);
  assert.ok(effectsZero < 0.001, `Effects slider 0 must set effectsBus gain to 0, got ${effectsZero}`);

  out.cases.zeroSliders = { musicZero, effectsZero };

  // Restore sliders
  await page.locator('#setting-music').fill('100');
  await page.locator('#setting-music').dispatchEvent('input');
  await page.locator('#setting-effects').fill('100');
  await page.locator('#setting-effects').dispatchEvent('input');
  await page.click('#settings-done');

  // Verify node structure & configuration
  out.audioBus = await page.evaluate(() => {
    const s = window.__game.getSound();
    return {
      masterGain: s.masterGain ? s.masterGain.gain.value : null,
      musicGain: s.musicBus ? s.musicBus.gain.value : null,
      effectsGain: s.effectsBus ? s.effectsBus.gain.value : null,
      hasLimiter: Boolean(s.limiterNode || s.limiter),
      limiterThreshold: s.limiterNode ? s.limiterNode.threshold.value : null,
      limiterKnee: s.limiterNode ? s.limiterNode.knee.value : null,
      limiterRatio: s.limiterNode ? s.limiterNode.ratio.value : null,
      limiterAttack: s.limiterNode ? s.limiterNode.attack.value : null,
      limiterRelease: s.limiterNode ? s.limiterNode.release.value : null,
      audioCalls: window.audioCalls,
    };
  });

  assert.equal(out.audioBus.hasLimiter, true, 'DynamicsCompressorNode limiter must be active');
  assert.ok(out.audioBus.masterGain < 0.85, `Master gain must be lowered for headroom, got ${out.audioBus.masterGain}`);

  out.passed = true;
  save();
  await context.close();

  console.log('\nAll T053 audio headroom checks passed:');
  console.log(`- Normal run peak: ${normalRun.peak.toFixed(4)} <= 0.95`);
  console.log(`- Normal run samples > 1.0: ${normalRun.over1} === 0`);
  console.log(`- Normal run RMS: ${normalRun.rms.toFixed(4)} >= 0.12`);
  console.log(`- Overlapping effects peak: ${overlapRun.peak.toFixed(4)} <= 0.95`);
  console.log(`- Mute peak: ${muteRun.peak} === 0 within 500 ms`);
  console.log(`- Independent bus volume sliders: verified`);
} catch (err) {
  out.error = err.message || String(err);
  save();
  throw err;
} finally {
  await browser.close();
}
