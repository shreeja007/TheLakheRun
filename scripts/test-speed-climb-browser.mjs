import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

assert.ok(process.env.UI_TEST_URL, 'Set UI_TEST_URL to the running preview.');
const url = new URL(process.env.UI_TEST_URL);
url.searchParams.set('start', '3400');
const evidence = resolve('reports/evidence/T088');

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game));
  await page.locator('#btn-play').click();
  await page.waitForFunction(() => {
    const game = window.__game;
    return game.getState() === 'RUNNING' && game.getRunDistance() > 3402;
  });
  const run = await page.evaluate(() => {
    const game = window.__game;
    return {
      practice: game.isPracticeRun(),
      tease: game.isTeaseBoostActive(),
      surge: game.rathSurgeTimer > 0,
      domain: game.isLakheyDomainActive(),
      speed: game.getPlayer().getSpeed(),
    };
  });
  assert.deepEqual(run, { practice: true, tease: false, surge: false, domain: false, speed: 24 });

  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: resolve(evidence, 'practice-3400.jpg'), type: 'jpeg', quality: 65 });
  assert.deepEqual(errors, []);
  console.log('PASS 3,400 m practice run starts at a base speed of 24 m/s with no page errors');
} finally {
  await browser.close();
}
