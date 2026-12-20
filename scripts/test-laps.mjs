import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { LAP_BONUS_POINTS, lapAt, parsePracticeStart } from '../src/game/Laps.ts';
import { ScoreManager } from '../src/game/ScoreManager.ts';

// The app's TypeScript imports are extensionless and normally resolved by Vite.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/src/game/ProgressionManager.ts') &&
        (specifier === './Settings' || specifier === './Laps')) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});
const { ProgressionManager } = await import('../src/game/ProgressionManager.ts');
hooks.deregister();

test('laps begin at 2,100 m and repeat every 420 m', () => {
  for (const [distance, lap] of [[0, 0], [2099, 0], [2100, 1], [2519, 1], [2520, 2], [2940, 3], [3360, 4]]) {
    assert.equal(lapAt(distance), lap, `${distance} m`);
  }
});

test('practice accepts only decimal distances in range', () => {
  for (const value of [null, '', ' ', '-1', 'Infinity', 'NaN', '0x100', '2040m', '20000.1']) {
    assert.equal(parsePracticeStart(value), undefined, String(value));
  }
  assert.equal(parsePracticeStart('0'), 0);
  assert.equal(parsePracticeStart('2040'), 2040);
  assert.equal(parsePracticeStart('20000'), 20000);
});

test('practice leaves saved run records, wallet, missions, charm and rank intact', (t) => {
  const bestDistanceKey = 'lakhey_run_best_distance';
  const progressKey = 'lakhey-run.progression.v1';
  const saved = new Map([
    [bestDistanceKey, '1120.0'],
    ['lakhey_run_best_coins', '12'],
    ['lakhey_run_best_total_score', '1240'],
    [progressKey, JSON.stringify({
      walletCoins: 60,
      starterShields: 1,
      activeMissionIds: ['vault_3', 'coins_20', 'slide_3'],
      completedMissionIds: ['vault_3'],
      nextMissionCursor: 3,
      bestRankMeters: 1120,
    })],
  ]);
  const before = new Map(saved);
  const writes = [];
  const storage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => { writes.push(key); saved.set(key, value); },
    removeItem: key => { writes.push(key); saved.delete(key); },
  };
  const globals = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  globalThis.window = { localStorage: storage };
  t.after(() => {
    delete globalThis.window;
    if (globals) Object.defineProperty(globalThis, 'localStorage', globals);
    else delete globalThis.localStorage;
  });

  let practice = true;
  const scores = new ScoreManager(() => practice);
  const progression = new ProgressionManager(() => practice);
  const missions = structuredClone(progression.getActiveMissions());
  progression.startRun();
  assert.equal(progression.consumeStarterShield(), false);
  assert.equal(progression.buyStarterShield().ok, false);
  assert.equal(progression.selectOrBuySkin('crimson').ok, false);
  progression.awardCoins(60);
  progression.recordMetric('coins', 25);
  scores.addCoin(25);
  assert.equal(scores.addSkillBonus(150), 150);
  assert.equal(scores.addSkillBonus(LAP_BONUS_POINTS), 1000);
  assert.equal(scores.checkInRunRecord(2520).isNewRecord, false);
  assert.deepEqual(scores.registerScore(2520), {
    isNewRecord: false, best: 1120, isNewCoinRecord: false, bestCoins: 12,
    totalScore: 3670, isNewTotalScoreRecord: false, bestTotalScore: 1240, bonusScore: 1150,
  });
  assert.deepEqual(progression.finalizeRun(25, 2520), { earnedNewCoins: 0 });
  assert.equal(progression.getSoloRankTitle(2099), 'Guardian Legend (2,000m+)');
  assert.equal(progression.getSoloRankTitle(2520), 'Guardian Legend · Lap 2');
  assert.equal(progression.getSoloRankTitle(), 'Festival Torana Master (1,120m+)');
  assert.equal(progression.getWalletCoins(), 60);
  assert.equal(progression.getStarterShieldCount(), 1);
  assert.deepEqual(progression.getActiveMissions(), missions);
  assert.deepEqual(writes, []);
  assert.deepEqual(saved, before);

  practice = false;
  scores.resetRun();
  assert.equal(scores.registerScore(2520).isNewRecord, true);
  assert.equal(saved.get(bestDistanceKey), '2520.0');
  progression.startRun();
  progression.finalizeRun(25, 2520);
  assert.equal(progression.getWalletCoins(), 85);
  assert.notDeepEqual(progression.getActiveMissions(), missions);
  assert.equal(progression.getBazaarRankText(), 'Rank: Guardian Legend · Lap 2');
  assert.equal(new ProgressionManager().getBestRankMeters(), 2520);
});
