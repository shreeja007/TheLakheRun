# T069 — Phase 1 implementation result (Characters, Blender Assets & Rig Polish)

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-04  
**Ticket:** `tasks/T069_BLENDER_CHARACTERS_AND_RIG_POLISH.md`

## Summary

Completed Phase 1 character and rig polish on branch `feat/intensive-polish`:

- **Lakhey v0.6 (`art-source/lakhey_v06/`, deployed to `public/models/lakhey_blockout_v02.glb`):** Built in Blender 5.3.0 with sculpted yak-hair crown spikes and locks, planar sunburst collar yoke, curved striped rainbow arm cloths, and atlas-packed WebP textures. Reduced asset weight from `1,853,904` bytes / 9 materials / 35,892 triangles down to `403,536` bytes / 2 materials (`Mat_LakheyAtlas`, `Mat_LakheyEyeGlow`) / 11,284 triangles with zero baked ink-outline duplicates while preserving the exact 12-node pivot hierarchy.
- **Pulu Kisi v0.2 (`art-source/pulu_kisi_v02/`, deployed to `public/models/pulu_kisi.glb`):** Built in Blender 5.3.0 with continuous lofted trunk, snug ears, and draped gold-trimmed Jhula saddle cloth. Reduced asset weight from `224,464` bytes / 8 materials down to `140,060` bytes / 1 material (`Mat_PuluKisiAtlas`) / 5,628 triangles.
- **Soft radial ground shadows (`src/runner/GroundShadow.ts`):** Replaced opaque flat dark squares beneath Tuku and Lakhey with a cached 64x64 radial alpha gradient decal texture.
- **Shared rig schema (`src/runner/RigSchema.ts`):** Extracted shared typed joint-name constants (`TUKU_RIG_JOINTS`, `GUARDIAN_RIG_JOINTS`, `PULU_RIG_JOINTS`) consumed by `PlayerController.ts`, `GuardianController.ts`, `ObstacleManager.ts`, and `RivalPose.ts`.
- **Motion & emissive polish:** Upgraded Tuku's sprint leg swing (`42.0` deg amplitude while keeping `strideTime += dt * (this.currentSpeed * 1.05)` intact), added solo stumble lateral camera bias (`bumpCamBias = this.raceView ? 0 : bumpOffsetX * 0.30`), and wired `Mat_LakheyEyeGlow` flare in `GuardianController.ts`.
- **Out of scope:** Environment/prop scenery (`T070`), UI/HUD (`T071`), and anime outline distance scaling/VFX/audio/repo hygiene (`T072`).

## Changed files / assets

| Path | Why changed |
|---|---|
| `art-source/lakhey_v06/` (`build_lakhey.py`, `.blend`, `.glb`, `_atlas.webp`, `preview_*.png`, `provenance.json`) | Editable Blender 5.3.0 hero guardian asset source, previews, and provenance |
| `art-source/pulu_kisi_v02/` (`build_pulu_kisi.py`, `.blend`, `.glb`, `_atlas.webp`, `preview_*.png`, `provenance.json`) | Editable Blender 5.3.0 Pulu Kisi source, previews, and provenance |
| `public/models/lakhey_blockout_v02.glb` | Deployed optimized Lakhey v0.6 runtime GLB (`1,853,904` -> `403,536` bytes) |
| `public/models/pulu_kisi.glb` | Deployed optimized Pulu Kisi v0.2 runtime GLB (`224,464` -> `140,060` bytes) |
| `src/runner/RigSchema.ts` | Shared typed rig joint schema for Tuku, Lakhey, and Pulu Kisi (`C-11`) |
| `src/runner/GroundShadow.ts` | Cached 64x64 soft radial ground-shadow material helper |
| `src/multiplayer/RivalPose.ts` | Re-export `TUKU_RIG_JOINTS` as `RIVAL_JOINTS` |
| `src/runner/PlayerController.ts` | Soft shadow, `C-08` fuller sprint leg swing, `C-12` solo stumble camera bias |
| `src/runner/GuardianController.ts` | `GUARDIAN_RIG_JOINTS`, soft shadow, `Mat_LakheyEyeGlow` eye flare hookup |
| `src/world/ObstacleManager.ts` | Consume `PULU_RIG_JOINTS` from `RigSchema.ts` |
| `tasks/T069_BLENDER_CHARACTERS_AND_RIG_POLISH.md`, `tasks/00_TASK_INDEX.md` | Ticket spec and index update |

## Verification commands and results

- `cmd /c "npm run build"` -> exit `0`; `Offline game snapshot: 33 files, 5938370 bytes, version 05057714336a8c20` (down ~1.53 MB from `7,472,342` bytes).
- Against production preview on `http://127.0.0.1:4380` (`RACE_TEST_HOOKS=1`, Chromium headless SwiftShader):
  - `node scripts/test-characters.mjs` -> PASS (`ALL 6 CHARACTER CHECKS PASSED`)
  - `node scripts/test-character-polish.mjs` -> PASS (`ALL CHARACTER POLISH CHECKS PASSED`, Cases A–F, `390x844` & `1280x800`)
  - `node scripts/test-movement.mjs` -> PASS (`Movement regression checks passed`, 2 footsteps/peaks, 0 unfair rows, 0 page errors)
  - `node scripts/test-home-standoff.mjs` -> PASS (`A–F` across `390x844`, `844x390`, `1280x800`, <3 MB JPEGs)
  - `node scripts/test-rival-ghost.mjs` -> PASS (15/15 checks, 0 page errors)
  - `node scripts/test-qa-fixes.mjs` -> PASS (`QA-01`..`QA-09`, `R2-02`, 0 page errors)
  - `node scripts/capture-anime-look.mjs` -> PASS (`Saved 44 records ...; errors: 0`; draw calls `30–34` in Home/Durbar, `90–142` across Ghat/Pine/Pulu)

## Browser and device tests

- Tested: Chromium headless (Windows 11, SwiftShader WebGL) at `390x844`, `844x390`, `1280x800`.
- Not tested: Physical Android / iPhone hardware playtest (pending owner test).

## Evidence

- Blender multi-angle previews: `art-source/lakhey_v06/preview_{front,back,side,hero}.png`, `art-source/pulu_kisi_v02/preview_{front,side,hero}.png`
- Runtime verification shots (`reports/evidence/T069/`): `normal_phone_home.jpg`, `anime_phone_home.jpg`, `normal_phone_pulu.jpg`, `anime_phone_pulu.jpg`, `hop-rest.jpg`, `catch-mid.jpg`

## Assumptions, defects and blockers

- No runtime defects found in Phase 1 checks. Full 24-suite cross-phase verification runs in Phase 5 after `T072`.

## Director approvals requested

- Visual acceptance of stylized Blender Lakhey v0.6 and Pulu Kisi v0.2 models (D-017 stylized interpretation) and fuller sprint stride / stumble camera framing.

## Suggested next ticket

- `T070` (Phase 2): Environment, Blender Scenery Props, Animated River Water & Hazard Clarity Polish.
