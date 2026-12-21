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
const { lapSpeedBonusAt, rowSpacingAt, runSpeedAt } = await import('../src/game/Difficulty.ts');
hooks.deregister();

test('base speed and row spacing keep their exact pre-lap values', () => {
  for (const [distance, speed, spacing] of [
    [0, 10.5, 24],
    [392, 15.2, 17.5],
    [1120, 18.112, 19.464779034482753],
    [1842, 21, 21],
    [2099, 21, 21],
  ]) {
    assert.equal(runSpeedAt(distance), speed, `speed at ${distance} m`);
    assert.equal(rowSpacingAt(distance, speed), spacing, `row spacing at ${distance} m`);
  }
});

test('base speed gains 1 m/s per lap and caps at 24 m/s', () => {
  for (const [distance, speed] of [
    [2100, 21], [2310, 21.5], [2520, 22], [2940, 23], [3360, 24], [3400, 24], [20000, 24],
  ]) {
    assert.equal(runSpeedAt(distance), speed, `speed at ${distance} m`);
    assert.equal(lapSpeedBonusAt(distance), speed - 21, `lap bonus at ${distance} m`);
  }
});

test('the late-lap speed curve is monotonic and continuous across gates', () => {
  for (let distance = 2099; distance < 3400; distance++) {
    assert.ok(runSpeedAt(distance + 1) >= runSpeedAt(distance), `speed at ${distance} m`);
  }
  const epsilon = 0.001;
  for (const gate of [2100, 2520, 2940, 3360]) {
    const atGate = runSpeedAt(gate);
    const beforeGate = runSpeedAt(gate - epsilon);
    const afterGate = runSpeedAt(gate + epsilon);
    assert.ok(beforeGate <= atGate && atGate <= afterGate, `monotonic at ${gate} m`);
    assert.ok(afterGate - beforeGate <= 2 * epsilon / 420 + 1e-12, `continuous at ${gate} m`);
  }
});

test('late-lap row spacing keeps the one-second rule and the 17.5 m floor', () => {
  for (const distance of [2100, 3000, 3400]) {
    for (const speed of [10, runSpeedAt(distance), runSpeedAt(distance) + 3.5]) {
      assert.equal(rowSpacingAt(distance, speed), Math.max(17.5, speed * 1.0), `spacing at ${distance} m and ${speed} m/s`);
    }
  }
});
