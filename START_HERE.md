# START HERE
> Every AI: read this file, DECISIONS.md and the end of LOG.md before doing anything.
> Also obey `AGENTS.md` (one authorized ticket at a time, report in `reports/TXXX_RESULT.md`).
> Two laptops work on this project. Always `git pull` on **staging** first; commit + push before switching laptops.
> Branches: **master** = live site (owner-accepted only), **staging** = all work. No other long-lived branches.

## Goal
Lakhey Run: a short, replayable, stylized 3D browser runner (desktop + mobile, no install) set in an
Indra Jatra-inspired Kathmandu street. Tuku runs; Lakhey chases (nonviolent). Done = a fun, tested
build released on the web (currently Vercel), with owner acceptance, rights/provenance cleared.

## Current phase
Polish and owner review. Dec 6-7 scope is decided (D-020..D-025), T073 is accepted (D-026), T075 is in progress (item 6 left), and T079 menu cleanup is the next step (D-031).

## Where we are now (synced 2026-12-08)
- Accepted by owner: T001-T034 (D-016) and T073 (D-026). Live site https://thelakherun.vercel.app/ = master.
- 2026-12-09: owner chose "Go live now" (D-028, T076): master = staging 35596da (T041-T075 items 1-4), before the phone playtest.
- 2026-12-10: second release (D-030, T078): master = staging f14795d (adds T075 items 5 + 7 and T077). Friend Race stays hidden on the live site (no race server). Phone check still pending; T075 item 6 still open.
- 2026-12-11: third release (D-035, T080): **live = master af56556** = the T079 menu redesign (design system `docs/14_UI_DESIGN_SYSTEM.md`, Rozha One + Baloo 2, all screens outside play; D-031..D-034). Owner accepted it after playing the local preview. Built by Codex in 3 rounds, 25/25 suites. Rollback tag `live-before-t080` = 0cf1ece.
- 2026-12-07: all work merged into **staging** (old staging_v2 / feat/* branches deleted, nothing lost).
  Fallback tag `t072-tested` = last commit with tickets + full 25/25 suite pass.
- Built with tickets, not accepted: T035-T072 (T069-T072 passed 25/25 suites headless 2026-12-04), plus T074 & T075.
- 2026-12-07: owner answered the 6 merge-audit decisions (D-020..D-025) and accepted T073 (D-026, 25/25 headless, offline 6.27 MB). T074 place research (Swayambhu & Sagarmatha) is complete in REVIEW (11 sources, keep all, no game change).
- 2026-12-08: T075 items 1-4 done on **staging**; item 7 built on the other laptop (branch `feat/t075-item7-rope-height`), merged into **staging** 2026-12-09:
  - Item 1: two-lane rath warning names open side (`GO LEFT!/GO RIGHT!`), `JUMP + DODGE`, green `OPEN` sign.
  - Item 2: same-frame safety warnings protected until delivered.
  - Item 3: rolling pots clear of rath open lane.
  - Item 4 (D-027): unshielded rolling pot hit outside Domain = pot burst + 2.2 m stumble.
  - Item 7: two-lane haul rope lowered to 0.42 m matching collider while keeping vault ease (`playerY >= 0.92`).
  - Verification after item 7: build OK (`6,269,665` B), 24/25 suites passed in batch + `test-hazard-clarity` passed solo (`108 <= 136.53`), Pulu crossings 4.2%.
- 2026-12-08..09: **T077** **DONE & ACCEPTED (D-029)**, built on the other laptop as "T076/D-028" (branch `feat/t076-friend-race-hearts-spectator`), merged into **staging** and renumbered 2026-12-09 (T076/D-028 = the go-live):
  - Friend Race 3-heart stumble recovery (`1.5 s` slowdown + `1.6 s` grace on hits 1–2; Sel Roti shield saves a heart; hit 3 eliminates runner), survivor continues to `1,120 m`, and Live Spectator Cam watches the surviving friend while keeping caught distance locked.
  - Verification: `tsc --noEmit && npm run build` (`6,276,156` B offline), **`25/25` suites passed headless** (`Pulu crossings 4.2%`, `test-race-server` `22/22`, `test-friend-race` `13/13`), report + evidence at `reports/T077_RESULT.md` & `reports/evidence/T077/`, D-029 recorded in `docs/10_DECISIONS.md` & `DECISIONS.md`.
- Not tested on a phone: T077, T075 items 1-4 and 7, anime look real-GPU frame rate (D-020), Domain harshness (D-024), iPhone/Safari.

## Next step (only ONE)
- **T075 item 6 (slow-load rath stutter)**: needs the owner's OK to start. The owner's phone check of the live site (now with the new menus) can happen any time.

## Open questions
- Lakhey's Domain: too harsh? Decide in the phone playtest (D-024).
- Older: QA-09 Lakhey fade, QA-06/QA-07; `docs/13_OPEN_QUESTIONS.md` Q01-Q16.

## Important files
- `docs/10_DECISIONS.md` - official decision log (D-001..D-035)
- `tasks/00_TASK_INDEX.md` - ticket table (up to T080; T075 item 6 pending)
- `reports/T073_RESULT.md` - accepted merge-audit fix report; `reports/T074_RESULT.md` - places research
- `reports/OVERNIGHT_POLISH_2026-12-04.md` - T069-T072 summary + 25-suite results
- `10_USER_SIMULATION_AND_PROBLEMS.md` - simulated 10-user playtest (headless, not real users)
- `docs/RELEASE_CHECKLIST.md` - automated + phone checks before release
- `docs/00_PROJECT_STATUS.md` - stale after 2026-11-18

---
Last synced: 2026-12-09 by antigravity (after the Friend Race ticket was accepted); merged with the go-live by claude 2026-12-09 (numbers T077/D-029, branches merged into staging)
