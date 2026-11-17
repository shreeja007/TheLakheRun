# T048 — Gentle vibration on big moments; shield blocks the edge bump

**Implementation state:** COMPLETE  
**Director review state:** PENDING (phone feel check)  
**Date:** 2026-11-11  
**Ticket:** `tasks/T048_GENTLE_HAPTICS_AND_EDGE_SHIELD.md`  
**Branch:** `staging` (not committed or pushed at time of writing; `master` untouched)

## Summary

Two owner decisions from the T047 questions:

1. **Vibration: big moments only, gently**, so players get used to it and never think the phone is faulty.
2. **The Sel Roti shield also blocks the edge bump** that would otherwise end the run.

### Vibration before and after

| Moment | Before (T039/T045/T046) | After (T048) |
|---|---|---|
| First edge bump (Lakhey closer) | 45 ms | 30 ms |
| Flag brush (Lakhey closer) | 45 ms | 30 ms |
| Food power-up pickup | 24 / 32 / 28 ms pattern | 25 ms |
| Shield used up | 45 / 35 / 75 ms pattern | 30 / 40 / 30 ms pattern |
| Lakhey catches Tuku | 70 / 50 / 140 ms pattern | 40 / 60 / 60 ms pattern |
| Every landing | 16 ms | none |
| Every close Lakhey footstep (≤ 2.6 m) | 18–32 ms | none |
| Close call and razor vault | 20 ms | none |
| Tease dare | 45 ms | none |

No single pulse is longer than 60 ms. The Settings vibration switch still turns all of it off.

### Shield and the edge bump

- Bumping a road edge twice before Lakhey drops back still ends the run.
- With the Sel Roti shield, that second bump now uses up the shield, exactly as an obstacle hit does: the "SHIELD USED UP!" callout, the effects and gentle vibration, Lakhey pushed back, and a 1.2 s grace window.
- During the grace window, a repeat edge bump only warns.
- Obstacle hits and edge bumps now share one `useShield()` path, so the shield behaves the same in both cases.

## Changed files

| Path | Why changed |
|---|---|
| `src/game/Haptics.ts` | Gentle patterns; unused cues (landing, footstep, near miss) removed |
| `src/game/GameManager.ts` | Small-moment vibration calls removed; `useShield()` shared by obstacle hits and the edge bump |
| `scripts/test-settings.mjs` | New patterns; a jump and landing must not vibrate |
| `scripts/test-sensory-juice.mjs` | Footsteps and landings must not vibrate |
| `scripts/test-blessings.mjs` | New check 7: the shield blocks the catching edge bump, and without it the bump still catches |
| `tasks/T048_*.md`, `tasks/00_TASK_INDEX.md`, `reports/T048_RESULT.md` | Tracking |

Not changed: obstacle rules, race logic, sounds, camera shake and visuals.

## Verification

- `npx tsc --noEmit -p .`: PASS. `npm run build`: PASS (33 offline files, 7,390,044 bytes).
- Against a `RACE_TEST_HOOKS=1 vite preview` on port 4190, all pass:
  - `test:settings` and `test:movement`
  - `test:blessings`: 7/7, including the new edge-bump shield check
  - `test:sensory`: 5/5
  - `test:obstacles`, `test:escape` (10/10) and `test:ui` (18 checks)
- `test:escape` first timed out joining a race room. The preview server had been started before the rebuild, so it carried the old build ID and refused the new client. After restarting the preview it passed 10/10. This is a test-setup issue, not a game bug.
- Evidence: `reports/evidence/T048/` (blessings `05-edge-bump-shield.png`, plus summaries). Older T032/T044 evidence that the suites overwrite was restored.

## Browser and device tests

- Tested: Windows, headless Chrome 157. The vibration API was recorded, not felt.
- Not tested: real phones. Vibration strength varies a lot between Android phones; iPhone browsers don't vibrate at all.

## Director approvals requested

1. On an Android phone, do the five remaining vibrations feel noticeable but calm?
2. Does the shield saving you from the edge bump feel fair?

## Suggested next ticket

Phone check of `staging`, then T047 and T048 acceptance. Character options are listed in the chat summary. Not started.
