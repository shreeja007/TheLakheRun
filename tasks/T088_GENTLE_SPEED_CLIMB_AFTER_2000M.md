# T088 — Gentle speed climb in the later laps (DESIGN APPROVED D-045; BUILT 2026-12-21; release gated on a Claude audit, D-048, ticket T091)

**Status:** Design APPROVED by the owner on 2026-12-20 (D-045: "Approve both designs"). T087 was accepted by the owner on 2026-12-20 (D-046). **Owner asked on 2026-12-21 to build it now (D-047); Codex built it on `staging` (supervisor-verified, `reports/T088_RESULT.md`).** The owner then asked (D-048) for a Claude audit first and, if all is good, to push to live (ticket T091), instead of play-testing it first. The phone play-test of Lap 1 to Lap 4 is therefore still open after release. Not committed yet. (The owner also wants "more obstacles after 2,000 m": that is a separate ticket, not part of T088, still to be designed.)
**Why:** difficulty stops rising at about 1,842 m (`src/game/Difficulty.ts`: speed cap 21 m/s, hazard rows every 1.0 s), so strong players meet no new challenge after that. The owner chose "Harder + new look" on 2026-12-20 (D-042 path). Both workers warned against sudden spikes and hazard remixes, so this is a gentle speed climb only.
**Branch (when approved):** `staging`. No commit, push or release.

## Objective
From Lap 1 (2,100 m) the base running speed rises smoothly, so players who survive that long face a real but fair challenge. **No new hazards and no change to hazard patterns.**

## Design (Claude's calls; the owner can change any of them)
1. **Speed climb:** after 2,100 m, base speed gains **+1.0 m/s for every 420 m**, smoothly (no sudden step), capped at **+3.0 m/s**. So 21 m/s at 2,100 m, 22 at 2,520 m, 23 at 2,940 m, and 24 m/s from 3,360 m (Lap 4) on.
2. **Everything else stays:** hazard pattern mix, the 1.0 s row timing (rows are spaced speed x 1.0 s apart, so the reaction time stays the same and the existing "jump 0.65 s + 0.35 s to react" rule still holds), the 17.5 m minimum spacing, tease/surge/Domain boosts, Lakhey's behaviour, shields, coins.
3. **Numbers in one place** in `Difficulty.ts` (for example `LAP_START_M`, `LAP_SPEED_STEP`, `LAP_SPEED_MAX_BONUS`) so the owner can tune after playing.
4. **Solo only.** Friend Race (1,120 m course) is not affected.
5. **Known side effect to report:** the stacked top speed (tease +3.5, rath surge +2.6, Domain +0.9 on top of base) rises from about 24.5 m/s to about 27.5 m/s at Lap 4 and later. Check visibility (Lakhey's Domain fog ends at 74 m, about 2.7 s at 27.5 m/s) and per-frame collisions at that speed.

## Out of scope
New hazard types, changes to row timing or pattern weights, a higher cap than +3.0 m/s, Lakhey changes, coins, any HUD change, adaptive difficulty ("Smart Lakhey" is parked).

## Acceptance criteria
- `runSpeedAt` is **unchanged** below 2,100 m (unit test at 0, 392, 1,842 and 2,099 m gives exactly today's values), then +1.0 m/s at 2,520 m, +2.0 at 2,940 m, and +3.0 (24 m/s) from 3,360 m onward.
- Hazard row spacing stays at least `max(17.5 m, speed x 1.0 s)` at those speeds (test).
- A teleported run at 3,400 m shows fair rows (the existing hazard-clarity and obstacle checks still pass) and nothing unavoidable.
- `npx tsc --noEmit` and `npm run build` pass; all existing checks pass (timing suites re-run alone before calling a failure real).
- The owner plays through Lap 1 to Lap 4 on a phone and says whether the climb feels right; the constants are easy to retune.

## Verification requested of the worker
Unit tests for the speed function and spacing rule, and a check that runs the preview at 3,400 m via `teleportZ`. Never loosen an existing check. Evidence in `reports/evidence/T088/`.

## Deliverables and report
Source + test changes and `reports/T088_RESULT.md` (template `reports/REPORT_TEMPLATE.md`). Do not edit `tasks/00_TASK_INDEX.md`, `LOG.md`, `START_HERE.md`, `DECISIONS.md`, `docs/10_DECISIONS.md`, `PARKING.md` or `inbox/`.

## Stop / escalation conditions
Stop and ask if the higher speed makes any hazard unavoidable, causes missed collisions, or needs a change to row timing or pattern weights.
