# T072 — Phase 4 implementation result (Distance Outlines, VFX Framing, Audio & Hygiene)

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-04  
**Ticket:** `tasks/T072_VFX_OUTLINES_AUDIO_AND_HYGIENE.md`

## Summary

Completed Phase 4 VFX, anime outline, audio, and asset/PWA hygiene polish on branch `feat/intensive-polish`:

- **Distance-Adaptive Inverted-Hull Ink Outlines (`src/fx/AnimeLook.ts`):** Updated `createOutlineTransformCoreGLSL` and `createOutlineTransformCoreWGSL` so ink outline extrusion scales cleanly with clip-space view depth (`clamp(clipPos.w * 0.115, 0.60, 1.85)`). Downrange Pulu Kisi keeps bold, readable anime contours while close-up Lakhey catch sequences avoid heavy line bloat.
- **VFX Camera-Clearance Framing (`src/fx/ParticleFxManager.ts`):** Tuned ambient biome motes to swirl lower along street/river/hill lamps (`playerY + 0.28 + Math.random() * 1.45`) and shifted `emitToranaMilestoneCelebration` petals/sparkles slightly downrange (`z - 3.2`) with refined initial sizes so celebration bursts never crowd the top camera lens.
- **PWA Offline Precache Completeness (`scripts/pwa-build.mjs`):** Added `models/pine_deodar.glb` to the precached offline snapshot (35 files total, `5,997,409` bytes).
- **Unused Legacy PNG Cleanup (`E-06`):** Removed 3 unreferenced duplicate PNG atlases from `public/models/` (`lakhey_cartoon_atlas.png`, `tuku_cartoon_atlas.png`, `kathmandu_env_atlas.png` — `2,703,286` bytes removed from deployable `dist/models/` while preserving originals in `art-source/` and required fallback/viewer GLBs).

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/fx/AnimeLook.ts` | Depth-scaled inverted-hull outline extrusion in GLSL & WGSL (`transformCoreVS`) |
| `src/fx/ParticleFxManager.ts` | Lower ambient biome mote ceiling + downrange Torana milestone burst placement |
| `scripts/pwa-build.mjs` | Include `models/pine_deodar.glb` in offline SW precache list |
| `public/models/{lakhey_cartoon_atlas,tuku_cartoon_atlas,kathmandu_env_atlas}.png` | Deleted unused runtime PNG duplicates (originals kept in `art-source/`) |
| `tasks/T072_VFX_OUTLINES_AUDIO_AND_HYGIENE.md`, `tasks/00_TASK_INDEX.md`, `reports/evidence/T072/` | Ticket spec, index update, and curated verification screenshots |

## Verification commands and results

- `cmd /c "npm run build"` -> exit `0`; `Offline game snapshot: 35 files, 5997409 bytes, version 7c3c4aa76ab40dea`.
- Against `http://127.0.0.1:4380` (`RACE_TEST_HOOKS=1`, Chromium headless SwiftShader):
  - `node scripts/test-audio-headroom.mjs` -> PASS (Normal `peak=0.8520 <= 0.95`, `over1=0`, `RMS=0.1555 >= 0.12`; Overlapping `peak=0.8234`, `over1=0`; Mute `peak=0.0000`; Bus sliders OK).
  - `node scripts/test-sensory-juice.mjs` -> PASS (5/5 checks).
  - `node scripts/test-blessings.mjs` -> PASS (7/7 checks).
  - `node scripts/test-shield-hit.mjs` -> PASS (all obstacle/action shield matrix checks).
  - `node scripts/test-character-polish.mjs` -> PASS (Cases A–F, ambient mote emission rate within ±12% across 30/60/120 fps).
  - `node scripts/capture-anime-look.mjs` -> PASS (`Saved 44 records ...; errors: 0`).
- Standalone suites:
  - `node --test scripts/test-race-server.mjs` -> PASS (20/20 tests).
  - `node scripts/test-delivery.mjs` -> PASS (`Median ready: 2044.4 ms <= 2500`, `Max cold bytes: 4,147,066 <= 7,000,000`, `Duplicate runtime URLs: 0`, offline & subpath `/lakhey/test/` OK).

## Browser and device tests

- Tested: Chromium headless (Windows 11, SwiftShader WebGL) across `390x844`, `844x390`, `1280x800`.
- Not tested: Physical phone WebAudio / WebGPU hardware execution.

## Evidence

- `reports/evidence/T072/`: `anime_phone_home.jpg`, `anime_phone_pulu.jpg`, `anime_phone_ghat.jpg`, `anime_phone_pine.jpg`

## Assumptions, defects and blockers

- No regressions or shader errors observed in WebGL2 Chromium headless.

## Director approvals requested

- Visual acceptance of distance-scaled anime outlines, tightened celebratory/ambient VFX, and removal of the 3 duplicate legacy atlas PNGs from `public/models/`.

## Suggested next ticket

- Phase 5 (`FINAL`): Complete end-to-end 25-suite verification across clean build and consolidated morning summary (`reports/OVERNIGHT_POLISH_2026-12-04.md`).
