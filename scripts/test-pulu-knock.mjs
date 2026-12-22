import assert from 'node:assert/strict';
import { chromium } from 'playwright';

assert.ok(process.env.UI_TEST_URL, 'Set UI_TEST_URL to the running preview.');
const url = new URL(process.env.UI_TEST_URL);
const starts = [{ lane: -1 }, { lane: 0 }, { lane: 1 }, { lane: -1, x: -0.4 }, { lane: 1, x: 0.4 }];
// FLY_SIDE keeps its own camera throughout. The others hand off to the scoop.
const knockEnds = {
  FLY_SIDE: 1,
  STAND_STUN_CATCH: 0.36,
  LAUNCH_UP_CATCH: 0.52,
  BARREL_ROLL_CATCH: 0.46,
};

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__game && window.__pcApp));
  await page.evaluate(() => window.__pcApp.off('update'));

  const failures = [];
  for (const { lane, x } of starts) {
    for (const [style, knockEnd] of Object.entries(knockEnds)) {
      const frames = await page.evaluate(({ lane, x, style }) => {
        const game = window.__game;
        const player = game.getPlayer();
        game.reset(42);
        game.retry();
        player.snapToLane(lane);
        if (x !== undefined) player.currentX = x;
        player.teleportZ(-100);
        game.forcedPuluClashStyle = style;
        game.catchRunner(game.getRunDistance(), 'PULU_KISI_CROSSING', lane, { puluMode: 'CROSS' });

        const duration = game.caughtSequenceTimer;
        const frames = [];
        for (let frame = 0; frame < 240 && player.getCaughtProgress() < 0.99; frame++) {
          game.update(1 / 60);
          frames.push({
            // The player's progress restarts at the handoff to the scoop.
            sequenceProgress: 1 - Math.max(0, game.caughtSequenceTimer / duration),
            caughtProgress: player.getCaughtProgress(),
            playerX: player.getX(),
            cameraX: player.cameraEntity.getPosition().x,
          });
        }
        return frames;
      }, { lane, x, style });

      const label = `lane ${lane}${x === undefined ? '' : ` (mid-change x=${x})`} ${style}`;
      const last = frames.at(-1);
      if (!(last?.caughtProgress >= 0.99)) failures.push(`${label} did not finish: ${JSON.stringify(last)}`);
      // From an outer lane the knock must go toward the road centre, never further out.
      const outer = x === undefined && lane !== 0;
      const offendingFrame = frames.findIndex(({ playerX, cameraX, sequenceProgress }) =>
        !(Math.abs(playerX) <= 2.9 && cameraX >= -3.1 &&
          (sequenceProgress >= knockEnd || Math.abs(cameraX) <= 3.05) &&
          (!outer || sequenceProgress >= knockEnd || playerX * lane <= 2.05)));
      if (offendingFrame !== -1) {
        failures.push(`${label} frame ${offendingFrame + 1}: ${JSON.stringify(frames[offendingFrame])}`);
      }
      if (outer && style === 'FLY_SIDE' && !(last?.playerX * lane <= -2.4)) {
        failures.push(`${label} did not land across the street: ${JSON.stringify(last)}`);
      }
    }
  }
  assert.equal(failures.length, 0, `Pulu knock bounds failed:\n${failures.join('\n')}`);
  console.log('PASS Pulu knock bounds for all four styles across three lanes and two mid-change starts');
} finally {
  await browser.close();
}
