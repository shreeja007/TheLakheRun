# T069 — Phase 1: Blender Character Optimization, Soft Ground Shadows & Shared Rig Schema

**Status:** AUTHORIZED (owner autonomous overnight polish delegation on 2026-12-04; branch `feat/intensive-polish`)
**Milestone:** Phase 1 — Character & Rig Polish
**Dependencies:** `T059`, `T060`, `T061`, `T063`, `T065`
**Read:** `AGENTS.md`, `docs/CHARACTER_RESEARCH.md` (D-017, D-018, D-019)

## Objective

Reduce character draw-call and triangle overhead in Blender 5.3.0 while preserving exact runtime rig pivots, upgrade character ground shadows from harsh flat squares to soft radial alpha decals, centralize character/hazard joint names in a typed schema module, and refine sprint/stumble responsiveness without breaking existing animation or camera framing contracts.

## In scope

1. Blender 5.3.0 character assets with editable `.blend`, generator Python scripts, `.glb` exports, multi-angle preview PNGs, and `provenance.json`:
   - `art-source/lakhey_v06/` -> `public/models/lakhey_blockout_v02.glb` (sculpted yak-hair crown spikes and flowing locks, planar sunburst yoke, curved striped arm cuffs, atlas-packed textures down to 2 materials: `Mat_LakheyAtlas` and `Mat_LakheyEyeGlow`, zero baked outline material duplicates, exact 12-node pivot hierarchy preserved).
   - `art-source/pulu_kisi_v02/` -> `public/models/pulu_kisi.glb` (continuous lofted trunk, snug ears, curved draped Jhula saddle cloth, packed single `Mat_PuluKisiAtlas` material).
2. Shared typed rig constants in `src/runner/RigSchema.ts` (`TUKU_RIG_JOINTS`, `GUARDIAN_RIG_JOINTS`, `PULU_RIG_JOINTS`) consumed by `PlayerController.ts`, `GuardianController.ts`, `ObstacleManager.ts`, and `RivalPose.ts`.
3. Shared soft radial shadow texture helper `src/runner/GroundShadow.ts` (`createSoftGroundShadow()`) used by Tuku (`PlayerController.ts`) and Lakhey (`GuardianController.ts`).
4. Sprint and edge-stumble polish (`C-08`, `C-12`) in `src/runner/PlayerController.ts` plus `Mat_LakheyEyeGlow` wiring in `src/runner/GuardianController.ts`.

## Out of scope

- Tuku's locked outfit palette (D-018) or unapproved cultural depictions.
- Environment, scenery, river water, UI/HUD, or VFX changes (deferred to Phases 2–4).
- Editing `docs/10_DECISIONS.md` to record owner approval.

## Acceptance criteria

- [ ] `npm run build` succeeds with zero TypeScript errors and smaller offline bundle footprint.
- [ ] `test-characters.mjs`, `test-character-polish.mjs`, `test-movement.mjs`, `test-home-standoff.mjs`, `test-rival-ghost.mjs`, `test-qa-fixes.mjs`, and `capture-anime-look.mjs` all pass with zero page errors.
- [ ] Multi-angle Blender previews and live WebGL screenshots (normal, `?anime=1`, `?anime=dark`) confirm crisp geometry, soft shadows, and intact rig articulation.
