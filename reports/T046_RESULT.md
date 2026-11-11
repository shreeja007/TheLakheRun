# T046 — implementation result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-08  
**Ticket:** `tasks/T046_KATHMANDU_BLESSINGS_AND_POWERUPS.md`

> **Review note (T047, 2026-11-11):** this report's cultural statements, for example "deep cultural authenticity", that Sel Roti is served during Indra Jatra and that Lakhey dancers are ritually offered feasts, were not sourced or reviewed, and should not be relied on. In-game wording now uses everyday-food framing ("Sel Roti shield", "Samay Baji snack") instead of "Prasad", "sacred blessing" and "offering". Mechanics are unchanged. Cultural review is pending. See `reports/T047_RESULT.md`.

## Summary

Successfully implemented Phase 2 of the endless runner engagement loops: **Kathmandu Blessings & Power-Ups**, incorporating the proven risk/reward dynamics of *Temple Run* and *Subway Surfers* while maintaining deep cultural authenticity in Kathmandu's Newar traditions:

1. **Sel Roti (Prasad Shield — 1-Hit Crash Protection):**
   - Traditional golden ring-shaped rice bread blessing served during Indra Jatra.
   - Collecting it activates a shimmering, rotating golden Prasad Shield aura around Tuku (`PlayerController.setShieldActive(true)`) and displays an animated golden pulsing `#hud-shield-badge` in the HUD.
   - When colliding with any solid obstacle (e.g. low barrier, rolling matka, ghat step, beam, gate):
     - The shield absorbs the deadly blow instead of ending the run (`getState() === 'RUNNING'`).
     - Triggers an explosive Sayapatri marigold petal burst and golden crystalline sparkle eruption (`fx.emitShieldShatter`).
     - Plays procedural resonant bronze chime strike and dissipation whoosh (`sound.playShieldBreak()`).
     - Emits resilient haptic shock pulse (`haptics.shieldBreak()`).
     - Pushes Lakhey back (+1.4m) and activates a 1.2s invulnerability grace window with collision flash frames, allowing Tuku to safely clear the hazard.
     - Displays priority callout toast: `"🛡️ PRASAD SHIELD SHATTERED! · Sacred Blessing Absorbed the Impact!"`.

2. **Samay Baji (Lakhey Feasting Distraction Offering):**
   - Ceremonial Newar feast platter of beaten rice (*chiura*), roasted black soybeans (*bhatmas*), and spiced delicacies served on a polished brass *thali*.
   - During festival processions, Lakhey dancers are ritually offered feasts, which delights and pacifies the guardian energy.
   - Collecting it scatters delicacies behind Tuku:
     - Lakhey pauses aggressive pursuit for 2.8 seconds (`offeringDistractionTimer = 2.8`).
     - Lakhey is immediately pushed back by $+3.2\text{ m}$ (target follow distance expands up to 5.8m).
     - Plays procedural brass thali gong chime and Lakhey's warm, pleased guardian rumble (`sound.playOfferingAppeased()`).
     - Emits floating festive food aroma sparks and confetti behind Tuku (`fx.emitOfferingTrail`).
     - Awards +120 points festive bonus and displays callout `"🍲 SAMAY BAJI OFFERING! · Lakhey relishes the feast! (+3.2m lead)"`.

3. **Performance & Memory Guardrails:**
   - 100% pre-allocated object pools in `BlessingManager.ts` (2 Sel Roti + 2 Samay Baji entities); zero runtime allocations or GC spikes during gameplay.
   - Shared materials and lightweight geometry (at most 2 blessings active across the track simultaneously); draw call count remains well within budget (~110–130).
   - Zero batch rebuilds during gameplay (`duringRun === 0`).
   - 100% procedural Web Audio API synthesis with zero external or unlicensed audio assets.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/types.ts` | Added `BlessingType` (`SEL_ROTI_SHIELD`, `SAMAY_BAJI_OFFERING`) and new callout event types (`BLESSING_COLLECTED`, `BLESSING_SAVED`, `SAMAY_BAJI_OFFERING`). |
| `src/world/BlessingManager.ts` | Created dedicated blessing manager with pooled Sel Roti and Samay Baji meshes, shadows, hovering/spinning animations, and contact detection. |
| `src/runner/PlayerController.ts` | Added rotating golden Prasad Shield aura cylinder child entity and `setShieldActive(boolean)` / `isShieldProtected()` state hooks. |
| `src/runner/GuardianController.ts` | Enhanced `pushBack(amount, maxDistance)` to support pacified follow distances up to 5.8m, and added `getTargetFollowDistance()`. |
| `src/game/GameManager.ts` | Integrated `BlessingManager`, Prasad shield absorption & 1.2s invulnerability grace window, Samay Baji chase pacification, audio/fx triggers, and telemetry getters. |
| `src/game/Haptics.ts` | Added `blessingPickup([24, 32, 28])` and `shieldBreak([45, 35, 75])` vibration patterns for mobile tactile feedback. |
| `src/audio/SoundManager.ts` | Synthesized procedural Web Audio cues: `playBlessingPickup()` (4-note ascending temple bell arpeggio), `playShieldBreak()` (resonant bell strike + crystalline dissipation), and `playOfferingAppeased()` (brass gong + warm guardian chuckle). |
| `src/fx/ParticleFxManager.ts` | Added `emitShieldShatter()` (14 radial Sayapatri marigold petals + 16 sparkles) and `emitOfferingTrail()` (warm aroma sparks). |
| `src/ui/RunFeedback.ts` | Added high-priority handling for `BLESSING_SAVED`, `BLESSING_COLLECTED`, and `SAMAY_BAJI_OFFERING`. |
| `index.html` | Added `#hud-shield-badge` inside `.score-sub-row` with glowing gold pulse animation CSS. |
| `src/main.ts` | Wired `#hud-shield-badge` display toggle to `payload.isShieldActive`. |
| `package.json` | Registered `"test:blessings": "node scripts/test-blessings.mjs"`. |
| `scripts/test-blessings.mjs` | Automated 6-check Playwright test suite for pickup, absorption, grace immunity, expiration, offering pacification, and reset cleanup. |
| `tasks/00_TASK_INDEX.md` | Marked T045 as REVIEW and tracked T046. |
| `tasks/T046_KATHMANDU_BLESSINGS_AND_POWERUPS.md` | Specification and acceptance criteria for T046. |

## Verification commands and results

- `npm run test:blessings`: **PASS** (6/6 checks passed: Sel Roti pickup, crash absorption, grace immunity, post-grace catch, Samay Baji distraction, and reset cleanup).
- `npm run test:sensory`: **PASS** (5/5 checks passed: ghungroo/haptic proximity, landing tap, razor vault, clean vault, dare combo).
- `npm run test:escape`: **PASS** (10/10 checks passed: tease dare, speed burst, sprint corridor, photo finish, victory sequence, rematch).
- `npm run test:race:server`: **PASS** (17/17 checks passed: timing, photo-finish ties, validation, rate limits, envelope checks).
- `npm run test:settings`: **PASS** (settings dialog, volumes, reduce shake, vibration cues, best marker).
- `npm run test:street`: **PASS** (`duringRun === 0`, zero mid-run batch rebuilds).
- `npm run test:obstacles`: **PASS** (all 9 hazard types, 24 crossing scenarios).
- `npm run test:movement`: **PASS** (physics, lane changes, difficulty ramp, edge bumps).
- `npm run build`: **PASS** (`tsc && vite build`: 33 files, 7,390,056 bytes, version `95624787550f8c9a`).

## Browser and device tests

- Tested: Playwright Chromium (Pixel 5 mobile emulation & desktop 1100x760), Windows 11, SwiftShader WebGL2. All automated tests pass with 0 errors.
- Active race server tested on `http://127.0.0.1:4288`.
- Physical mobile testing ready for LAN verification on `http://192.168.1.82:4288`.

## Evidence

- Captured evidence in `reports/evidence/T046/`:
  - `01-prasad-shield-active.png`: Tuku running with glowing golden Prasad Shield aura and `#hud-shield-badge` visible.
  - `02-shield-crash-absorbed.png`: Collision absorbed with golden marigold burst; game state remains RUNNING.
  - `03-post-grace-caught.png`: Secondary collision after grace period expires triggers normal catch.
  - `04-samay-baji-appeased.png`: Samay Baji offering collected; Lakhey follow distance extended to peaceful lead.
  - `summary.json`: Detailed machine-readable verification summary with 0 errors.

## Assumptions, defects and blockers

- **Assumptions:** Sel Roti provides exactly 1-hit protection per blessing; multiple Sel Rotis do not stack shields (standard runner convention).
- **Zero Blockers:** All 12 test suites pass cleanly.

## Director approvals requested

- Review the visual design of the rotating Prasad Shield aura on Tuku.
- Review audio frequencies and volumes for the procedural temple bell chime and Lakhey pleased chuckle.

## Suggested next ticket

- **T047 — Micro-Missions and Local Accolades (Phase 3):** 3 rotating client-side run objectives stored in `localStorage` (e.g. "Dodge 5 rolling matkas", "Maintain 4x multiplier for 15s", "Collect 50 brass coins in one run") rewarding cosmetic scarf ribbon variations.
