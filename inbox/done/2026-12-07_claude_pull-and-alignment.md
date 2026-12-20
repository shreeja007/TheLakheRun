# 2026-12-07 | claude | Pull from other laptop (ACER) + alignment

## What was pulled
The other laptop pushed 12 commits on top of this laptop's `feat/t065-anime-look` (23848d1). History is linear:

```
staging_v2 -> feat/t065-anime-look (acc5d0b) -> feat/intensive-polish (08328b2) -> feat/concept-look-and-rath (40f439e, latest)
```

This laptop now has all three as local tracking branches and is checked out on `feat/concept-look-and-rath`.
master, staging, staging_v2 unchanged (same as GitHub).

## Nothing lost
- This laptop's uncommitted overnight leftovers (anime dark mode, R3-01 guard, QA part 3, strategy/UX docs)
  were byte-identical to the other laptop's commits dd0f22b + acc5d0b. Kept as a safety copy in `stash@{0}`.
- Test-run screenshot noise (118 evidence files) kept in `stash@{1}`. Both stashes can be dropped later.
- Brain files (START_HERE, DECISIONS, PARKING, LOG, DEPARTMENTS, inbox/) are untracked here and NOT on GitHub,
  so the other laptop never saw them.

## What the other laptop built
| Commit(s) | Date | What | Ticket + report? |
|---|---|---|---|
| dd0f22b, acc5d0b | 12-04 | Committed the 11-20 leftovers + docs | yes (T065) |
| T069-T072 | 12-04 | Blender Lakhey v0.6 / Pulu v0.2 (smaller files), soft shadows, deodar pines, textured river, UI fixes F01-F05, distance-scaled outlines, PWA cleanup | yes, `reports/T069..T072_RESULT.md`; 25/25 suites passed (headless) |
| 34da148 | 12-04 | Coin reach fix | no |
| 08328b2 | 12-06 | "Tiers 1-4 UX backlog" from `10_USER_SIMULATION_AND_PROBLEMS.md`: ProgressionManager, Bazaar coin panel, sel roti shield, Pulu barricade-smash, tutorial/input changes, **anime look ON by default** | no |
| 129105a | 12-07 | Twilight "concept" visuals, oncoming raths (RunwayRathManager), Lakhey Domain, Pulu clash styles, Tuku v04 | no |
| 8470266 | 12-07 | New worlds/crossings: Gupha cave, Sagarmatha, Swayambhu, kites, Linge Ping, river surge, single-lane bridge | no |
| 40f439e | 12-07 | Tuku sculpt/rig/kinematics fix | no |

## Checked on this laptop (2026-12-07)
- OBSERVED: `npm run build` (tsc + vite) passes on 40f439e. Offline snapshot 35 files, 6,905,581 bytes
  (was 5,997,409 at T072; delivery test budget is 7,000,000).
- NOT RUN: the 25 test suites on the Dec 6-7 commits. No phone test of anything after T034.

## Conflicts with the brain (need owner decision, nothing changed in DECISIONS.md)
1. Anime look is default (`?anime=0` turns it off) - DECISIONS 2026-11-20 says it stays behind the flag until D-020.
2. Progression / Bazaar shop / unlocks and raths in the run - PARKING + D-014 parked "Rath Pull, unlocks" for first release.
3. Real sacred places (Swayambhu eyes, Sagarmatha, "Sacred Gupha cave") - none are in `docs/CHARACTER_RESEARCH.md`; D-017 needs cited research and no authenticity claims.
4. Dec 6-7 work skipped tickets + `reports/TXXX_RESULT.md` (AGENTS.md process).
5. Which branch is the release line (now 4 candidates ahead of master).
