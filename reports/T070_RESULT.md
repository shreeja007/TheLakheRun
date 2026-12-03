# T070 — Phase 2 implementation result (Environment Scenery, Blender Pines, Textured Water & Hazard Clarity)

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-04  
**Ticket:** `tasks/T070_ENVIRONMENT_BLENDER_PROPS_AND_WATER.md`

## Summary

Completed Phase 2 environment, prop, and hazard clarity polish on branch `feat/intensive-polish`:

- **Stylized Himalayan Deodar Pine (`art-source/hill_props_v01/` -> `public/models/pine_deodar.glb`):** Built in Blender 5.3.0 (`468` tris, `1` material `Mat_HillProps`, `43,232` bytes), replacing stacked geometric cones in Biome 3 across all hill tiles outside runs (`RoadView.loadDeferredHillProps()` + `attachPineTemplate()`), reducing Pine Hill draw calls (`90` -> `70` phone, `96` -> `79` desktop in `test-environment.mjs`).
- **Textured Rippling River & Riverside Shrines (`public/models/textures/tex_river_water.webp`):** Added a `9,820` byte seamless water texture (`scripts/generate-street-textures.mjs --only=tex_river_water.webp`), applied it to `waterMat` with gentle X/Y current ripple, and framed Biome 2's left riverbank with terraced stone/brick ghats and riverside shrines.
- **Shared Static Mesh Merger & Desktop Right-Flank Skyline (`src/world/MeshMerge.ts`):** Extracted `mergeStaticRenderHierarchy` from `ObstacleArt.finish()` and reused it in `RoadView.ts` on `RiverStatic_*` and `Procession_Static`, adding a Newar courtyard facade skyline behind the festival promenade (`E-07`) while reducing Ghat draw calls (`131` -> `122` phone, `142` -> `122` desktop in `test-environment.mjs`) and startup loading draw calls (`~680` -> `75` phone).
- **Additional visual polish:** Fixed stretched `mossStoneMat` wall UVs (`Vec2(12, 2)`), lifted `Torana` garlands above camera clearance (`+0.56 m`), replaced dark rectangular coin shadows with radial soft alpha decals (`GroundShadow.getSoftShadowTexture` + `CollectibleManager.ts`), and warmed `GHAT_STEPS` teak/brass contrast (`ObstacleManager.ts`).

## Changed files / assets

| Path | Why changed |
|---|---|
| `art-source/hill_props_v01/` (`build_hill_props.py`, `.blend`, `.glb`, `hill_props_atlas.webp`, `preview_front.png`, `preview_hero.png`, `provenance.json`) | Editable Blender 5.3.0 Deodar Pine asset, previews, and provenance |
| `public/models/pine_deodar.glb` | Deployed stylized Deodar Pine mesh (`43,232` bytes) |
| `public/models/textures/tex_river_water.webp`, `scripts/generate-street-textures.mjs` | Seamless Bagmati river water WebP texture (`9,820` bytes) + `--only` selector |
| `src/world/MeshMerge.ts` | Shared `mergeStaticRenderHierarchy` helper |
| `src/world/ObstacleArt.ts` | Reuse `mergeStaticRenderHierarchy` cleanly in `finish()` |
| `src/runner/GroundShadow.ts`, `src/world/CollectibleManager.ts` | Soft radial coin drop shadows via shared `getSoftShadowTexture` |
| `src/world/ObstacleManager.ts` | Higher-contrast carved amber-teak riser and brass brackets on `GHAT_STEPS` |
| `src/world/RoadView.ts` | Pre-merged promenade/courtyard skyline & river ghats, textured river water ripple, moss wall UV fix, elevated garlands, deferred Deodar Pine replacement |
| `tasks/T070_ENVIRONMENT_BLENDER_PROPS_AND_WATER.md`, `tasks/00_TASK_INDEX.md`, `reports/evidence/T070/` | Ticket spec, index update, and curated verification screenshots |

## Verification commands and results

- `cmd /c "npm run build"` -> exit `0`; `Offline game snapshot: 34 files, 5951850 bytes, version 12b1b1c44131a060`.
- Against `http://127.0.0.1:4380` (`RACE_TEST_HOOKS=1`, Chromium headless SwiftShader):
  - `node scripts/test-environment.mjs` -> PASS (Case A–F; Phone `38/122/70` draws, Desktop `37/122/79` draws `<= 170`, warm-up `4` frames -> `35` draws, 0 page errors).
  - `node scripts/test-street-art.mjs` -> PASS (`rebuilds.duringRun: 0`, `afterRetry: 0`, fallback/reducedMotion/placement clean, 0 page errors).
  - `node scripts/test-obstacles.mjs` -> PASS.
  - `node scripts/test-hazard-clarity.mjs` -> PASS (`Cases A–G`, `durbarMean: 121`, `riverMean: 121`, `templeMean: 121 <= 136.53`).
  - `node scripts/capture-anime-look.mjs` -> PASS (`Saved 44 records ...; errors: 0`).
- Standalone delivery check (`node scripts/test-delivery.mjs` on local HTTP root + `/lakhey/test/`):
  - PASS (`Median ready: 2342.7 ms <= 2500 ms`, `Max cold visit wire bytes: 4,146,301 <= 7,000,000`, `Duplicate runtime URLs: 0`, offline reload & subpath `/lakhey/test/` 200 OK).

## Browser and device tests

- Tested: Chromium headless (Windows 11, SwiftShader WebGL) at `390x844` and `1280x800` (plus offline/subpath reload).
- Not tested: Physical phone hardware playtest (pending owner verification).

## Evidence

- Blender previews: `art-source/hill_props_v01/preview_{front,hero}.png`
- Runtime verification shots (`reports/evidence/T070/`): `env-desktop-durbar.jpg`, `env-desktop-ghat.jpg`, `env-desktop-pine.jpg`, `hazard-ghat_steps-after-390.jpg`

## Assumptions, defects and blockers

- Noticeable ambient butter-lamp motes (`MOTE` particles) remain visible at the top edge in desktop river/hill views; scoped for `T072` VFX polish.

## Director approvals requested

- Visual acceptance of Blender Deodar Pine trees, textured Bagmati river with riverside shrines, and right-flank courtyard framing behind the festival promenade.

## Suggested next ticket

- `T071` (Phase 3): UI/HUD/UX Polish (`F01`–`F05`, compact `320x568` HUD, static race clarity & modal polish).
