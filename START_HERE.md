# START HERE
> Every AI: read this file, DECISIONS.md and the end of LOG.md before doing anything.
> Also obey `AGENTS.md` (one authorized ticket at a time, report in `reports/TXXX_RESULT.md`).
> Two laptops work on this project. Always `git fetch` first; the brain only travels if it is committed.

## Goal
Lakhey Run: a short, replayable, stylized 3D browser runner (desktop + mobile, no install) set in an
Indra Jatra-inspired Kathmandu street. Tuku runs; Lakhey chases (nonviolent). Done = a fun, tested
build released on the web (currently Vercel), with owner acceptance, rights/provenance cleared.

## Current phase
Polish and owner review - but scope grew fast on the other laptop (Dec 6-7) without tickets.
Owner decisions are needed before any more building.

## Where we are now (synced 2026-12-07)
- Accepted by owner: T001-T034 (D-016). Live site https://thelakherun.vercel.app/ = master (T040).
- Branch chain on GitHub (each builds on the previous):
  staging_v2 -> feat/t065-anime-look -> feat/intensive-polish -> **feat/concept-look-and-rath** (latest, checked out here).
- Built with tickets, not accepted: T035-T072. T069-T072 (Blender characters/pines/river, UI F01-F05,
  outlines, PWA cleanup) passed 25/25 suites headless on 2026-12-04.
- Built WITHOUT tickets/reports (Dec 6-7): progression + Bazaar coin panel, sel roti shield, Pulu barricade-smash,
  anime look ON by default, oncoming raths, Lakhey Domain, new worlds (Gupha cave, Sagarmatha, Swayambhu,
  kites, Linge Ping, river surge, single-lane bridge), Tuku v04.
- 2026-12-07: build passes on latest; download 6.9 MB (budget 7 MB). Suites NOT re-run on Dec 6-7 work.
- Not tested anywhere: real phone for T035+, iPhone/Safari, real GPU.
- Details: `inbox/2026-12-07_claude_pull-and-alignment.md`.

## Next step (only ONE)
- Owner answers the 5 open questions below (keep / park the Dec 6-7 scope), then run all suites on
  `feat/concept-look-and-rath` and play it on Android.

## Open questions
1. Anime look as default (overrides the 2026-11-20 decision)? = D-020.
2. Keep progression / Bazaar shop / raths in the run (D-014 + PARKING parked them)?
3. Real sacred places (Swayambhu, Sagarmatha, Gupha cave): add cited research (D-017) or remove?
4. Backfill tickets + reports for Dec 6-7 work, or accept as owner-directed?
5. Which branch becomes the release line, and when to deploy?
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
