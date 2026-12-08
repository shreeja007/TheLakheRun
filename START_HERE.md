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
Polish and owner review. Dec 6-7 scope is decided (D-020..D-025), T073 is accepted (D-026), and T075 is in progress (items 1-4 and 7 done; items 5-6 remaining).

## Where we are now (synced 2026-12-08)
- Accepted by owner: T001-T034 (D-016) and T073 (D-026). Live site https://thelakherun.vercel.app/ = master (T040).
- 2026-12-07: all work merged into **staging** (old staging_v2 / feat/* branches deleted, nothing lost).
  Fallback tag `t072-tested` = last commit with tickets + full 25/25 suite pass.
- Built with tickets, not accepted: T035-T072 (T069-T072 passed 25/25 suites headless 2026-12-04), plus T074 & T075.
- 2026-12-07: owner answered the 6 merge-audit decisions (D-020..D-025) and accepted T073 (D-026, 25/25 headless, offline 6.27 MB). T074 place research (Swayambhu & Sagarmatha) is complete in REVIEW (11 sources, keep all, no game change).
- 2026-12-08: T075 items 1-4 done on **staging**; item 7 built on short-lived branch **feat/t075-item7-rope-height** (branched from staging `360ac3b`, awaiting merge into staging):
  - Item 1: two-lane rath warning names open side (`GO LEFT!/GO RIGHT!`), `JUMP + DODGE`, green `OPEN` sign.
  - Item 2: same-frame safety warnings protected until delivered.
  - Item 3: rolling pots clear of rath open lane.
  - Item 4 (D-027): unshielded rolling pot hit outside Domain = pot burst + 2.2 m stumble.
  - Item 7: two-lane haul rope lowered to 0.42 m matching collider while keeping vault ease (`playerY >= 0.92`).
  - Verification after item 7: build OK (`6,269,665` B), 24/25 suites passed in batch + `test-hazard-clarity` passed solo (`108 <= 136.53`), Pulu crossings 4.2%.
- Not tested on a phone: T075 items 1-4 and 7, anime look real-GPU frame rate (D-020), Domain harshness (D-024), iPhone/Safari.

## Next step (only ONE)
- Playtest T075 (items 1-4, item 7 lowered haul ropes, Domain harshness) on PC/phone, review T074, then authorize T075 items 5-6 (friend-race barricades, slow-load rath hitch) before master + deploy.

## Open questions
- Lakhey's Domain: too harsh? Decide in the phone playtest (D-024).
- Older: QA-09 Lakhey fade, QA-06/QA-07; `docs/13_OPEN_QUESTIONS.md` Q01-Q16.

## Important files
- `docs/10_DECISIONS.md` - official decision log (D-001..D-027)
- `tasks/00_TASK_INDEX.md` - ticket table (up to T075; items 1-4 and 7 done, 5-6 pending)
- `reports/T073_RESULT.md` - accepted merge-audit fix report; `reports/T074_RESULT.md` - places research
- `reports/OVERNIGHT_POLISH_2026-12-04.md` - T069-T072 summary + 25-suite results
- `10_USER_SIMULATION_AND_PROBLEMS.md` - simulated 10-user playtest (headless, not real users)
- `docs/RELEASE_CHECKLIST.md` - automated + phone checks before release
- `docs/00_PROJECT_STATUS.md` - stale after 2026-11-18

---
Last synced: 2026-12-08 by antigravity (after T075 item 7)
