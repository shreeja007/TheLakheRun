# T056 — Character glitches when the Sel Roti shield takes a hit

**State:** AUTHORIZED 2026-11-17 by the Game Director (playtest report: "when our character gets the shield and clashes into an obstacle, the character is bugging — check, verify and if yes fix").
**Base:** current branch `claude/staging-work`. Do not switch branches, commit or push.

## Rules

- Read `AGENTS.md` first. Touch only what the fix needs, most likely `src/game/GameManager.ts` (shield branch around the `prasadShieldActive` hit handling), `src/runner/PlayerController.ts`, `src/world/ObstacleManager.ts`; plus a new `scripts/test-shield-hit.mjs`, a `test:shield` entry in `package.json`, `reports/T056_RESULT.md`, `reports/evidence/T056/`, and a T056 row in `tasks/00_TASK_INDEX.md`.
- Do not change shield rules (one hit absorbed, 1.2 s grace, Lakhey push-back), scoring, speeds, hitboxes of unshielded play, or other power-ups.

## 1. Reproduce first (before changing code)

With the production build in Playwright at 390×844, give Tuku the shield (`collectedShield` path / existing test hooks in `scripts/test-blessings.mjs`) and run him straight into **each of the nine hazard types** in his lane, including while mid-lane-change, mid-jump and mid-slide. For 2.5 s after contact record every frame: player x/y/z, lane/target lane, speed, state, jump/slide/dodge/stumble flags, visible pose or animation state, camera position, and whether the hit obstacle is still enabled/solid. Save a short screenshot strip (e.g. every 100 ms for 1 s) for the worst case.

Write down exactly what "bugging" is: e.g. Tuku running through a still-solid object, snapping/teleporting, a pose stuck after `flashCollision`, speed stall from hitstop, camera jerk, a second hit after the grace ends while still inside the obstacle, lane change cancelled, etc. If you find **no** defect, stop and report the data instead of changing code.

## 2. Fix

Fix the defects you found with the smallest change. Expected behaviour after the shield takes a hit:
- The hit obstacle visibly breaks or is cleared out of Tuku's way (reuse existing break effects, e.g. the flag break-through, pot smash), so he never runs through a solid-looking object.
- Tuku keeps running in his lane at normal pace; position is continuous (no jump > normal per-frame movement), pose returns to the normal run within 0.4 s, any lane change/jump/slide in progress completes normally.
- No second hit from the same obstacle; after the 1.2 s grace a real new hazard still catches him normally.

## Tests: `scripts/test-shield-hit.mjs` (must pass)

For each of the nine hazard types, standing, mid-lane-change, mid-jump and mid-slide where the hazard can be hit in that state:

| Check | Expected |
|---|---|
| State 1.5 s after contact | RUNNING, shield gone |
| Frame-to-frame x/z movement | never more than 1.5× the normal per-frame movement at that speed |
| Pose | normal run flags restored within 0.4 s |
| Obstacle after contact | disabled, broken or non-solid for the player |
| Second hazard 2 s later, no shield | normal catch/game over |

Evidence (JPEG ~70, under 2 MB): before/after strips of the worst case.

## Done means

1. `npm run build` passes.
2. Against a preview with the race plugin and `RACE_TEST_HOOKS=1`: `test:shield`, `test:blessings`, `test:obstacles`, `test:movement`, `test:hazard-clarity`, `test:sensory`, `test:hud`, `test:first-minute`. Say exactly what you could not run.
3. `reports/T056_RESULT.md` from the template, with the reproduction data summary (what the bug was) and before/after numbers.
4. Final message under 150 words: what the bug was, files changed, tests with counts, anything unverified. No code.
