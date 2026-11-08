# T046 — Kathmandu Blessings and Power-Ups (Prasad Shield & Lakhey Feast Offering)

**Status:** IN PROGRESS  
**Date:** 2026-11-08  
**Branch:** `feat/t046-kathmandu-blessings-powerups`  
**Base:** `a7cfaed` (feat/t045-sensory-juice-near-miss)  
**Implementer:** Antigravity  

## Objective

Incorporate the iconic endless runner risk/reward power-up loops (inspired by Temple Run's shield and Subway Surfers' hoverboard save mechanics) grounded authentically in Kathmandu Newar cultural traditions:
1. **Sel Roti (Prasad Shield):** A golden ring-shaped rice bread blessing served during Indra Jatra. Collecting it grants Tuku 1-hit crash protection. When colliding with a solid obstacle, the blessing absorbs the crash with a golden marigold burst, shatters with a resonant temple chime, activates a 1.2s invulnerability grace window, and pushes Lakhey back (+1.2m) to prevent immediate capture.
2. **Samay Baji (Lakhey Feasting Distraction):** A ceremonial brass platter offering of beaten rice, roasted soybeans, and spiced delicacies. Lakhey dancers in Kathmandu processions are ritually offered feasts. Collecting this offering scatters delicacies behind Tuku, pacifying Lakhey: pushing him back (+3.2m), pausing aggressive pursuit for 2.8s, and awarding +120 festive points.
3. **In-Run Visuals & Procedural Feedback:**
   - 3D procedural meshes: glowing golden Sel Roti ring and ceremonial brass Samay Baji platter with soft ground drop shadows.
   - Dynamic rotating golden Prasad Shield aura surrounding Tuku while protected.
   - 100% procedural Web Audio API cues: `playBlessingPickup()`, `playShieldBreak()`, and `playOfferingAppeased()`.
   - Dual-pulse haptic feedback on mobile for pickup and absorption.
   - HUD shield status badge and festive callout events.

## In Scope

- New Blessing entity & pool manager in `src/world/BlessingManager.ts`.
- Type definitions in `src/types.ts` (`BlessingType`, `ActiveBlessing`).
- Player aura and shield state in `src/runner/PlayerController.ts`.
- Pushback and relaxation mechanics in `src/runner/GuardianController.ts`.
- Shield crash absorption, grace period, and feast distraction handling in `src/game/GameManager.ts`.
- Procedural audio synthesis in `src/audio/SoundManager.ts`.
- Particle burst FX in `src/fx/ParticleFxManager.ts`.
- Haptics pulses in `src/game/Haptics.ts`.
- HUD shield indicator in `index.html` & `src/ui/mobile.css`.
- Automated Playwright verification suite in `scripts/test-blessings.mjs`.
- Completion report in `reports/T046_RESULT.md`.

## Out of Scope

- Merging into `master` or remote git push.
- External/unlicensed audio or 3D model assets.
- Live server deployment.

## Acceptance Criteria

- [ ] Sel Roti spawns fairly along the track and grants a 1-hit crash protection shield upon collection.
- [ ] Solid obstacle collision while shielded absorbs the hit, prevents game over (`CAUGHT`), triggers audio/FX/haptics, activates a 1.2s grace period, and pushes Lakhey back.
- [ ] Subsequent hit during the 1.2s grace period does not end the run.
- [ ] Subsequent hit after grace period expires catches Tuku normally.
- [ ] Samay Baji offering pushes Lakhey back by +3.2m, pacifies chase for 2.8s, and awards +120 points.
- [ ] Rotating Prasad Shield aura renders on Tuku while shield is active and vanishes when shattered.
- [ ] 100% procedural Web Audio synthesis with zero external audio assets.
- [ ] Zero mid-run batch rebuilds (`duringRun === 0`) and zero runtime allocations during gameplay.
- [ ] All 11 existing test suites plus the new `test:blessings` suite pass cleanly.

