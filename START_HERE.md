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
Polish and owner review - but scope grew fast on the other laptop (Dec 6-7) without tickets.
Owner decisions are needed before any more building.

## Where we are now (synced 2026-12-07)
- Accepted by owner: T001-T034 (D-016). Live site https://thelakherun.vercel.app/ = master (T040).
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

## Next step (only ONE)
- Owner answers the 6 decisions below, then fix ticket T073 on staging (the 11 bugs + what the decisions remove).

## Open questions (6 decisions from the merge audit)
1. Anime look ON by default (overrides 2026-11-20) = D-020?
2. Coin shop, missions, 4 Tuku colour outfits, charms (D-014 parked unlocks; D-018 locked outfit)?
3. Oncoming raths in the run (related to parked Rath Pull; +920 KB)?
4. Swayambhu / Sagarmatha / "Sacred Gupha cave": add cited research (D-017) or rename generic?
5. Lakhey "Domain" instant-catch + new Pulu catch endings (D-019)?
6. Faster Lakhey recovery after edge bump + Pulu more often/earlier (2 tests to update)?
- Older: QA-09 Lakhey fade, QA-06/QA-07; `docs/13_OPEN_QUESTIONS.md` Q01-Q16.

## Important files
- `docs/10_DECISIONS.md` - official decision log (D-001..D-019)
- `tasks/00_TASK_INDEX.md` - ticket table (has T069-T072; no Dec 6-7 rows)
- `reports/OVERNIGHT_POLISH_2026-12-04.md` - T069-T072 summary + 25-suite results
- `10_USER_SIMULATION_AND_PROBLEMS.md` - simulated 10-user playtest (headless, not real users)
- `docs/RELEASE_CHECKLIST.md` - automated + phone checks before release
- `docs/00_PROJECT_STATUS.md` - stale after 2026-11-18

---
Last synced: 2026-12-07 by claude (after pulling the other laptop's work)
