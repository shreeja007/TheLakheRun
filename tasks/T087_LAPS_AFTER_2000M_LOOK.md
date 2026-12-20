# T087 — Laps after 2,000 m: new look and lap banners (APPROVED, D-045)

**Status:** APPROVED by the owner on 2026-12-20 (D-045: "Approve both designs"), including the optional `?start=2040` practice start (the owner did not veto it). Build authorized on `staging`.
**Update 2026-12-20:** BUILT by Codex on `staging` (one correction round for the lamp colours) and verified by the supervisor: all 28 checks pass, see `reports/T087_RESULT.md`. **ACCEPTED by the owner on 2026-12-20 after playing it (D-046); released to live with T086 in T089.** To try it: open the game with `?start=2090` (starts 10 m before Lap 1 and skips Lakhey's Domain; saves nothing) or `?start=2040` (starts inside the Domain).
**Why:** players reach 2,000 m easily. The street look is locked from 840 m (loop 2): `src/main.ts` 914-919 and `RoadView.setAtmosphereCycle` clamps to 0..2 (`RoadView.ts` 1958-1961). The last rank is 2,000 m, and nothing happens after it (`GameManager.ts` 1035-1057). Idea check: `inbox/2026-12-20_claude_idea-step-ripple-and-post-2000m.md`. Path: D-042. Owner chose "Harder + new look" on 2026-12-20: this ticket is the **look**, T088 is the **harder** part.
**Branch (when approved):** `staging`. No commit, push or release.

## Objective
After 2,000 m, every 420 m loop is a numbered **Lap** with its own lamp colours, a banner and bell, a score bonus and a rank title. **Danger does not change in this ticket** (that is T088).

## Design (Claude's calls; the owner can change any of them)
1. **Where laps start:** Lap n begins at 2,100 + 420 x (n-1) m, so Lap 1 = 2,100 m, Lap 2 = 2,520 m, Lap 3 = 2,940 m. 2,100 m is the start of loop 6 and a Torana gate, and Lakhey's Domain (2,035-2,098 m) ends just before it. Solo runs only; never in Friend Race.
2. **Banner and bell:** crossing a lap start reuses the existing milestone callout, bell (`playGhantiBellChime`) and celebration FX used at 420 / 1,120 / 2,000 m: "LAP n" with the points, once per lap per run.
3. **Lamp colours:** from Lap 1, the street lanterns, Newar window glow and arch lanterns rotate through 3 palettes (Lap 1 rose-marigold, Lap 2 lotus blue-white, Lap 3 saffron-red, then repeat). Same brightness as the current "Grand Lamp Procession" so the road stays easy to read. Sky, fog, sun and Lakhey's Domain look stay as they are. Blend over about 1 s if cheap, otherwise switch instantly like the existing loop changes.
4. **Score:** +500 base points per lap through the same path the Torana gates use (150 base points each). **No coins** (D-021).
5. **Rank title:** a run that reaches Lap n shows "Guardian Legend · Lap n" where the rank shows today (`ProgressionManager.getSoloRankTitle`, `SOLO_RANKS`).
6. **Practice start (approved, D-045):** a URL flag `?start=2040` starts a solo run at 2,040 m so the laps (and T088) can be tested without running 2,000 m first. It must save nothing (no best run, coins, missions or rank) and shows a small "Practice" tag. The worker must find every place a run is saved and add a test that proves the best run is unchanged. Leave it out if the owner says no.

## Out of scope
Speed or hazard changes (T088), coins, new sky or fog colours, new art or models, a HUD lap counter, music changes, Friend Race, changing the existing 2,000 m coin payout.

## Acceptance criteria
- Below 2,100 m nothing changes: the 420 / 1,120 / 2,000 m milestones, the loop looks and the Toranas behave exactly as today.
- Crossing 2,100 m shows the "LAP 1" banner and bell once and adds the points; 2,520 m shows Lap 2; lamp colours change each lap and repeat after Lap 3, with the road still readable at 390 x 844.
- A pure helper `lapAt(distance)` returns 0 below 2,100 m and 1, 2, 3... after, covered by a unit test (including 2,099 / 2,100 / 2,519 / 2,520 m).
- The rank text shows "Guardian Legend · Lap n" after a run of 2,100 m or more.
- `npx tsc --noEmit` and `npm run build` pass; all 26 existing checks pass (timing suites re-run alone before calling a failure real).
- Screenshots at desktop and 390 x 844 of the banner and each of the 3 lamp palettes. The owner plays it on a phone before acceptance.

## Verification requested of the worker
Add one new check (`scripts/test-laps.mjs`, for example by using `PlayerController.teleportZ` in the preview) that crosses 2,100 and 2,520 m. Never loosen an existing check. Evidence in `reports/evidence/T087/`.

## Deliverables and report
Source + test changes and `reports/T087_RESULT.md` (template `reports/REPORT_TEMPLATE.md`). Do not edit `tasks/00_TASK_INDEX.md`, `LOG.md`, `START_HERE.md`, `DECISIONS.md`, `docs/10_DECISIONS.md`, `PARKING.md` or `inbox/`.

## Stop / escalation conditions
Stop and ask if a lamp palette makes hazards harder to read, if the colour change needs sky or fog changes, or if the practice flag would touch saved progress in a way that is not clearly safe. Note for the report: the 2,000 m callout shows 300 points but only credits the coins (`GameManager.ts` ~1051); do not change it, just mention it.
