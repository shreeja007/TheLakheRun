// T065: before/after capture for the anime look spike (?anime=1).
// For normal and anime mode, at phone (390x844) and desktop (1280x800):
// (dark = ?anime=dark) home screen, three biomes (20 / 210 / 350 m) and a Pulu Kisi close-up.
// Records draw calls per shot and page/console errors to anime-look.json.
// Usage: UI_TEST_URL=http://127.0.0.1:4380 node scripts/capture-anime-look.mjs

import { chromium, devices } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4197';
const outDir = resolve(process.env.ANIME_EVIDENCE_DIR || 'reports/evidence/T065');
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const results = [];
const viewports = [
  { tag: 'phone', options: { ...devices['Pixel 5'], viewport: { width: 390, height: 844 } } },
  { tag: 'desktop', options: { viewport: { width: 1280, height: 800 } } },
];

for (const mode of ['normal', 'anime', 'dark']) {
  for (const vp of viewports) {
    const context = await browser.newContext({ ...vp.options, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
    await page.goto(`${origin}/${mode === 'anime' ? '?anime=1' : mode === 'dark' ? '?anime=dark' : ''}`);
    await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
    await page.waitForFunction(() => { const a = window.__pcApp; a.render(); return a.stats.drawCalls.total < 150; }, null, { timeout: 30000, polling: 250 }).catch(() => {});
    await page.waitForTimeout(2500);

    const shot = async (name) => {
      const dc = await page.evaluate(() => { window.__pcApp.render(); return window.__pcApp.stats.drawCalls.total; });
      await page.screenshot({ path: resolve(outDir, `${mode}_${vp.tag}_${name}.jpg`), type: 'jpeg', quality: 72 });
      results.push({ mode, viewport: vp.tag, shot: name, drawCalls: dc });
      console.log(`${mode} ${vp.tag} ${name}: ${dc} draw calls`);
    };

    await shot('home');
    await page.evaluate(() => {
      window.__pcApp.off('update');
      const g = window.__game;
      if (g.getState() !== 'READY') g.reset();
      g.triggerAction('START', 'test');
      const om = g.getObstacleManager();
      om.checkCollisions = () => null;
    });
    for (const [name, dist] of [['durbar', 20], ['ghat', 210], ['pine', 350]]) {
      await page.evaluate((target) => {
        const g = window.__game; let steps = 0;
        while (g.getPlayer().getTelemetry().distance < target && steps < 5000) {
          g.update(1 / 60); steps++;
          if (steps % 60 === 0) g.getGuardian().pushBack(2, 1);
        }
      }, dist);
      await shot(name);
    }
    // Pulu Kisi close-up: start a charge 25 m ahead in the right lane and let it settle.
    const pulu = await page.evaluate(() => {
      const g = window.__game; const om = g.getObstacleManager(); const p = g.getPlayer();
      if (typeof om.activatePuluCharge !== 'function') return false;
      om.activatePuluCharge(p.getZ() - 25, 1);
      for (let i = 0; i < 20; i++) g.update(1 / 60);
      return true;
    });
    if (pulu) await shot('pulu');
    // T066: speed lines and impact frame (anime mode only)
    if (mode !== 'normal') {
      const fx = await page.evaluate(async () => {
        const f = window.__animeFx; if (!f) return { missing: true };
        f.burstSpeedLines(3, 1);
        await new Promise(r => setTimeout(r, 400));
        const lines = getComputedStyle(document.getElementById('anime-speed-lines')).display;
        f.stopSpeedLines();
        const linesAfterStop = getComputedStyle(document.getElementById('anime-speed-lines')).display;
        f.triggerImpact();
        const impactDuring = getComputedStyle(document.getElementById('anime-impact-frame')).display;
        await new Promise(r => setTimeout(r, 250));
        const impactAfter = getComputedStyle(document.getElementById('anime-impact-frame')).display;
        f.burstSpeedLines(3, 1);
        return { lines, linesAfterStop, impactDuring, impactAfter };
      });
      await page.waitForTimeout(300);
      await shot('speedlines');
      await page.evaluate(() => window.__animeFx && window.__animeFx.stop());
      results.push({ mode, viewport: vp.tag, shot: 'fx-state', fx });
      console.log(`${mode} ${vp.tag} fx: ${JSON.stringify(fx)}`);
    }

    results.push({ mode, viewport: vp.tag, shot: 'errors', errors });
    await context.close();
  }
}

await browser.close();
writeFileSync(resolve(outDir, 'anime-look.json'), JSON.stringify(results, null, 2));
const errorCount = results.filter(r => r.errors).reduce((n, r) => n + r.errors.length, 0);
console.log(`Saved ${results.length} records to ${outDir}; errors: ${errorCount}`);
