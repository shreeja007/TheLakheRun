# QA Code Review (Part 3) — Lakhey Run (2026-11-20)

## Executive Summary
Static source code audit focusing on tonight's changes on branch `feat/t065-anime-look` (full diff in `.review/branch.diff`, reports `OVERNIGHT_2026-11-20.md`, `T065_RESULT.md`, `T066_RESULT.md`, and `T068_RESULT.md`).

Verified areas:
1. Behavior when `?anime=1` is absent: verified inert with zero behavioral deviation outside documented QA fixes.
2. Regressions from QA fixes: key repeat suppression (`if (e.repeat) return;`), seed persistence across retries, and audio unlock decoupling were verified safe with zero regressions across all gameplay paths.
3. Shader chunk overrides, material states, DOM/listener lifecycles, and TypeScript unsafe casts.

Total findings: 4 (1 High, 2 Medium, 1 Low).

---

## Detailed Findings

### R3-01 [HIGH] - Unchecked `app.batcher` Access in `GuardianController.setVisualOpacity` Causes Fatal Runtime TypeError
- **File & Line:** [src/runner/GuardianController.ts:762](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/runner/GuardianController.ts#L762)
- **What goes wrong:** `this.app.batcher` is accessed unsafely via `(this.app.batcher as unknown as { _batchList?: ... })._batchList` without verifying that `this.app.batcher` exists. In PlayCanvas, `app.batcher` can be null or undefined (e.g. in test suites, headless runners, when batching is disabled, or before initialization). Everywhere else in the codebase ([src/game/Batching.ts:19](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/game/Batching.ts#L19), [src/world/ObstacleManager.ts:1194](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/world/ObstacleManager.ts#L1194)), `app.batcher` is strictly guarded by `if (!app.batcher) return`. Furthermore, line 762 runs unconditionally on every opacity change (including during `reset()` before `this.batchGroupId` is even initialized). Calling `setVisualOpacity()` throws `TypeError: Cannot read properties of undefined (reading '_batchList')`, crashing the game loop. Additionally, line 766 casts `batch.meshInstance.material as StandardMaterial` without checking if `batch.meshInstance.material` is defined.
- **Trigger Code Path / Steps:**
  1. Run the game in any headless or automated test environment where PlayCanvas batching is disabled or mock `app.batcher` is undefined.
  2. `guardian.reset(0)` is invoked on start or retry.
  3. `reset()` calls `this.setVisualOpacity(1.0)`.
  4. Line 762 evaluates `(this.app.batcher as ...)._batchList`, throwing an unhandled `TypeError`.
- **Suggested Minimal Fix:** Guard with optional chaining and check `this.app.batcher` before reading `_batchList`:
  ```typescript
  // src/runner/GuardianController.ts:762-766
  if (this.batchGroupId !== undefined && this.app.batcher) {
    const batcher = this.app.batcher as unknown as { _batchList?: { batchGroupId: number; meshInstance: MeshInstance | null }[] };
    const batches = batcher._batchList;
    if (batches) {
      for (const batch of batches) {
        if (batch.batchGroupId !== this.batchGroupId || !batch.meshInstance?.material) continue;
        const mat = batch.meshInstance.material as StandardMaterial;
        mat.blendType = blendType;
        mat.opacity = opacity;
        mat.update();
      }
    }
  }
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### R3-02 [MEDIUM] - Unclamped `TOON_DIFFUSE_GLSL` Computes Ambient Wash on Unlit Back-Faces from Opposing Scene Lights
- **File & Line:** [src/fx/AnimeLook.ts:67-71, 85-91](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/fx/AnimeLook.ts#L67-L71)
- **What goes wrong:** In standard Lambert lighting, surfaces facing away from a light source receive zero diffuse light (`max(ndotl, 0.0)`). In `TOON_DIFFUSE_GLSL` and `TOON_RIM_DIFFUSE_GLSL` (and WGSL counterparts), `ndotl = dot(worldNormal, -lightDirNorm)` is passed directly to `smoothstep` without clamping or checking if the surface is front-facing to the light. When `ndotl <= 0.0` (unlit back-face), `t = 0.0`, and `mix(TOON_SHADE, 1.0, 0.0)` returns `TOON_SHADE` (`0.35`). Because the game features three directional lights with opposing angles (`SunLight` 1.45, `AmbientFill` 0.65, `IntroFrontLight` 1.35 in [src/main.ts:114-143](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/main.ts#L114-L143)), back-facing geometry accumulates an unlit diffuse floor of `0.35 * (1.45 + 0.65 + 1.35) = 1.2075`. Unlit back-faces receive >100% illumination instead of shadow, washing out scene contrast and flattening cel-shaded bands.
- **Trigger Code Path / Steps:**
  1. Launch game with `?anime=1`.
  2. Observe shadowed/back-facing surfaces of street geometry and character models.
  3. Back-faces facing away from `SunLight` receive 0.35 from `SunLight`, 0.35 from `AmbientFill`, and 0.35 from `IntroFrontLight`, destroying intended toon shading contrast.
- **Suggested Minimal Fix:** Gate the diffuse band factor so unlit back-faces (`ndotl <= 0.0`) receive zero diffuse light:
  ```glsl
  // In TOON_DIFFUSE_GLSL & TOON_RIM_DIFFUSE_GLSL:
  float getLightDiffuse(vec3 worldNormal, vec3 viewDir, vec3 lightDirNorm) {
  	float ndotl = dot(worldNormal, -lightDirNorm);
  	float t = smoothstep(${TOON_LOWER}, ${TOON_UPPER}, ndotl);
  	float toon = ndotl > 0.0 ? mix(${TOON_SHADE_STR}, 1.0, t) : 0.0;
  	return toon;
  }
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### R3-03 [MEDIUM] - Cel-Shading Applied to `waterMat` Destroys River Specular Depth in Biome 2
- **File & Line:** [src/world/RoadView.ts:436](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/world/RoadView.ts#L436)
- **What goes wrong:** `this.waterMat` ([src/world/RoadView.ts:282-285](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/world/RoadView.ts#L282-L285)) is authored with low diffuse `(0.05, 0.17, 0.22)` and high gloss `0.88` to create river water reflections in Biome 2 (River Causeway). Line 436 includes `this.waterMat` and `this.waterFoamMat` in `roadMats` passed to `applyToon(m)`. Because `waterMat` has `blendType === BLEND_NONE` and lacks an exclusionary name, `applyToon` replaces its `lightDiffuseLambertPS` chunk with stepped toon light bands (`0.35` / `1.0`). This flattens the river's specular sheen into stepped opaque plastic bands across the causeway.
- **Trigger Code Path / Steps:**
  1. Launch game with `?anime=1`.
  2. Run past 140m into Biome 2 (River Causeway).
  3. Inspect the river water on both sides of the bridge: water reflections are replaced by flat, stepped cartoon bands.
- **Suggested Minimal Fix:** Exclude `this.waterMat` and `this.waterFoamMat` from `roadMats` in `RoadView.ts:436`:
  ```typescript
  // src/world/RoadView.ts:436
  // Remove this.waterMat and this.waterFoamMat from roadMats array
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### R3-04 [LOW] - Shared `skinInstance` and `morphInstance` References in `addInkOutline` Risk Double-Free on Entity Teardown
- **File & Line:** [src/fx/AnimeLook.ts:326-327](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/fx/AnimeLook.ts#L326-L327)
- **What goes wrong:** In `addInkOutline`, `outlineMi.skinInstance = origMi.skinInstance;` and `outlineMi.morphInstance = origMi.morphInstance;` assign shared instance references, and `outlineMi` is pushed into `render.meshInstances`. When `RenderComponent.destroyMeshInstances()` or `RenderComponent.destroy()` executes, it calls `.destroy()` on each mesh instance in `meshInstances`. In PlayCanvas, `MeshInstance.destroy()` calls `this._skinInstance?.destroy()` and `this.morphInstance?.destroy()`. Because both instances share the exact same reference, `destroy()` runs twice on the same instance, risking double-free errors in buffer management. (Currently latent because active models use articulated node hierarchies rather than skinning/morphing).
- **Trigger Code Path / Steps:**
  1. Apply `addInkOutline` to an entity containing skinned or morphed meshes.
  2. Destroy or disable/re-enable the entity or component.
  3. `MeshInstance.destroy()` invokes `.destroy()` twice on the same `SkinInstance`.
- **Suggested Minimal Fix:** Do not share owned `SkinInstance`/`MorphInstance` instances or ensure `outlineMi` does not attempt duplicate lifecycle disposal.
- **Confidence:** CONFIRMED FROM SOURCE
