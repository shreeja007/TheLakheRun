# T077 — implementation result

> **Renumbered 2026-12-09 at merge into `staging`:** built and accepted on the other laptop as T076 / D-028. Those numbers were already used on this laptop for the go-live release (`tasks/T076_GO_LIVE_STAGING_TO_MASTER.md`, D-028), so this ticket is T077 and its decision is D-029.

**Implementation state:** COMPLETE  
**Director review state:** ACCEPTED (D-029, 2026-12-09)  
**Date:** 2026-12-09  
**Ticket:** `tasks/T077_FRIEND_RACE_HEARTS_SPECTATOR.md`

## Summary

Implemented the owner-selected Friend Race redesign (mix of Options 1, 2, and 3) on branch `feat/t076-friend-race-hearts-spectator` (branched from `feat/t075-item7-rope-height` at `fccdab2`):

1. **3-Heart Stumble Recovery (Options 1 + 2):**
   - Friend Race runners start with `RACE_MAX_HEARTS = 3`.
   - Hits 1 and 2 (solid hazards, `RIVER_GAP`/bridge edge falls, Lakhey's Domain soft hazards, double `EDGE_BUMP`) deduct 1 heart, emit `RACE_HEART_LOST` (`RunFeedback.showSafetyWarning` priority 6, `1300 ms`), clear/recover the hazard cleanly, push Lakhey back, and apply a `1.5 s` stumble slowdown (`stumbleFactor` `0.56..1.0`) with a `1.6 s` grace window.
   - An active **Sel Roti shield** still absorbs a hit without costing a heart.
   - Hit 3 (`0` hearts left) ends the runner's attempt (`CAUGHT`).
2. **Survivor Continues to 1,120 m (Option 3):**
   - `server/race-server.mjs` removes the early cutoff `(a.finished && b.distance > a.distance)` from `maybeFinish(room)` so the surviving runner continues toward the `1,120 m` finish line (or until caught / 5-minute race limit).
   - Crossing `1,120 m` (`crossedFinish: true`) beats any caught distance (with the `250 ms` photo-finish tie window preserved); if both runners lose all 3 hearts, the greater caught distance wins.
3. **Live Spectator Cam + Spectator HUD:**
   - Once the eliminated player's `CAUGHT` sequence transitions to `GAME_OVER` while their friend is still running, the eliminated client enters Spectator Mode (`hideForSpectate()` parks the player mesh at `y = -500`; `setSpectateCamera()` frames the road around `camX * 0.15, 4.8, targetZ + 9.8` with `fov = 62`; `getCurrentBiome()` and atmosphere cycle track `getSpectateDistance()`).
   - `RivalGhost` renders the live survivor at `0.92` opacity labeled `SPECTATING FRIEND · <n> m`, keeping the caught distance locked in the distance pill and Friend Race panel (`Out of hearts · watching friend sprint to 1,120m!`), while hiding active play controls/meters (`#btn-tease`, `#touch-controls-bar`, `#hud-shield-badge`, `.guardian-bar`, `#hud-multiplier-pill`) via `body[data-race-spectating="true"]`.

Intentionally unbuilt / unchanged:
- Did **not** merge into `staging`/`master` or deploy to production (kept cleanly on branch `feat/t076-friend-race-hearts-spectator` as directed).
- T075 items 5–6 (`friend-race barricades`, `slow-load rath hitch`) remain separate on T075 (`staging`), untouched on this branch unless separately authorized.

## Changed files / assets

| Path | Why changed |
|---|---|
| `docs/10_DECISIONS.md` | Recorded confirmed decision D-029 per Director approval |
| `DECISIONS.md` | Synced short decision table with D-029 |
| `tasks/T077_FRIEND_RACE_HEARTS_SPECTATOR.md` | Ticket spec and acceptance criteria for Option 1+2+3 Friend Race redesign |
| `tasks/00_TASK_INDEX.md` | Added T077 entry and updated status to `REVIEW` |
| `START_HERE.md` | Recorded `T077` branch status and next playtest step |
| `LOG.md` | Appended implementation log entry for T077 |
| `server/race-server.mjs` | Added `RACE_MAX_HEARTS = 3`, heart tracking/reset (`hearts`, `crossedFinish`, `finishTime`), `msg.hearts` validation/relay, and `maybeFinish(room)` survivor-continues rule |
| `src/types.ts` | Added `RACE_HEART_LOST` to `SkillCalloutType`; added `raceHearts` and `isSpectating` to `GameTelemetryPayload` |
| `src/ui/RunFeedback.ts` | Added `RACE_HEART_LOST` safety warning callout (`priority 6`, `1300 ms`) |
| `src/multiplayer/RaceClient.ts` | Added `hearts?: number` to `RacePlayer` |
| `src/multiplayer/RivalPose.ts` | Added `hearts?: number` to `RivalSnapshot` |
| `src/game/GameManager.ts` | Added `RACE_MAX_HEARTS = 3`, `RACE_STUMBLE_DURATION = 1.5`, `consumeRaceHeart()`, `stumbleFactor` (`0.56..1.0`), spectate lifecycle (`startSpectating`, `updateSpectating`, `getSpectateDistance`, `isSpectating`, `getRaceHearts`), and spectate biome distance |
| `src/runner/PlayerController.ts` | Added `hideForSpectate()` and `setSpectateCamera()` for live spectator tracking |
| `src/runner/GuardianController.ts` | Updated guardian handling for Friend Race heart-loss stumble pushback and spectate transitions |
| `src/multiplayer/RivalGhost.ts` | Updated `RivalGhost.update()` to support `spectateCamera` callback, `0.92` spectator opacity, and `SPECTATING FRIEND · <n> m` label without edge-clamping past `55 m` gap unless stale |
| `src/multiplayer/FriendRace.ts` | Rendered `♥♥♥`/`♡` hearts in `#race-hud`, updated rules copy, triggered `renderProgress()` in `updateGhost(dt)`, wired `spectateCamera` and `data-race-spectating`, and updated rematch/finish handling |
| `src/multiplayer/race.css` | 2-row `#race-hud` layout for `320px`–`1280px` and `body[data-race-spectating="true"]` HUD decluttering rules |
| `src/main.ts` | Synced hearts telemetry and used `getSpectateDistance()` for atmosphere progression while spectating |
| `scripts/test-race-server.mjs` | Updated server protocol assertions for 3 hearts and survivor continuing after rival elimination |
| `scripts/test-friend-race.mjs` | Updated end-to-end checks for Sel Roti saving a heart, 3-heart stumble recovery, survivor continuing, live spectator cam, locked caught distance, and rematch reset |
| `scripts/test-rival-ghost.mjs` | Added headless verification of live spectator ghost tracking (`spectator-live-rival.png`) and finished marker (`finished-rival-marker.png`) |
| `reports/evidence/T077/*` | Preserved screenshots (`desktop-spectating.png`, `desktop-result.png`, `mobile-result.png`, `spectator-live-rival.png`, `finished-rival-marker.png`) and `race-verification.json` |

## Verification commands and results

Ran after the final code and test edits:

1. `cmd /c "npx tsc --noEmit && npm run build"` -> **PASS** (exit `0`)
   - `dist/assets/main-db3L1Icf.css` `22.20 kB`, `dist/assets/main-17C8-eKS.js` `2,541.14 kB`
   - `Offline game snapshot: 35 files, 6276156 bytes, version 314043890faa0065` (`3.16s`)
2. Full 25-suite headless run (`scratch/run_all_25.ps1` against `http://127.0.0.1:4380`, `RACE_TEST_HOOKS=1`) -> **`SUMMARY: 25/25 passed`** (`21m42s` total):
   - `test-ui-mobile`: PASS (`106.0s`)
   - `test-hud`: PASS (`62.4s`)
   - `test-first-minute`: PASS (`106.4s`)
   - `test-home-standoff`: PASS (`40.8s`)
   - `test-movement`: PASS (`21.8s`)
   - `test-obstacles`: PASS (`28.1s`)
   - `test-hazard-clarity`: PASS (`21.1s`)
   - `test-settings`: PASS (`96.6s`)
   - `test-street-art`: PASS (`57.7s`)
   - `test-friend-race`: PASS (`124.8s`; `13/13` checks — Sel Roti shield preserves hearts, 3-heart stumble recovery, survivor continues, spectator cam tracks survivor, caught distance locked at `59.19 m` while friend reaches `137.4 m`, rematch reset)
   - `test-escape-race`: PASS (`37.1s`)
   - `test-sensory-juice`: PASS (`16.6s`)
   - `test-blessings`: PASS (`19.3s`)
   - `test-shield-hit`: PASS (`13.8s`)
   - `test-characters`: PASS (`23.4s`; `Charges: 80 in 1672 rows over 8 seeds; crossings 4.2 % of street rows`)
   - `test-character-polish`: PASS (`87.1s`)
   - `test-rival-ghost`: PASS (`114.6s`)
   - `test-audio-headroom`: PASS (`31.8s`)
   - `test-environment`: PASS (`54.1s`)
   - `test-qa-fixes`: PASS (`15.3s`)
   - `test-polish`: PASS (`89.6s`)
   - `capture-anime-look`: PASS (`85.2s`)
   - `test-race-server`: PASS (`9.8s`; `22/22` subtests)
   - `test-race-hosting`: PASS (`2.7s`; `3/3` subtests)
   - `test-delivery`: PASS (`26.9s`; `Median ready: 1478.6 ms <= 2500 ms`, `Max cold visit wire bytes: 4,352,043 <= 7,000,000`, `Duplicate runtime URLs: 0`)

## Browser and device tests

- **Tested (automated):** Windows 11, Playwright Chromium `158.0.8127.108` headless (SwiftShader), desktop + mobile emulated viewports (`320x568`, `390x844`, `667x375`, `844x390`, desktop) across all 25 test scripts.
- **Not tested:** Real physical Android/iOS touch devices, iOS Safari, real-GPU frame pacing during two-human live LAN/WAN race, and a full human two-player run crossing the `1,120 m` finish line.

## Evidence

- `reports/evidence/T077/desktop-spectating.png` — Eliminated player (`59.2 m`, `♡♡♡`) watching live friend (`99 m`, `♥♥♥`) sprint forward with `Out of hearts · watching friend sprint to 1,120m!` and `SPECTATING FRIEND · 100 m` badge
- `reports/evidence/T077/spectator-live-rival.png` — Live spectator ghost tracking (`83.1 m` locked caught vs `66 m` friend with `SPECTATING FRIEND · 66 m`)
- `reports/evidence/T077/finished-rival-marker.png` — Finished rival state marker
- `reports/evidence/T077/desktop-result.png` & `reports/evidence/T077/mobile-result.png` — Final Friend Race result modal after survivor continues (`59.2 m` vs `137.4 m`)
- `reports/evidence/T077/race-verification.json` — Headless Friend Race verification metrics and viewport bounding checks

## Assumptions, defects and blockers

- **Branch state:** Committed and pushed to `origin/feat/t076-friend-race-hearts-spectator` per Director approval (`2026-12-09`). Not yet merged into `staging` or `master`.
- **Pre-existing dirty evidence directories:** Pre-existing modified/untracked files under `reports/evidence/T032`..`T064` were left untouched.

## Director approvals requested

1. **Recorded D-029 (`docs/10_DECISIONS.md` + `DECISIONS.md`):** Approved by Director (`2026-12-09`: "yes this is good") after local playtest — 3 hearts per player, `1.5 s` stumble slowdown + `1.6 s` grace on hits 1–2 (Sel Roti shield preserves hearts), survivor continuing to `1,120 m`, and Live Spectator Cam after caught elimination.
2. **Git commit & push:** Approved by Director (`2026-12-09`: "yes commit and push") for `feat/t076-friend-race-hearts-spectator`.

## Suggested next ticket

- Optionally merge `feat/t076-friend-race-hearts-spectator` (and `feat/t075-item7-rope-height`) into `staging`, test on physical phones, or resume T075 items 5–6 when authorized.
