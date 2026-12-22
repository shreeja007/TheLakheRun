import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Vite resolves the app's extensionless TypeScript imports in the browser.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/src/game/Difficulty.ts') && specifier === './Laps') {
      return nextResolve('./Laps.ts', context);
    }
    return nextResolve(specifier, context);
  },
});
const { lapDoubleShiftAt, rowPatternWeightsAt } = await import('../src/game/Difficulty.ts');
hooks.deregister();

// Full-precision values from the pre-T090 calculation.
const plateau = { puluKisi: 0.07, slidingGate: 0.18, single: 0.18000000000000002, double: 0.35, squeeze: 0.22 };

test('weights are bit-identical through the start of the first lap', () => {
  assert.deepEqual(rowPatternWeightsAt(0), {
    puluKisi: 0.07, slidingGate: 0.205, single: 0.425, double: 0.30, squeeze: 0,
  });
  assert.deepEqual(rowPatternWeightsAt(1842), {
    ...plateau, single: 0.18000000000000005, squeeze: 0.21999999999999997,
  });
  for (const distance of [2099, 2100]) {
    assert.deepEqual(rowPatternWeightsAt(distance), plateau, `weights at ${distance} m`);
    assert.equal(lapDoubleShiftAt(distance), 0);
  }
});

test('only single and double weights change, linearly through the third lap and then capped', () => {
  for (const [distance, shift] of [
    [2100, 0], [2310, 0.01], [2520, 0.02], [2730, 0.03], [2940, 0.04],
    [3150, 0.05], [3360, 0.06], [3361, 0.06], [10000, 0.06],
  ]) {
    assert.equal(lapDoubleShiftAt(distance), shift, `shift at ${distance} m`);
    assert.deepEqual(rowPatternWeightsAt(distance), {
      ...plateau, single: plateau.single - shift, double: plateau.double + shift,
    }, `weights at ${distance} m`);
  }
});

test('all weights are non-negative and sum to one across the curve', () => {
  for (let distance = 0; distance <= 10000; distance++) {
    const weights = Object.values(rowPatternWeightsAt(distance));
    assert.ok(weights.every(weight => weight >= 0), `negative weight at ${distance} m`);
    assert.ok(Math.abs(weights.reduce((sum, weight) => sum + weight, 0) - 1) <= Number.EPSILON,
      `weights do not sum to one at ${distance} m`);
  }
});
