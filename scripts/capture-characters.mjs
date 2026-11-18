// Character evidence capture (T059–T062): in-game phone views of Tuku and Lakhey, action poses and
// close-up turnarounds. Usage: node scripts/capture-characters.mjs <output-dir>
// Runs against a production preview (default http://127.0.0.1:4190, or UI_TEST_URL).
import { chromium, devices } from 'playwright';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const origin = process.env.UI_TEST_URL || 'http://127.0.0.1:4190';
const out = resolve(process.argv[2] || 'reports/evidence/characters');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => localStorage.setItem('lakhey-run.controls.v1', 'seen'));
await page.goto(origin);
await page.waitForFunction(() => Boolean(window.__game));
await page.waitForTimeout(2500); // models and textures
const shot = async name => { await page.evaluate(() => window.__pcApp.render()); await page.screenshot({ path: `${out}/${name}.png` }); };
const step = (frames, before) => page.evaluate(({ frames, before }) => {
  const g = window.__game;
  if (before) (0, eval)(before)(g);
  for (let i = 0; i < frames; i++) g.update(1 / 60);
}, { frames, before });

await page.evaluate(() => window.__pcApp.off('update'));
await shot('00-ready');
await page.click('#btn-play');
await step(20, 'g => { g.getObstacleManager().checkCollisions = () => null; g.getObstacleManager().nextSpawnZ = -1e6; }');
await shot('01-intro');
await step(140);
await shot('02-running');
// Phase 1 action poses
await step(14, 'g => g.getPlayer().triggerLookBack()');
await shot('03-look-back');
await step(60);
await step(16, 'g => g.getPlayer().triggerCheer()');
await shot('04-cheer');
await step(60);
await step(6, "g => g.triggerAction('RIGHT', 'capture')");
await step(30);
await step(5, "g => g.triggerAction('RIGHT', 'capture edge')");
await shot('05-edge-stumble');
await step(150); // let reactions finish so the turnaround shows the plain run pose

// Studio turnarounds: HUD and world hidden, neutral background. Angle 0 = camera behind (+Z side).
const studio = on => page.evaluate(on => {
  const app = window.__pcApp;
  document.querySelectorAll('#overlay, #hud, .hud, #controls').forEach(e => { e.style.visibility = on ? 'hidden' : ''; });
  for (const name of ['RoadRoot', 'ObstaclesRoot', 'CollectiblesRoot', 'BlessingsRoot', 'ParticleFxRoot', 'BestMarkerRoot', 'SkyDome']) {
    const e = app.root.findByName(name);
    if (e) e.enabled = !on;
  }
  const cam = app.root.findComponents('camera')[0];
  if (on) {
    window.__savedClear = cam.clearColor.clone();
    window.__savedFog = app.scene.fog.type;
    cam.clearColor = cam.clearColor.clone().set(0.80, 0.78, 0.74, 1);
    app.scene.fog.type = 'none';
  } else {
    cam.clearColor = window.__savedClear;
    app.scene.fog.type = window.__savedFog;
  }
}, on);
const orbit = async (label, which, dist, height, angles) => {
  await page.evaluate(which => {
    const g = window.__game;
    g.getGuardian().entity.enabled = which === 'lakhey';
    g.getPlayer().entity.enabled = which === 'tuku';
  }, which);
  for (const a of angles) {
    await page.evaluate(({ which, dist, height, a }) => {
      const app = window.__pcApp; const g = window.__game;
      const t = (which === 'tuku' ? g.getPlayer().entity : g.getGuardian().entity).getPosition();
      const cam = app.root.findComponents('camera')[0].entity;
      const rad = a * Math.PI / 180;
      cam.setPosition(t.x + Math.sin(rad) * dist, height, t.z + Math.cos(rad) * dist);
      cam.lookAt(t.x, height * 0.72, t.z);
    }, { which, dist, height, a });
    await shot(`${label}-${a}`);
  }
};
await studio(true);
await orbit('tuku', 'tuku', 2.6, 1.0, [180, 135, 90, 0, 270]);
await orbit('lakhey', 'lakhey', 4.4, 1.5, [180, 135, 90, 0, 270]);
await page.evaluate(() => { const g = window.__game; g.getGuardian().entity.enabled = true; g.getPlayer().entity.enabled = true; });
await studio(false);

await step(50, 'g => g.getGuardian().surgeCloser(1.9)');
await shot('06-lakhey-close');
// Lakhey's three hops (T060): top of the first hop, in game and from the side
await step(12, 'g => g.getGuardian().triggerTripleHop()');
await shot('06b-lakhey-hop');
await studio(true);
await orbit('lakhey-hop', 'lakhey', 4.4, 1.5, [135]);
await page.evaluate(() => { const g = window.__game; g.getGuardian().entity.enabled = true; g.getPlayer().entity.enabled = true; });
await studio(false);
await step(60);

// Catch sequence (repeat edge bump)
await step(30, "g => { g.triggerAction('RIGHT', 'c'); g.triggerAction('RIGHT', 'c'); }");
await shot('07-catch-a');
await step(50);
await shot('08-catch-b');
console.log(JSON.stringify({ out, errors }));
await browser.close();
if (errors.length) process.exit(1);
