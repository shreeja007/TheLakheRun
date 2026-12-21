# T088 — Gentle speed climb in the later laps

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-21  
**Ticket:** `tasks/T088_GENTLE_SPEED_CLIMB_AFTER_2000M.md`

## Summary

On `staging`, solo base speed rises linearly from 21 m/s at 2,100 m to 24 m/s at 3,360 m. Each 420 m adds 1 m/s until the cap. Ordinary late-run rows continue to use the existing one-second spacing rule with a 17.5 m floor. The 1,120 m Friend Race course still uses the original curve and charge plan. Hazard types, pattern weights, boost rules, shields, coins, Lakhey behaviour and HUD are unchanged.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/Difficulty.ts` | Uses the existing lap start and length from `Laps.ts`. Groups the speed tuning and exposes the pure `lapSpeedBonusAt` helper. |
| `src/world/ObstacleManager.ts` | Clarifies in a comment that the original charge planning speed bound serves Friend Race. |
| `package.json` | Adds the `test:speed-climb` command. |
| `scripts/test-speed-climb.mjs` | Tests exact pre-lap values, lap milestones and cap, continuity and monotonicity, and base and boosted row spacing. |
| `scripts/test-speed-climb-browser.mjs` | Starts live practice at 3,400 m, samples player speed while running without boosts, asserts no page errors and captures one JPEG. |
| `reports/T088_RESULT.md` | Records implementation, audit and verification. |

## Verification commands and results

- `npx --no-install tsc --noEmit` passed.
- `npm run build` passed. Vite reported a chunk over 500 kB. The offline snapshot contained 37 files totalling 6,355,879 bytes.
- `npm run test:laps` passed 3/3 and `npm run test:step-ripple` passed 1/1.
- `npm run test:speed-climb` passed 4/4. The first run caught a misstated 1,120 m spacing fixture. Reading the pre-ticket implementation from Git confirmed the exact value of 19.464779034482753 m. The fixture now uses that value.
- `node --check scripts/test-speed-climb-browser.mjs` passed.

## Browser and device tests

The supervisor can run `node scripts/test-speed-climb-browser.mjs` against the preview configured in `UI_TEST_URL`. The script uses desktop Chrome with a 390 × 844 emulated mobile viewport. It samples early in the live run, ahead of the first potential Rath encounter. Browser execution, the existing obstacle and hazard-clarity suites, and real-phone playtests remain pending. The speed smoke test does not exercise boosted hazard encounters.

## Evidence

The unit and build results above were collected locally. The supervisor’s browser run will write `reports/evidence/T088/practice-3400.jpg`.

## Assumptions, defects and blockers

| Location checked | Finding and disposition |
|---|---|
| `Difficulty.ts` speed, difficulty, spacing and pattern weights | The older 21 m/s cap still defines full difficulty and therefore row weights and row timing. The lap bonus applies to base speed alone. |
| `GameManager.ts` running and practice speed | Both paths already use `runSpeedAt`. Tease adds 3.5 m/s in place of other boosts. Rath surge and Domain can add 2.6 + 0.9 m/s together. Both paths top out at 27.5 m/s after applying the lap curve. Live solo spacing already uses dynamic speed. |
| `ObstacleManager.ts` row spawning | Solo uses the live spacing assigned by `GameManager`. Friend Race still computes row spacing from course distance. |
| `ObstacleManager.ts` and `ObstacleMotion.ts` Pulu Kisi crossing | Crossing launch and bell use distance divided by live speed. At 27.5 m/s the nominal launch is about 41.2 m ahead and the bell window opens 71.5 m ahead, within the 75 m spawn lookahead. Timing and sideways motion were left intact. |
| `ObstacleManager.ts` Solo charge | Warning uses live speed plus Pulu Kisi’s 11.5 m/s, giving a nominal 72.15 m alert distance at maximum speed. Windup stays at 0.40 s. The 75 m lookahead, frame rounding and the optional barricade warrant a boosted playtest. |
| `ObstacleManager.ts` Friend Race charge and smash plan | The `MAX_RUN_SPEED + 3.5` bound feeds only the race planner. Race warning uses course base speed. Both paths remain intact, with the planner comment clarified. |
| Special crossing and Rath managers | River and bridge alerts stay at 22 m, about 0.8 s to the crossing at top speed before frame rounding. The bridge’s fixed 8 m jump/slide spacing allows roughly 0.29 s between actions. The controls permit both jump-to-slide and slide-to-jump cancels. The two-lane Rath has an open edge lane and collision checks use its moving bounds. These mechanics were left intact. |
| `GameManager.ts` swept collisions and `main.ts` frame clamp | At 27.5 m/s and the 0.1 s frame clamp, Tuku can travel 2.75 m. Four intermediate Z samples plus the endpoint yield at most 0.55 m between samples at that maximum step, within the standing runner’s 0.60 m Z depth. Sampling uses current-frame X/Y and obstacle bounds. Live moving-hazard and low-frame-rate coverage remains pending. |
| `GuardianController.ts` and its call site in `GameManager.ts` | Lakhey’s position follows Tuku’s current Z plus a relative gap. Closing and recovery change that gap per second, so catch-up has no absolute speed ceiling. Cadence is driven by proximity and Domain state. |
| `PlayerController.ts` late FOV and chase camera | `lateRatio` intentionally saturates at 21 m/s, preserving the solo 67° framing and Friend Race framing. The chase camera follows Tuku’s current position. |
| `PlayerController.ts` Tuku animation and step ripple/audio callers | Ground stride uses live speed and delta time. Forward lean also uses live speed. Footstep audio and ripple pooling follow stride events. No speed ceiling required changing here. Step timing on slower phones remains a playtest item. |
| `main.ts` `lastSpeedTier` and `AnimeScreenFx.ts` | The tier is `floor(speed / 2)`, which naturally reaches 13. The overlay controls burst intensity and duration independently of speed. |
| `GameManager.ts` and `SoundManager.ts` music | Music context uses biome and boost/Domain state. Proximity tension uses the guardian gap. Neither uses a maximum runner speed. |
| `main.ts` Domain fog and clip | Domain fog ends at 74 m, roughly 2.7 s of travel at 27.5 m/s measured from the camera, which trails Tuku by 6.6 m. The camera far clip is 160 m. Actual cue readability at speed remains pending. |

Static review identified no required retune. Ordinary row spacing is calculated when rows spawn. A later change in speed or an encounter with moving obstacles can make actual times between contacts differ from one second.

## Director approvals requested

- Play from Lap 1 through Lap 4 on a phone and confirm the climb feels fair, including boosted visibility, obstacle collisions and the fixed-distance bridge sequence.

## Suggested next ticket

- Finish the T088 supervisor checks and director playtest before considering the separate obstacle proposal.

## Supervisor verification (Claude, 2026-12-21/22)

Codex's own summary was not taken as proof. What I checked myself:

- **Diff reviewed**: `Difficulty.ts` (new `lapSpeedBonusAt`; below 2,100 m the bonus is exactly 0, so speed is bit-identical), one comment in `ObstacleManager.ts`, `package.json`. No other source change.
- `tsc --noEmit` and `npm run build` pass (offline snapshot 37 files, version 9f114770510f5a3b). `test:speed-climb` 4/4, `test:laps` 3/3, `test:step-ripple` 1/1.
- `scripts/test-speed-climb-browser.mjs` passed 3 of 3 runs at 390 x 844 (base speed exactly 24 at `?start=3400`, no page errors). Screenshot: `reports/evidence/T088/practice-3400.jpg` (3,407 m, Practice tag, a Pulu Kisi charge and a bridge sign in view, nothing unfair).
- **Full run of 30 checks**: 27 passed straight away. Three failed and were handled honestly:
  - `movement` failed for a real reason, found by the independent Claude audit and then confirmed in the log: `scripts/test-movement.mjs` asserted a base speed of exactly 21 m/s at 3,000 m, which T088 intentionally changes to 23.14 m/s. Codex's report had not mentioned it. I updated that one expectation (21 to 23.14, commented), added a 3,400 m speed assertion (24 m/s), and extended the real-spawner row check to 3,680 m (same loop position and biome as 2,000 m, past the cap): row density at least as high as at 2,000 m, 15 percent or more squeeze rows, and no row walls off all three lanes. No existing assertion was loosened. My first sample point, 3,400 m, failed because it is a street row, where the game adds its once-per-cycle Pulu Kisi charge (28 percent per row). That was my choice of sample point, not a game fault, so I moved it.
  - `hazard-clarity` (case G draw-call budget) and `delivery` (median load time) are the known load-sensitive checks. Both passed when re-run alone (21 s and 30 s).
- Evidence files rewritten by the check run (about 200 tracked, plus new untracked ones) were restored or removed; only T086, T087 and T088 evidence remains.

Still not verified: any play of Lap 1 to Lap 4 on a phone, boosted speed (up to about 27.5 m/s with Tease or surge plus Domain) in real play, bridge timing (fixed 8 m spacing is about 0.29 s apart at 27.5 m/s, about 0.33 s at today's 24.5 m/s), Rath skill-window width (bonus only), and the Tuku lean angle (about 21 degrees at top speed against about 16 today, visual only).
