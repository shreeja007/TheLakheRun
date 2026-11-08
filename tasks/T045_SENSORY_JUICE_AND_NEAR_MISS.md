# T045 — Sensory Juice, Near-Miss Adrenaline and Lakhey Proximity Audio/Haptics

**Status:** IN PROGRESS  
**Date:** 2026-11-08  
**Branch:** `feat/t045-sensory-juice-near-miss`  
**Base:** `66e0534` (feat/t044-escape-race-polish)  
**Implementer:** Antigravity  

## Objective

Elevate the kinetic tension and replayability of Lakhey Run by incorporating the sensory feedback loops proven by iconic endless runners (Temple Run, Subway Surfers):
1. **Procedural Lakhey Ghungroo Bells:** Authentic brass ankle-bell cluster rattle that intensifies as Lakhey approaches within 3.5 m, creating immediate auditory proximity urgency without violence.
2. **Close-Proximity Haptic Tremors:** Android vibration pulses on heavy Lakhey foot plants when within 2.6 m, letting the player physically feel the guardian's footsteps.
3. **Razor-Thin Vertical Near-Misses:** Rewarding split-second skill with "RAZOR VAULT!" (barely clearing low hurdles/matkas) and "LAST-SECOND SLIDE!" (ducking under beams at the final moment), complete with whoosh audio, spark FX, and score bonuses.
4. **Physical Landing Impact:** Subtle camera micro-settle and tactile landing tap on pavement touchdown.

## In Scope

- Procedural Web Audio API synthesis for Newar *ghungroo* ankle bells (`playGhungrooClatter`) in `src/audio/SoundManager.ts`.
- Proximity-based bell clatter and haptic pulse hook in `src/runner/GuardianController.ts` and `src/game/GameManager.ts`.
- Enhanced vertical near-miss detection in `src/world/ObstacleManager.ts` and feedback routing in `src/game/GameManager.ts`.
- Subtle landing camera settle in `src/game/GameManager.ts` and landing haptic tap in `src/game/Haptics.ts`.
- Automated Playwright verification suite in `scripts/test-sensory-juice.mjs`.
- Evidence captures and completion report `reports/T045_RESULT.md`.

## Out of Scope

- Merging into `master` or remote git push.
- Unlicensed external audio or 3D files (all sound remains 100% procedural Web Audio).
- Live server deployment.

## Acceptance Criteria

- [ ] Procedural *ghungroo* ankle bells trigger with guardian stomps when Lakhey is within 3.5 m.
- [ ] Mobile haptics vibrate with guardian stomps when within 2.6 m (if vibration enabled).
- [ ] Jump landings produce a physical micro-settle without breaking camera stability.
- [ ] Vertical near-misses detect and trigger callouts, audio whoosh, and score rewards.
- [ ] Zero frame hitches, zero batch rebuilds during runs (`duringRun === 0`).
- [ ] All 10 existing repository test suites pass without regression.
