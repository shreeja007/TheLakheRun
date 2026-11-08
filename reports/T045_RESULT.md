# T045 — implementation result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-08  
**Ticket:** `tasks/T045_SENSORY_JUICE_AND_NEAR_MISS.md`  
**Branch:** `feat/t045-sensory-juice-near-miss`  
**Base:** `66e0534` (feat/t044-escape-race-polish)  

## Summary

Implemented **Phase 1: Sensory Juice, Near-Miss Adrenaline & Lakhey Proximity Audio/Haptics** to incorporate the retention and replayability hooks proven by genre giants (*Temple Run*, *Subway Surfers*):
1. **Procedural Newar Ghungroo Bells (`playGhungrooClatter`):** Synthesized authentic brass ankle-bell cluster rattles using inharmonic bronze modal frequencies (~2,940–6,840 Hz) and bead friction noise in `SoundManager.ts`. Automatically rattles on Lakhey's stomps when within $3.5\text{ m}$, scaling in volume as danger intensifies.
2. **Close-Proximity Haptic Tremor:** Added `haptics.guardianStomp(vol)` (18–32 ms pulse) that vibrates Android mobile devices when Lakhey is within $2.6\text{ m}$ (during close chase, active Tease Dares, or right before catch), allowing players to physically feel the guardian's heavy footfalls.
3. **Physical Landing Impact & Settle:** Added subtle stone touchdown camera micro-settle ($0.015\text{ m}$, $0.08\text{ s}$) and mobile landing tap ($16\text{ ms}$, `haptics.landing()`) whenever Tuku touches down on pavement from a jump or vault.
4. **Razor-Thin Vertical Near-Misses (`RAZOR_VAULT`):** Split-second hurdle clearance in the lower half of the jump arc ($0.92\text{ m} \le \text{playerY} < 1.45\text{ m}$) rewards the player with a dedicated `⚡ RAZOR VAULT!` callout (+60 points, near-miss whoosh + tension ping SFX, and $+1.0\text{ m}$ pushback). Clearing higher at peak jump arc ($1.45\text{ m} \le \text{playerY} \le 2.05\text{ m}$) triggers standard `CLEAN VAULT!` (+50 points).
5. **Tease Dare Combo Integration:** Successfully verified that a `RAZOR_VAULT` during an active Tease Dare satisfies the dare challenge, unlocking the cyan Speed Burst and pushing Lakhey back.
6. **Zero Performance Hitch:** Full build and batching audit verified zero batch rebuilds during gameplay (`duringRun === 0`) and 100% passing across all 11 test suites.

---

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/audio/SoundManager.ts` | Added procedural `playGhungrooClatter(volume)` for authentic Lakhey brass ankle-bell cluster rattle. |
| `src/game/Haptics.ts` | Added `guardianStomp(vol)` (18–32 ms) and `landing()` (16 ms) vibration cues. |
| `src/types.ts` | Added `RAZOR_VAULT` to `SkillCalloutType`. |
| `src/world/ObstacleManager.ts` | Added `isRazor` threshold ($<1.45\text{ m}$) returning `RAZOR_VAULT` on split-second hurdle leaps. |
| `src/game/GameManager.ts` | Hooked ghungroo clatter ($\le 3.5\text{ m}$) and stomp haptics ($\le 2.6\text{ m}$) in `guardian.onStomp`; added landing camera micro-settle and haptic tap in `player.onLanding`; handled `RAZOR_VAULT` scoring/FX/pushback and added `getActiveSkillCallout()`. |
| `scripts/test-sensory-juice.mjs` | New dedicated Playwright test suite verifying ghungroo proximity, stomp haptics, landing tap, razor vault, clean vault, and dare combo. |
| `package.json` | Added script `"test:sensory": "node scripts/test-sensory-juice.mjs"`. |
| `tasks/00_TASK_INDEX.md` | Recorded T045. |
| `tasks/T045_SENSORY_JUICE_AND_NEAR_MISS.md` | Ticket definition and requirements. |

---

## Verification commands and results

- `npm run build`: **PASS** (33 files, 7,375,182 bytes, version `ffb12b07f3660356`).
- `npm run test:sensory`: **PASS** (5/5 checks pass, evidence in `reports/evidence/T045/`).
- `npm run test:race:server`: **PASS** (17/17 tests pass).
- `npm run test:escape`: **PASS** (10/10 checks pass).
- `npm run test:settings`: **PASS** (settings dialog, volume sliders, vibration cues, best marker pass).
- `npm run test:street`: **PASS** (`duringRun === 0`, zero mid-run batch rebuilds).
- `npm run test:obstacles`: **PASS** (all 9 hazard types, 24 crossing scenarios pass).
- `npm run test:movement`: **PASS** (physics, lane changes, difficulty ramp, edge bumps pass).

---

## Browser and device tests

- **Tested:**
  - Automated Chromium (desktop 1100×760 and mobile Pixel 5 390×844 emulated) under SwiftShader WebGL on Windows 11.
  - Review HTTP server serving production build on port 4288 (`server/index.mjs`).
- **Not tested:**
  - Physical Android phone vibration motors (automated tests verified API call payload patterns `[18..32]` and `16`). Requires Game Director physical two-phone test.
  - iPhone/Safari (iOS does not support Vibration API; fallback to existing audio and camera shake verified).

---

## Evidence

- `reports/evidence/T045/sensory-juice-verification.json`: structured test assertion logs.
- `reports/evidence/T045/razor-vault-callout.png`: captured visual `⚡ RAZOR VAULT!` callout banner.
- `reports/evidence/T045/clean-vault-callout.png`: captured visual `CLEAN VAULT!` callout banner.
- `reports/evidence/T045/tease-razor-combo-burst`: captured Speed Burst activation from razor vault dare clear.

---

## Assumptions, defects and blockers

- **Web Audio Context:** AudioContext requires initial user touch/click gesture as per standard browser autoplay policies.
- **Vibration API:** Available on Android browsers; iOS Safari does not support `navigator.vibrate` and gracefully falls back to audio/camera feedback.

---

## Director approvals requested

1. **Ghungroo Synthesis & Balance:** Confirm satisfaction with the procedural Newar brass ankle bells clatter volume and proximity distance ($3.5\text{ m}$).
2. **Razor Vault vs Clean Vault Tiers:** Confirm split between `RAZOR_VAULT` (+60 pts, $<1.45\text{ m}$) and `CLEAN_VAULT` (+50 pts, $\ge 1.45\text{ m}$).
3. **Landing Impact Camera Settle:** Confirm subtlety of the $0.015\text{ m}$, $0.08\text{ s}$ landing settle.

---

## Suggested next ticket

- **T046 — Phase 2: In-Run Kathmandu Blessings / Power-Ups (Sel Roti Shield & Samay Baji Offerings):** Introduce dynamic high-risk pickups on the Durbar street to create active risk vs. reward decisions.
