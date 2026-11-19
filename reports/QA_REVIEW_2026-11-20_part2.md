# QA Code Review (Part 2) — Lakhey Run (2026-11-20)

## Executive Summary
Static source code audit across `src/fx/AnimeLook.ts`, `src/fx/AnimeScreenFx.ts`, `src/fx/ParticleFxManager.ts`, `src/world/RoadView.ts`, `src/world/StreetArt.ts`, `src/world/ObstacleArt.ts`, `src/audio/SoundManager.ts`, `src/multiplayer/*.ts` (`RaceClient.ts`, `FriendRace.ts`, `RivalGhost.ts`, `RivalPose.ts`), and the related wiring in `src/main.ts`.

Total findings: 6 (3 High, 2 Medium, 1 Low).

---

## Detailed Findings (Sorted by Severity)

### QA-08 [HIGH] - Invalid `#ifdef defined(BATCH)` in GLSL and WGSL Ink Outline Shaders Breaks Batched Outline Transforms
- **File & Line:** [src/fx/AnimeLook.ts:81, 145](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/fx/AnimeLook.ts#L81)
- **What goes wrong:** `#ifdef defined(BATCH)` is invalid preprocessor syntax in both GLSL and WGSL. `#ifdef` expects a simple macro identifier (e.g., `#ifdef BATCH`), whereas `#if` expects an expression (e.g., `#if defined(BATCH)`). Because `#ifdef` evaluates the macro name `defined` (which is never defined), the entire batch branch evaluates to `false` (or causes hard shader compilation errors like `syntax error, unexpected IDENTIFIER` on strict WebGL/mobile drivers such as Apple WebGL and Qualcomm Adreno). Consequently, any dynamically batched entity (e.g., batched Pulu Kisi or batched scenery) falls through to `#else return matrix_model;`. Because batched meshes do not possess individual `matrix_model` uniforms, their ink outlines collapse to the world origin `(0, 0, 0)` or fail to render.
- **Trigger Code Path / Steps:**
  1. Load the game with anime mode enabled (`?anime=1`).
  2. Spawn any batched model with an ink outline attached (e.g. `batchArticulatedModel` or batched obstacles).
  3. On strict WebGL/WebGPU drivers, shader compilation crashes on `#ifdef defined(BATCH)`.
  4. On permissive drivers, `#ifdef defined(BATCH)` evaluates to `false`, executing `#else return matrix_model;`.
  5. The outline geometry remains unpositioned at the origin rather than deforming with the batched bone transforms.
- **Suggested Minimal Fix:** Replace `#ifdef defined(BATCH)` with `#if defined(BATCH)` in both GLSL (line 81) and WGSL (line 145):
  ```typescript
  // src/fx/AnimeLook.ts:81 (GLSL)
  #if defined(BATCH)
  	#include "skinBatchVS"
  	mat4 getModelMatrix() {
  		return getBoneMatrix(vertex_boneIndices);
  	}

  // src/fx/AnimeLook.ts:145 (WGSL)
  #if defined(BATCH)
  	#include "skinBatchVS"
  	fn getModelMatrix() -> mat4x4f {
  		return getBoneMatrix(vertex_boneIndices);
  	}
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### QA-09 [HIGH] - Shared Particle Materials Mutated In-Place Per-Spawn Permanently Corrupts Colors of Other Particles
- **File & Line:** [src/fx/ParticleFxManager.ts:982-984, 1035-1037, 1170-1177, 1215-1217, 1256-1263, 1301-1303, 1336-1338](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/fx/ParticleFxManager.ts#L982-L984)
- **What goes wrong:** All pooled particles in category `SPARKLE` share `this.goldSparkleMat`, and all particles in category `MOTE` share `this.moteMat`. When `emitWaterSplash` executes, it mutates `p.material.diffuse.set(0.65, 0.90, 1.0)` and calls `p.material.update()`. Because `this.goldSparkleMat` is shared across all sparkle instances, collecting coins (`emitCoinSparkle`, lines 480–515, which never resets diffuse) permanently produces water-splash cyan sparkles instead of gold for the remainder of the session. Furthermore, in `emitWindGaleStreaks` (lines 1035–1037) and `emitToranaMilestoneCelebration` (lines 1170–1177), `p.material.diffuse` is mutated in a loop over particles, forcing all active motes on screen to instantly snap to the color of the final loop iteration and triggering redundant material re-hashes.
- **Trigger Code Path / Steps:**
  1. Runner enters Biome 2 (River Causeway) or hits a water splash hazard triggering `emitWaterSplash(x, y, z)`.
  2. Line 982 sets `p.material.diffuse.set(0.65, 0.90, 1.0)`. Since `p.material` is `this.goldSparkleMat`, the shared gold sparkle material is now light blue/cyan.
  3. Later, runner collects a gold coin, triggering `emitCoinSparkle(x, y, z)` (lines 480–515).
  4. `emitCoinSparkle` does not reset `diffuse`, assuming `this.goldSparkleMat` is gold.
  5. The coin sparkles appear cyan/blue for the remainder of the run.
- **Suggested Minimal Fix:** Do not mutate shared materials in per-particle spawn methods. Create dedicated `StandardMaterial` instances for distinct particle types (e.g. `waterSplashMat`, `prayerFlagMats`, `marigoldMat`), or use vertex colors/per-instance uniforms:
  ```typescript
  // src/fx/ParticleFxManager.ts
  private waterSplashMat: StandardMaterial;
  // Initialize in constructor and assign to splash particles instead of mutating this.goldSparkleMat.
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### QA-10 [HIGH] - `SoundManager.unlock()` Prematurely Starts Gameplay Chase Music in Friend Race Lobby and on Initial Window Interaction
- **File & Line:** [src/audio/SoundManager.ts:137-142](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/audio/SoundManager.ts#L137-L142), [src/multiplayer/FriendRace.ts:80](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/multiplayer/FriendRace.ts#L80), [src/main.ts:923](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/main.ts#L923)
- **What goes wrong:** `SoundManager.unlock()` eagerly starts gameplay chase music: `if (!this.isMusicPlaying && !this.isMutedState) { this.startMusic(); }`. In `FriendRace.ts:80`, when a player clicks "Ready to race" while waiting in the lobby dialog, `this.game.unlockRaceAudio()` calls `this.sound.unlock()`, causing the heavy 134 BPM Dhime drum loop to blast immediately while both players are still waiting for the opponent in the lobby dialog. Additionally, any initial click on the window (line 923 of `main.ts`: `pointerdown`) calls `unlock()`, which prematurely starts the chase music if the player interacts with menu items on the Home screen prior to pressing Play.
- **Trigger Code Path / Steps:**
  1. Open Friend Race lobby modal by clicking "Friend Race".
  2. Click "Ready to race" while waiting for a friend to join or ready up.
  3. `this.game.unlockRaceAudio()` is invoked, calling `SoundManager.unlock()`.
  4. `SoundManager.unlock()` executes `this.startMusic()`.
  5. The fast-paced gameplay Dhime music begins blaring in the lobby before room preparation, countdown, or race start.
- **Suggested Minimal Fix:** Remove `this.startMusic()` from `SoundManager.unlock()`. Unlocking should only initialize and resume the `AudioContext`. Music playback should be governed exclusively by gameplay state transitions (`startMusic()` on run start):
  ```typescript
  // src/audio/SoundManager.ts:137-142
  public unlock(): void {
    this.initContext();
  }
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### QA-11 [MEDIUM] - `addInkOutline` Double-Registers Mesh Instances in Scene Layers Leaking Ghost Meshes Across Disables
- **File & Line:** [src/fx/AnimeLook.ts:243-275](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/fx/AnimeLook.ts#L243-L275)
- **What goes wrong:** `addInkOutline` both appends `outlineMi` directly to `render.meshInstances` (line 263) AND manually registers it to layers with `layer.addMeshInstances([outlineMi], true)` (line 270). When an entity with an outline is disabled and re-enabled (such as during obstacle pooling/recycling or warm-up in `ObstacleManager`), PlayCanvas's `RenderComponent.onEnable()` runs `addToLayers()` which adds all `render.meshInstances` to layers, creating duplicate layer registrations. On disable, `removeFromLayers()` only splices one match, leaving lingering outline mesh instances in the layer list that can continue rendering or cause memory leaks.
- **Trigger Code Path / Steps:**
  1. Call `applyAnimeLookToEntity(obstacleEntity, true)` on an enabled entity.
  2. Line 263 appends `outlineMi` to `render.meshInstances`. Line 270 adds `outlineMi` to `layer`.
  3. When the obstacle is recycled via `obstacle.enabled = false` and subsequently `obstacle.enabled = true`, `RenderComponent.addToLayers()` registers all items in `render.meshInstances`, duplicating layer registrations.
- **Suggested Minimal Fix:** Do not manually call `layer.addMeshInstances([outlineMi], true)` if `outlineMi` is pushed into `render.meshInstances`, or use the official `render.meshInstances` setter to let PlayCanvas handle layer binding synchronously:
  ```typescript
  // src/fx/AnimeLook.ts:263-273
  instances.push(outlineMi);
  // Remove manual layer.addMeshInstances call, or properly manage layer lifecycle.
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### QA-12 [MEDIUM] - Redundant `skyMat.update()` Called Every Frame in Main Render Loop Triggers Continuous Shader Parameter Dirtying
- **File & Line:** [src/main.ts:857-864](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/main.ts#L857-L864)
- **What goes wrong:** In `app.on('update')`, lines 857–864 update `skyMat.emissive` based on biome sunset color lerp and immediately call `skyMat.update()`. In PlayCanvas, calling `material.update()` marks the material dirty, invalidates cached uniform parameters, and triggers hash recalculation and sort cache churn every frame at 60Hz. Uniform parameters like `emissive` are automatically uploaded to the GPU each frame by the renderer without dirtying the material.
- **Trigger Code Path / Steps:**
  1. Start the game.
  2. In every animation frame, `skyMat.emissive.set(...)` and `skyMat.update()` execute.
  3. Profiling shows continuous material parameter invalidation and GC pressure from repeated `update()` calls.
- **Suggested Minimal Fix:** Remove `skyMat.update()` from the per-frame loop; `skyMat.emissive` is tracked and uploaded automatically:
  ```typescript
  // src/main.ts:857-864
  if (skyMat.emissive) {
    skyMat.emissive.set(
      0.72 + currentSunColor.r * 0.28,
      0.72 + currentSunColor.g * 0.28,
      0.72 + currentSunColor.b * 0.28
    );
    // Remove: skyMat.update();
  }
  ```
- **Confidence:** CONFIRMED FROM SOURCE

---

### QA-13 [LOW] - `RaceClient.onclose` Reports Handshake Failure for Mid-Race Disconnects
- **File & Line:** [src/multiplayer/RaceClient.ts:87-91](file:///C:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original/src/multiplayer/RaceClient.ts#L87-L91)
- **What goes wrong:** In `RaceClient.connect()`, the default failure string is initialized to `"Cannot reach the race service. Try again when connected, or return to solo play."`. If the socket disconnects mid-race after a successful connection (e.g. server restart, socket drop, or timeout), `socket.onclose` calls `this.onDisconnect(failure)`. If `this.room` is unset at that moment (or if `onDisconnect` receives `failure`), the user is shown an initial handshake failure notice rather than a mid-race connection loss message.
- **Trigger Code Path / Steps:**
  1. Connect to a friend race.
  2. Disconnect network or close WebSocket during gameplay.
  3. `onclose` fires with the initial connection failure string.
- **Suggested Minimal Fix:** Reset or rephrase `failure` once connection is established so subsequent disconnects accurately report connection loss.
- **Confidence:** INFERRED

---

## Areas Verified With No Serious Defects

- **`src/fx/AnimeScreenFx.ts`**: Visibility change cleanly stops active speed lines and impact frames; safety timer (150ms) guarantees screen flash overlay is never stuck on screen during backgrounding or frame drops; `prefers-reduced-motion` and `reduceShake` settings are strictly honored; Canvas DPR scaling is properly clamped to `Math.min(devicePixelRatio, 2)`.
- **`src/world/RoadView.ts`**: The 14-tile recycling pool deterministically preserves the 420m 3-biome loop and milestone/finish arch alignments; static and promenade figures are pre-allocated; no uncollected WebGL or texture leaks across tile wrapping.
- **`src/world/StreetArt.ts`**: Street kit models are attached only outside runs (`!isRunning`), eliminating mid-run batch rebuild hitches; spectator cheer animations are framerate-independent via `dt * rate`; bulb meshes and materials are efficiently cached.
- **`src/world/ObstacleArt.ts`**: Geometry baking in `finish()` correctly merges transforms, normals, and UVs into single meshes per material; instruction signs cache canvas textures by label string in a Map without per-spawn allocations.
