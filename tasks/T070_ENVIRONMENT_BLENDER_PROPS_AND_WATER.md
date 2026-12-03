# T070 — Phase 2: Environment Scenery, Blender Deodar Pines, Textured River & Hazard Clarity

**Status:** AUTHORIZED (owner autonomous overnight polish delegation on 2026-12-04; branch `feat/intensive-polish`)
**Milestone:** Phase 2 — Environment & Prop Polish
**Dependencies:** `T040`, `T041`, `T052`, `T054`, `T064`, `T069`
**Read:** `AGENTS.md`, `reports/T064_ENVIRONMENT_AUDIT.md`, `reports/T064_RESULT.md`

## Objective

Eliminate remaining visual "graybox" scenery gaps across the 3 repeating biomes without breaking cold-load delivery budgets, subpath routing, or mid-run batching invariants: replace primitive stacked pine cones with a sculpted Blender 5.3.0 Deodar Pine asset, give the Biome 2 Bagmati River a textured rippling surface and far-bank ghat shrines, frame wide 16:10 desktop right flanks with courtyard architecture behind the festival promenade via pre-merged static geometry, fix stretched moss-wall UVs and coin rectangular shadows, and sharpen `GHAT_STEPS` contrast.

## In scope

1. `art-source/hill_props_v01/` -> `public/models/pine_deodar.glb` built in Blender 5.3.0 (`build_hill_props.py`, `.blend`, `.glb`, `hill_props_atlas.webp`, `preview_front.png`, `preview_hero.png`, `provenance.json`) with deferred single-fetch swap outside runs (`RoadView.ts`).
2. Seamless textured Bagmati River WebP `public/models/textures/tex_river_water.webp` added to `scripts/generate-street-textures.mjs` (`--only` filter added so existing 5 regenerated textures stay byte-identical), applied to `waterMat` with gentle X/Y ripple oscillation.
3. Shared static geometry merger `src/world/MeshMerge.ts` (`mergeStaticRenderHierarchy`), reused by `ObstacleArt.ts` and `RoadView.ts` (`Procession_Static` with right-flank courtyard skyline `E-07`, and `RiverStatic_*` with far-bank ghat terraces & riverside shrines `E-08`).
4. Biome 3 `mossStoneMat` tiling fix (`Vec2(12, 2)`), `Torana` garland cable clearance (`+0.56 m`), soft radial drop shadows on instanced brass coins (`GroundShadow.getSoftShadowTexture` + `CollectibleManager.ts`), and warmer `GHAT_STEPS` teak/brass contrast (`ObstacleManager.ts`).

## Out of scope

- UI/HUD overlays and Friend Race UX (`T071`).
- Anime outline distance scaling, particle motes, audio, and unused asset audit (`T072`).

## Acceptance criteria

- [ ] `npm run build` succeeds with zero TS errors and cold visit transfer remains `<= 7,000,000` bytes with `0` duplicate URLs.
- [ ] `test-environment.mjs`, `test-street-art.mjs`, `test-obstacles.mjs`, `test-hazard-clarity.mjs`, `capture-anime-look.mjs`, and `test-delivery.mjs` all pass with zero errors and draw calls well below `170` per biome.
