# Branch comparison: `master` vs `staging` vs `staging_v2`

**Made:** 2026-11-19. `master` and `staging` were not changed. Nothing is pushed.

## The three branches

| Branch | Head | Contains |
|---|---|---|
| `master` (= `origin/master`, live Vercel build) | `390dfda` | Up to T040 (street art). |
| `staging` | `18b2c46` | `master` + T041–T057 (28 commits): obstacle clarity, friend races + race server, rival ghost, escape race, near-miss juice, power-ups, review fixes, swipe chaining, polish audit and fixes (HUD, first minute, hazard clarity, audio headroom, delivery), release docs, shield-glitch fix, home standoff. |
| `staging_v2` | `58f4dca` | `staging` + every other branch + T058–T064 (below). |

`staging_v2` is a strict superset: `master` → `staging` → `staging_v2` is one line of history, so comparisons are plain diffs (`git diff staging staging_v2`).

## What `staging_v2` adds on top of `staging`

1. **Main-folder WIP** (`wip/main-folder-2026-11-12`), renumbered from T048–T052 to T058–T062 because those numbers clashed with staging. Contents: gentle haptics and shield blocking the edge bump (T058); Tuku's look-back, fist pump and stumble (T059); Lakhey v0.5 model, crouched sway and three hops (T060); Pulu Kisi charge and fling, D-019 (T061); spectator reactions (T062); design decisions D-017/D-018/D-019 and `AGENTS.md` wording.
2. **T063 character/animation:** close-chase camera and Lakhey crouch keep Tuku visible; catch camera no longer clips; hops are visible; frame-rate-correct particles; cloth flare; spectator jitter. Round 2: refined Tuku v03 in game (UV flip fixed), which also removes the knee and elbow gaps. Also fixed: the start-up warm-up draw-call spike.
3. **T064 environment:** lane gutters, procedural brick/sandstone/slate textures, dusk sky, palette, relative texture paths.

## Where the bulk of each difference is

| Area | `master` → `staging` | `staging` → `staging_v2` |
|---|---|---|
| `reports/evidence` | 555 files, +117k lines | 145 files, +1.5k lines |
| `src` | 30 files, +3.0k | 11 files, +0.8k |
| `scripts` (tests, tools) | 22 files, +4.0k | 12 files, +1.5k |
| `reports`, `tasks`, `docs` | 40 files, +2.7k | 24 files, +1.0k |
| other | server, vercel.json, package files | 7 regenerated/fixed `public/models` files, 1 `scratch/` generator, art-source provenance |

Source changes `staging` → `staging_v2`: `git diff --stat staging staging_v2 -- src` (GameManager, PlayerController, GuardianController, ObstacleManager, RoadView, main, StreetArt, Haptics, Difficulty, RunFeedback, types).

## Refactor candidates noticed while merging (not done)

- **Repository weight:** `reports/evidence` is ~224 MB of screenshots and JSON. Many tests rewrite committed evidence files every run, so a test run dirties ~125 files. Write test output to an ignored folder (for example `test-results/`) and keep only curated evidence.
- **Big files:** `RoadView.ts` (~2.4k lines), `ObstacleManager.ts` (~2.2k), `PlayerController.ts` (~2.1k), `SoundManager.ts` (~1.9k). Each mixes building, animation and state; candidates for splitting by biome, hazard type, or motion state.
- **Unused shipped assets:** about 7.5 MB in `public/models` that the game doesn't load (now including `tuku_blockout_v02.glb`). They affect deploy size only; `lakhey_blockout_v01.glb` is a live fallback and must stay.
- **Test port:** scripts default to port 4190, which Windows reserves on this machine (4092–4291). Default to a port outside that range.
- **Ticket numbering:** two lines of work used the same numbers. Reserve a number in `tasks/00_TASK_INDEX.md` before starting work on a parallel branch.

## Deleted branches (all fully contained in `staging_v2`; removed 2026-11-19 at the owner's request)

`feat/character-environment-polish` (same commit as `staging_v2`), `integrate/wip-renumbered`, `wip/main-folder-2026-11-12`, `claude/staging-work` (= `staging`), `claude/project-overview-e70976` (= `master`; checked out in `.claude/worktrees/`).
