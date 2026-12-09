# T077 — Friend race 3-heart stumble recovery, survivor finishes 1,120 m, and live spectator cam

> **Renumbered 2026-12-09 at merge into `staging`:** built and accepted on the other laptop as T076 / D-028. Those numbers were already used on this laptop for the go-live release (`tasks/T076_GO_LIVE_STAGING_TO_MASTER.md`, D-028), so this ticket is T077 and its decision is D-029.

**Status:** DONE (D-029 accepted 2026-12-09; built & verified `25/25` headless on branch `feat/t076-friend-race-hearts-spectator`)  
**Milestone:** Polish and owner review  
**Branch:** `feat/t076-friend-race-hearts-spectator`  
**Dependencies:** T042, T043, T044, T075 item 7 (`fccdab2`)  
**Read:** `AGENTS.md`, `START_HERE.md`, `docs/10_DECISIONS.md`, `server/race-server.mjs`, `src/multiplayer/FriendRace.ts`, `src/multiplayer/RivalGhost.ts`, `src/game/GameManager.ts`

## Objective

Replace instant-elimination Friend Race endings with the owner-selected mix of 3 hearts + stumble speed penalty + survivor-continues-to-1,120 m + live spectator camera. Solo gameplay and scoring rules remain unchanged.

## In scope

- **3 Hearts & Stumble Penalty (Friend Race only):**
  - Each racer starts with `3` hearts (`RACE_MAX_HEARTS = 3`).
  - Hits 1 and 2 on an otherwise lethal collision (solid hazard, river/bridge fall, Lakhey's Domain soft hazard, or lethal edge bump) reduce hearts by 1, clear the hazard, respawn safely onto the road/bridge, apply a brief `1.5 s` speed slowdown + `1.6 s` recovery grace, push Lakhey back, and show a safety warning (`RACE_HEART_LOST`).
  - Sel Roti shield continues to absorb a hit without costing a heart.
  - Hit 3 (0 hearts remaining) triggers the normal catch/fling animation and eliminates that player (`finished: true`).
- **Survivor Keeps Racing & Winner Rules (`server/race-server.mjs`):**
  - When one player is caught (`finished: true, crossedFinish: false`), the room stays `RUNNING` so the surviving racer continues toward the `1,120 m` finish line (until crossing `1,120 m`, also losing all 3 hearts, or hitting the 5-minute race limit).
  - Crossing `1,120 m` beats any caught distance (`250 ms` photo-finish tie window preserved when both finish); if both get caught, farthest distance wins (ties to `0.1 m`).
- **Live Spectator Camera & Race HUD (`FriendRace.ts`, `RivalGhost.ts`, `GameManager.ts`):**
  - Once an eliminated player's `CAUGHT` animation completes while their friend is still running, switch to Live Spectator Cam tracking the surviving friend's live runner along the street (hiding local caught runner/guardian/hazards cleanly without batch rebuilds and preserving frozen contact distance).
  - Display live hearts for both players in `#race-hud` (responsive on `320 px` portrait and short landscape) and update Friend Race copy/status.
- **Tests:** Update `test:race:server`, `test:race`, `test:ghost`, `test:escape`, and `test:hud` for the new rules and verify all 25 suites.

## Out of scope

- Solo mode gameplay/heart changes, T075 items 5–6 (barricade parity / slow-load rath hitch), score-based race scoring, accounts, deployments, or merging to `staging`/`master` without approval.

## Acceptance criteria

- [x] Friend Race starts with 3 hearts per player; hits 1–2 stumble with brief slowdown/grace without ending the run; Sel Roti shield saves a heart; hit 3 eliminates the player.
- [x] When one player loses all 3 hearts, the survivor keeps running to `1,120 m` rather than getting cut off early, and the caught player spectates the survivor live.
- [x] Caught contact distance remains locked in HUD/results while spectating.
- [x] `tsc --noEmit`, `npm run build`, and all 25 suites pass headless; `reports/T077_RESULT.md` written using `reports/REPORT_TEMPLATE.md`.

## Deliverables and report

- Code & test updates on `feat/t076-friend-race-hearts-spectator`, screenshots in `reports/evidence/T077/`, `reports/T077_RESULT.md`, and proposed decision `D-029` for Game Director recording in `docs/10_DECISIONS.md`.

**Do not start follow-up tickets without the owner's authorization.**
