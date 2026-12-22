# T090 — More obstacles after 2,000 m (APPROVED, D-049; BUILT 2026-12-22, awaiting owner play-test)

**Status:** LIVE since 2026-12-22 (released via T095).

**Earlier status:** APPROVED by the owner on 2026-12-22 (D-049: "lets start T090"). T088 is built and live; the owner's phone play-test of it was not reported. Build on `staging`; no commit, push or release.
**Why:** the owner asked on 2026-12-21 (D-047) for more obstacles as progress after 2,000 m. Difficulty is flat after about 1,842 m. Research and code map: `inbox/2026-12-21_claude_idea-more-obstacles-after-2000m.md` (and `inbox/2026-12-20_claude_idea-step-ripple-and-post-2000m.md`).
**Branch (when approved):** `staging`. No commit, push or release.
**Touches `Difficulty.ts` like T088, so it is built after T088, never at the same time.**

## Objective
After 2,100 m, a larger share of hazard rows block two lanes instead of one, rising lap by lap. **Same hazard types, same art, same 1.0 s row time, same speed rules.**

## Design (Claude's calls; the owner can change any of them)
1. **What changes:** `rowPatternWeightsAt` (src/game/Difficulty.ts). From 2,100 m, move **2 percentage points per 420 m from single rows to double rows**, smoothly (no step), capped at **+6 points**. At plateau today: single 18 / double 35 / squeeze 22 / gate 18 / Pulu 7. At Lap 4 (3,360 m) and later: single 12 / double 41, the rest unchanged.
2. **Stays the same:** row time and spacing, hazard types, squeeze, sliding gates, Pulu Kisi and charge frequency, rath and bridge rules, coins, shields, Lakhey. Solo only; below 2,100 m the weights are exactly today's.
3. **Numbers in one block** in `Difficulty.ts` (for example `LAP_DOUBLE_SHIFT_PER_LAP`, `LAP_DOUBLE_SHIFT_CAP`), reusing `LAP_START_M` / `LAP_LENGTH_M` from `Laps.ts`.
4. **Honest expectation:** this is a modest change. At full effect about 6 rows in every 100 change from one blocked lane to two (single rows drop by a third). An earlier draft said "1 row in 6", which was wrong. Players will feel more lane switching, not a new kind of danger. If it feels too mild after play, the next steps are a bigger cap or a squeeze increase (jump/slide chains, higher risk), each as its own approved change.

## Options the owner can pick instead (not recommended first)
- **B, stronger:** also raise squeeze rows from 22% to 28% by Lap 4. More jump/slide chains; needs the same simulation test plus a chain check.
- **C, events:** more Pulu Kisi crossings (7% to 10%) or more charges. Changes the feel of special events, not row density.
- **Not recommended:** denser rows (shorter row time) or extra hazards inside one row. They remove the 0.35 s reaction margin or the only escape lane.

## Out of scope
New hazard types or art, row time, speed (T088), HUD, coins, Friend Race, adaptive difficulty.

## Acceptance criteria
- Weights unchanged below 2,100 m (unit test at 0, 1,842 and 2,099 m); shift of exactly +2 points per 420 m after, capped at +6; weights always sum to 1 and none negative (unit test at 2,100 / 2,520 / 3,360 / 10,000 m).
- A new headless fairness check (`scripts/test-late-rows.mjs` or similar) generates thousands of seeded rows and consecutive-row sequences around 3,400 m at base speed 24 and tease-boosted 27.5 m/s, using the game's real lateral movement, jump and slide timing, and asserts a legal path exists between every pair of consecutive rows. If it finds an unwinnable sequence, stop and report; do not hide it.
- `npx tsc --noEmit`, `npm run build` and all existing checks pass (timing suites re-run alone before calling a failure real); the existing checks are never loosened.
- Teleported run at 3,400 m (`?start=3400`) shows fair rows and nothing unavoidable. The owner plays Lap 1 to Lap 4 on a phone and says whether it feels right.

## Deliverables and report
Source + test changes and `reports/T090_RESULT.md` (template `reports/REPORT_TEMPLATE.md`), evidence in `reports/evidence/T090/`. Do not edit `tasks/00_TASK_INDEX.md`, `LOG.md`, `START_HERE.md`, `DECISIONS.md`, `docs/10_DECISIONS.md`, `PARKING.md` or `inbox/`.

## Stop / escalation conditions
Stop and ask if the simulation finds an unwinnable sequence, if the bridge or river timing (8 m hazard spacing, fixed 22 m warnings) breaks at 24-27.5 m/s, or if the change needs a different row time.
