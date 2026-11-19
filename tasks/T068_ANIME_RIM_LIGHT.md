# T068 — Anime rim light on characters (anime mode only)

**Status:** AUTHORIZED (owner 2026-11-20: overnight autonomous improvement on branch `feat/t065-anime-look`)
**Dependencies:** T065 (`src/fx/AnimeLook.ts`)
**Read:** `AGENTS.md`, this ticket, `src/fx/AnimeLook.ts`, research `docs/ART_STYLE_ANIME_RESEARCH.md` §3.2

## Objective

Give Tuku, Lakhey and Pulu Kisi a thin bright anime rim light on their silhouette edges in anime mode, so they pop against the busy street. Street and props stay as they are.

## In scope

1. In `src/fx/AnimeLook.ts` add a character variant of the toon diffuse chunk (GLSL and WGSL) used via a new option, e.g. `applyToon(material, { rim: true })`. Same signature as the engine's `getLightDiffuse(worldNormal, viewDir, lightDirNorm)`. Keep the existing two-band toon term, and add a rim term:
   `rim = smoothstep(RIM_START, RIM_END, 1.0 - max(dot(worldNormal, viewDir), 0.0))`, only on the side facing the light (multiply by `smoothstep(-0.1, 0.2, ndotl)`), scaled by `RIM_STRENGTH`. Return `toon + rim`. Check the sign convention of `viewDir` in the engine source (`node_modules/playcanvas/build/playcanvas/src/scene/shader-lib/glsl/chunks/lit/...`) so the rim appears on the silhouette, not in the middle of the body. Start with `RIM_START 0.55`, `RIM_END 0.75`, `RIM_STRENGTH 0.6` as named constants.
2. A material that already had the plain toon chunk must be upgradable to the rim variant (the T065 idempotency set must not block it), and a rim material must not be downgraded back by a later plain `applyToon` call.
3. `applyAnimeLookToEntity(entity, outline, width, color)` gets a way to request rim (extra optional parameter or options object). Use rim for Tuku (`PlayerController.ts`), Lakhey (`GuardianController.ts`) and Pulu Kisi (`ObstacleManager.ts`) model calls only. Do not change the outline materials.
4. Without `?anime=1`: zero change.

## Out of scope

Street/prop rim, face shadow maps, new textures, gameplay, other files. No docs/tests/scripts edits.

## Acceptance

- [ ] Build passes; existing suites pass (supervisor).
- [ ] Anime mode: characters show a thin bright edge on the lit side of their silhouette; the body centre is unchanged.
- [ ] No console or shader errors; draw calls unchanged.
