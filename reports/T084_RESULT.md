# T084 — River current always carries Tuku downstream

## Summary
Completed, pending owner acceptance. Built by Claude directly (one-line fix, a worker handoff would cost more).

## Changed files
- `src/game/GameManager.ts` (`catchRunner`, RIVER_GAP branch): sweep direction is always `+1` (screen right), matching the river and bridge-chasm foam, which moves to +X (`SpecialCrossingsManager.ts` ~:404 and ~:419). Before: `x >= 0 ? 1 : -1`, so a fall from the left lane drifted left, against the flow. Bridge-edge falls use the same branch.
- Not changed: sweep distance (5.8 m), animation, camera, splash, Pulu fly-away.

## Verification commands and results
- `npx tsc --noEmit` + `npm run build`: PASS (offline snapshot 37 files, 6,346,177 B).
- `test:obstacles`, `test:qa-fixes`, `test:environment`, `test:characters` against `vite preview` (RACE_TEST_HOOKS=1): 4/4 PASS. No suite asserts the sweep direction.
- Built-in browser (desktop size), new build loaded after clearing the offline copy: started a run, forced a river catch per lane. Left lane: x -2.00 -> +0.75 after 1 s; middle and right lanes also moved to +X.

## Browser and device tests
Desktop headless/in-app browser only. Real phone and iPhone/Safari untested.

## Assumptions, defects and blockers
- The river has no rotation, and +X is screen right with the chase camera looking down -Z.
- Players whose browser holds the old offline copy may need one more reload to get the new build.

## Director approvals requested
Accept T084 after watching a left-lane river fall.

## Suggested next ticket
None needed for this item.
