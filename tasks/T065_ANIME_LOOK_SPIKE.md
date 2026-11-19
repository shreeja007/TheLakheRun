# T065 — Anime look spike (toon lighting + ink outlines, switchable)

**Status:** AUTHORIZED (owner in chat 2026-11-19: "implement ... while working on this anime look")
**Milestone:** art-direction exploration
**Dependencies:** research in `docs/ART_STYLE_ANIME_RESEARCH.md`; proposed D-020 (not yet recorded); D-005 nonviolent tone; D-017/D-018 unchanged
**Read:** `AGENTS.md`, `docs/ART_STYLE_ANIME_RESEARCH.md` sections 3–4 only

## Objective

Show the current game in a cel-shaded anime style, using the existing models, behind a URL switch, so the owner can compare it with the normal look on desktop and phone. Code only: no new art, no Blender work.

## In scope

1. New module `src/fx/AnimeLook.ts`:
   - `ANIME_LOOK = new URLSearchParams(location.search).get('anime') === '1'` (default OFF so existing tests and the normal game do not change).
   - `applyToon(material: StandardMaterial)`: override the engine chunk `lightDiffuseLambertPS` for **both** GLSL and WGSL via `material.getShaderChunks(SHADERLANGUAGE_GLSL).set(...)` / `getShaderChunks(SHADERLANGUAGE_WGSL).set(...)`, set `material.shaderChunksVersion` to the engine's current chunk API version string (check `node_modules/playcanvas/build/playcanvas/src/scene/shader-lib/` for the expected value) and call `material.update()`. The replacement keeps the same function signature as the engine's chunk (see `.../glsl/chunks/lit/frag/lightDiffuseLambert.js` and the `wgsl` twin) and returns hard bands: about 2 bands (shade / lit) with a very narrow `smoothstep` edge so the edge is not jagged. Put band thresholds in named constants. Idempotent (applying twice does nothing extra).
   - `addInkOutline(entity: Entity, width: number, color?: Color)`: inverted-hull outline. For every `MeshInstance` under the entity's `render` components, create a second `MeshInstance` with the same mesh and node (copy `skinInstance` and `morphInstance` when present, so animated characters keep working), using one outline material per entity: a `StandardMaterial` with `cull = CULLFACE_FRONT`, black/dark diffuse+emissive, no specular, that pushes vertices outward along the vertex normal in the vertex shader (override the `transformCoreVS` chunk's `getLocalPosition`, GLSL **and** WGSL, or another clean vertex hook you find in the engine source). Append the new instances to the same render component so layers and culling still apply. Width is in world units (camera distance is roughly constant in this runner). Outline instances must not cast shadows and must not be picked up by any game collision or raycast code.
2. When `ANIME_LOOK` is on:
   - Apply `applyToon` to every `StandardMaterial` used by the street, props, obstacles, characters, Pulu Kisi, raths and collectibles (one central pass, e.g. walk the scene graph after models load and also hook the places in `RoadView.ts`, `StreetArt.ts`, `ObstacleArt.ts`, `PlayerController.ts`, `GuardianController.ts` where materials or GLB models are created). Do **not** toon the sky dome, particles, UI or transparent/additive effects.
   - Add ink outlines to Tuku, Lakhey and Pulu Kisi only.
3. When `ANIME_LOOK` is off: zero behaviour change (no extra materials, draw calls or shader variants).

## Out of scope

Rim light, face shadow maps, speed lines, impact frames, new or re-modelled characters, new textures, settings-menu toggle, any change to gameplay, collision, scoring, audio, multiplayer. No edits to `docs/10_DECISIONS.md`.

## Acceptance criteria

- [ ] `npm run build` passes with no new TypeScript errors (Claude runs it).
- [ ] Without `?anime=1` the game renders exactly as before; existing test suites still pass.
- [ ] With `?anime=1`: lit surfaces show hard light/shade bands (no smooth gradient) in all three biomes; Tuku, Lakhey and Pulu Kisi have a visible dark outline that follows their animation (no detached or frozen outline).
- [ ] With `?anime=1`, draw calls at 390x844 stay at or below 170 in every biome (existing `test-environment.mjs` budget).
- [ ] No console errors or shader compile errors in either mode.

## Verification requested

Worker: code only. Claude: build, run test suites, capture before/after screenshots per biome at 390x844 and desktop size into `reports/evidence/T065/`, record draw calls and FPS.

## Deliverables and report

`src/fx/AnimeLook.ts`, minimal hooks in the files above, `reports/T065_RESULT.md` (from `reports/REPORT_TEMPLATE.md`).
