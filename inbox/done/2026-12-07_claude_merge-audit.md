# 2026-12-07 | claude | Merge audit: is the latest work worth merging into staging?

Scope: everything on `feat/concept-look-and-rath` (bb332a2) that staging (T057) does not have. Focus on the
4 unticketed commits from Dec 6-7 (34da148, 08328b2, 129105a, 8470266, 40f439e; ~6,700 lines).
Workers: Antigravity Gemini 4 Hydrogen **high** x2 (A: Dec 4-6, B: Dec 7), Codex gpt-6.2-sol **high** read-only
(independent second opinion). Claude checked findings in code and ran all suites.

## Verdict
**Worth merging into staging, but not ready for master.** About 70 % is real improvement (fixes for most of the
P0/P1 problems in `10_USER_SIMULATION_AND_PROBLEMS.md`, flute music, Pulu actually appears, Tuku v04, river/bridge
crossings, twilight look). It also carries ~11 bugs and 6 decisions that reverse earlier owner decisions.
Fixes and new scope sit in the same commits, so splitting them is not practical.

## Tests on this machine (OBSERVED, headless Chrome + SwiftShader, latest build)
- 22 of 25 suites pass. friend-race, escape, rival-ghost timed out in the first run (machine busy with 3 reviewers)
  and **passed on a quiet re-run**.
- 3 fail, all caused by Dec 6-7 changes:
  - `test:street` - 5 batch rebuilds during a run (must be 0, stutter guard). Cause: each oncoming rath variant is
    batched mid-run (`RunwayRathManager.ts:309`). **Regression.**
  - `test:movement` - Lakhey recovers from an edge bump in 3.45 s (test expects > 5 s). **Deliberate rule change.**
  - `test:characters` - Pulu charges now happen outside the street biome / before 250 m. **Deliberate rule change (D-019).**
- Build passes; offline download 6.9 MB of the 7.0 MB budget (raths grew +920 KB).
- Not checked: real phone, iPhone/Safari, real GPU, frame rate with anime look on by default.

## Bugs to fix (verified = Claude read the code; found by = which reviewers)
| # | Bug | Where | Verified | Found by |
|---|---|---|---|---|
| 1 | Bought head-start charm does not activate on the first run after Play (works on Retry) | GameManager.ts:337, :405 | yes | A, Codex |
| 2 | "Tap steer" setting is lost on reload though UI says saved | Settings.ts:52-59 | yes | A |
| 3 | Tuku v04 material names don't match code (outline on irises, no flash on bag/shoes) | PlayerController.ts:292, :2367 | yes | B |
| 4 | Tuku stays flashed red for the whole 2.6 s catch scene | PlayerController.ts:910 (decay only in update) | yes | B |
| 5 | Centre-lane Pulu charge smashes obstacles in all 3 lanes (+ 3x shake/SFX) | ObstacleManager.ts:2062 | yes | A |
| 6 | Rath models batched mid-run -> stutter (street test) | RunwayRathManager.ts:309 | yes (test) | Codex |
| 7 | Vault the haul ropes as prompted, then hit the chariot right behind them | RunwayRathManager.ts:515 | no | B, Codex |
| 8 | Obstacles / food can spawn in front of a rath or the single-lane bridge | ObstacleManager.ts:1622, BlessingManager.ts:361 | no | A, B |
| 9 | Mission can pay out twice after reopening the game | ProgressionManager.ts:151, :246 | no | Codex |
| 10 | Friend race: Pulu removes different barricades per player (unfair course) | ObstacleManager.ts:1997 | no | Codex |
| 11 | Dare banner can swallow the river/bridge warning | RunFeedback.ts:39 | no | Codex |

## Owner decisions (these reverse or stretch earlier decisions)
1. Anime look ON by default (`?anime=0` off) - 2026-11-20 decision said flag only (D-020).
2. Bazaar coin shop, 6 missions, 4 Tuku colour outfits, charms - D-014 parked unlocks; D-018 locked Tuku's outfit.
3. Oncoming raths in the run - related to parked Rath Pull; also +920 KB download.
4. Swayambhu eyes, Sagarmatha, "Sacred Gupha cave", "Sacred River Causeway" - no cited research (D-017).
5. Lakhey "Domain" fury (any bump = instant catch, red vignette) + Pulu catch variants (D-019 ending).
6. Rule changes: faster Lakhey recovery after edge bump; Pulu appears more often/earlier. If yes, update the 2 tests.
Also: combat wording in Pulu text/sounds ("war-trumpet", "obliterates", "JUGGERNAUT") vs nonviolent framing.

## Recommended path
1. Tag `t072-tested` at 7279892 (last ticketed + fully tested point) as the fallback.
2. Fast-forward staging to the latest; delete the extra branches (as planned in the two-branches idea).
3. Owner answers the 6 decisions (one sitting).
4. One fix ticket T073 on staging: bugs 1-11 + whatever the decisions remove; worker Codex/agy, Claude verifies, suites green.
5. Phone playtest, then master + deploy.

## Not verified
Bugs 7-11 are reviewer findings Claude did not trace in code. No real-device test of anything after T034.
