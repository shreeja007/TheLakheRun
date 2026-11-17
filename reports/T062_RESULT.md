# T062 — Spectators react as Tuku passes (character phase 4b), plus the shared T058–T062 verification

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-12  
**Ticket:** `tasks/T062_SPECTATOR_REACTIONS.md` · **Branch:** `staging` (uncommitted)

## Summary
- Street spectators within about 7 m of Tuku bounce higher and faster and turn up to 75° to watch him, peaking just after he passes, then settle back to face the road.
- One transform per figure in the existing dynamic batch: no new models, no rebuilds.
- Reduced-motion users keep still spectators, as before.

**Changed files:** `src/world/StreetArt.ts` (`update(time, playerZ)`), `src/world/RoadView.ts` (passes Tuku's position).

## Shared verification (all of T058–T062, 2026-11-12)
Against a `RACE_TEST_HOOKS=1 vite preview` on port 4190, built from the final code:

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` / `npm run build` | PASS (33 offline files, 7,573,049 bytes) |
| `node scripts/test-characters.mjs` | 6/6, including check 6: spectators face the road when Tuku is far and turn when he passes |
| `npm run test:settings` | PASS (gentle vibration patterns) |
| `npm run test:blessings` | 7/7 (shield blocks the edge bump) |
| `npm run test:sensory` | 5/5 |
| `npm run test:movement`, `test:obstacles`, `test:street` | PASS |
| `npm run test:escape` | 10/10 |
| `npm run test:race`, `test:ghost` | PASS |
| `npm run test:ui` | 18 checks |
| `node scripts/test-polish.mjs` | PASS |
| `npm run test:race:server` | 20/20 |
| `npm run test:race:hosting` | 3/3 |
| GPU probe | See the T060 report: no frames over 16 ms |

Older evidence folders that the suites overwrite (T032, T034, T036, T041, T044) were restored. New runs are in `reports/evidence/T062-regression/`.

**Tested:** Windows, headless Chrome 157 (SwiftShader for the suites; Intel GPU for the probe).  
**Not tested:** real phones.

## Director approvals requested
Phone check of the whole character pass.

## Suggested next ticket
Phone check; then commit `staging` (owner's call).
