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
Polish and owner review. The Dec 6-7 scope is now decided (D-020..D-025, 2026-12-07): keep it, fix it (T073).

## Where we are now (synced 2026-12-07)
- Accepted by owner: T001-T034 (D-016). Live site https://thelakherun.vercel.app/ = master. 2026-12-09: owner chose "Go live now" (D-028, T076): master = staging (T041-T075 items 1-4), before the phone playtest.
- 2026-12-07: all work merged into **staging** (old staging_v2 / feat/* branches deleted, nothing lost).
  Fallback tag `t072-tested` = last commit with tickets + full 25/25 suite pass.
- Built with tickets, not accepted: T035-T072. T069-T072 (Blender characters/pines/river, UI F01-F05,
  outlines, PWA cleanup) passed 25/25 suites headless on 2026-12-04.
- Built WITHOUT tickets/reports (Dec 6-7): progression + Bazaar coin panel, sel roti shield, Pulu barricade-smash,
  anime look ON by default, oncoming raths, Lakhey Domain, new worlds (Gupha cave, Sagarmatha, Swayambhu,
  kites, Linge Ping, river surge, single-lane bridge), Tuku v04.
- Merge audit 2026-12-07: 22/25 suites pass (street = rath stutter regression; movement + characters =
  deliberate rule changes); 11 bugs (6 verified); download 6.9 MB of 7 MB. See `inbox/2026-12-07_claude_merge-audit.md`.
- Not tested anywhere: real phone for T035+, iPhone/Safari, real GPU.

- 2026-12-07: owner answered the 6 audit decisions (all as recommended): anime ON by default, keep shop/missions/
  colour outfits/charms, keep oncoming raths (no stutter, smaller), research Swayambhu + Sagarmatha and drop
  "Sacred" on invented places, keep Domain + Pulu endings (judge on phone), accept the 2 tuning changes.
- 2026-12-07: T073 fixes built (REVIEW): 25/25 suites headless, offline 6.27 MB, see `reports/T073_RESULT.md`.
  5 edge cases from the Codex review moved to T075 (a one-go attempt broke 5 suites and was reverted).

## Next step (only ONE)
- Owner playtests staging on a real phone (Domain harshness, rope vault "VAULT -> DODGE", anime look frame rate),
  then accepts or rejects T073. T074 research is done (REVIEW: keep both places, no game change).
  After that: T075 edge cases, then master + deploy.

## Open questions
- Lakhey's Domain: too harsh? Decide in the phone playtest (D-024).
- Older: QA-09 Lakhey fade, QA-06/QA-07; `docs/13_OPEN_QUESTIONS.md` Q01-Q16.

## Important files
- `docs/10_DECISIONS.md` - official decision log (D-001..D-025)
- `tasks/00_TASK_INDEX.md` - ticket table (up to T075; Dec 6-7 work has no ticket of its own, T073 fixes it)
- `reports/T073_RESULT.md` - latest fix ticket result
- `reports/OVERNIGHT_POLISH_2026-12-04.md` - T069-T072 summary + 25-suite results
- `10_USER_SIMULATION_AND_PROBLEMS.md` - simulated 10-user playtest (headless, not real users)
- `docs/RELEASE_CHECKLIST.md` - automated + phone checks before release
- `docs/00_PROJECT_STATUS.md` - stale after 2026-11-18

---
Last synced: 2026-12-07 by claude (after the owner's 6 decisions)
