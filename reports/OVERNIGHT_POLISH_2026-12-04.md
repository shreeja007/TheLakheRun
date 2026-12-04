# Overnight Autonomous Polish Summary — 2026-12-04

**Branch:** `feat/intensive-polish` (branched from committed `feat/t065-anime-look` at `acc5d0b`, zero unpushed changes; `master`, `staging`, `staging_v2`, and `feat/t065-anime-look` untouched)  
**Blender Version Used:** Blender `5.3.0` (`blender-launcher.exe`)  
**Browser / Build Target:** Chromium headless (`chrome`, SwiftShader WebGL), `npm run build` (`Offline game snapshot: 35 files, 5997409 bytes, version 7c3c4aa76ab40dea`)

## How to preview locally

```powershell
cmd /c "npm run build"
cmd /c "npm run preview"
```

- Normal look: `http://localhost:4173/`
- Warm anime look: `http://localhost:4173/?anime=1`
- High-contrast anime dark mode: `http://localhost:4173/?anime=dark`

*(For automated `test:escape` runs, launch Vite preview with `RACE_TEST_HOOKS=1`.)*

---

## Phase-by-Phase Summary

### Phase 0 — Baseline Cleanup (`feat/t065-anime-look`: `dd0f22b`, `acc5d0b`)
- Restored ~66 noisy historical evidence overwrites across `T032`–`T057` and removed untracked `reports/evidence/T032/desktop-focused-shortcuts.png`.
- Rebuilt and re-verified `test-qa-fixes.mjs` and `capture-anime-look.mjs` (replacing the earlier 28 KB blank `normal_desktop_pine.jpg` with a full `122,766` B 3D render; 44 records, 0 errors).
- Committed `dd0f22b` (`T065/QA-R3: add ?anime=dark contrast variant, R3-01 batcher guard, and verified evidence`) and `acc5d0b` (`docs: save standalone project description, strategy, and UX QA reports`), then branched cleanly to `feat/intensive-polish`.

### Phase 1 (`T069`) — Blender Characters, Soft Ground Shadows & Shared Rig Schema (`4bcd3dc`)
- **Lakhey v0.6 (`art-source/lakhey_v06/` -> `public/models/lakhey_blockout_v02.glb`):** Sculpted yak-hair crown spikes and locks, planar sunburst yoke, and curved striped arm cloths in Blender 5.3.0. Reduced asset footprint from `1,853,904` B / 9 materials / 35,892 triangles down to `403,536` B / 2 materials (`Mat_LakheyAtlas`, `Mat_LakheyEyeGlow`) / `11,284` triangles while preserving the exact 12-node pivot hierarchy.
- **Pulu Kisi v0.2 (`art-source/pulu_kisi_v02/` -> `public/models/pulu_kisi.glb`):** Rebuilt in Blender 5.3.0 with continuous lofted trunk, snug ears, and draped gold-trimmed Jhula cloth (`224,464` B / 8 materials -> `140,060` B / 1 material `Mat_PuluKisiAtlas` / `5,628` triangles).
- **Shared Rig Schema (`src/runner/RigSchema.ts`) & Soft Shadows (`src/runner/GroundShadow.ts`):** Unified `TUKU_RIG_JOINTS`, `GUARDIAN_RIG_JOINTS`, and `PULU_RIG_JOINTS`; replaced opaque dark square shadow planes under Tuku and Lakhey with a cached 64x64 radial alpha gradient decal.
- **Motion & Glow Polish:** Fuller Tuku sprint leg swing (`42.0` deg while keeping `strideTime += dt * (this.currentSpeed * 1.05)` cadence), solo edge-stumble lateral camera bias (`bumpCamBias = this.raceView ? 0 : bumpOffsetX * 0.30`), and `Mat_LakheyEyeGlow` wiring.

### Phase 2 (`T070`) — Environment Scenery, Blender Pines, Textured River & Hazard Clarity (`fe06c4e`)
- **Sculpted Deodar Pine (`art-source/hill_props_v01/` -> `public/models/pine_deodar.glb`):** Created in Blender 5.3.0 (`468` triangles, 1 material `Mat_HillProps`, `43,232` bytes), swapped once outside active runs (`RoadView.loadDeferredHillProps()` + `attachPineTemplate()`) to replace primitive stacked cones in Biome 3 (`Pine Hill` phone draw calls reduced `90` -> `70` in Phase 2, `75` in final sweep).
- **Bagmati River Water & Riverside Ghats (`public/models/textures/tex_river_water.webp`):** Added a `9,820`-byte seamless flowing water texture (`scripts/generate-street-textures.mjs --only=tex_river_water.webp`) with subtle X/Y ripple motion and terraced left-bank brick/stone ghats + lakeside shrines.
- **Shared Static Mesh Merger & Desktop Right-Flank Skyline (`src/world/MeshMerge.ts`):** Extracted `mergeStaticRenderHierarchy` from `ObstacleArt.finish()` and reused it on `RiverStatic_*` and `Procession_Static`, adding a Newar courtyard facade skyline behind the festival promenade while cutting `Ghat` phone draw calls (`131` -> `117` in final sweep) and startup loading draw calls.
- **Additional World Polish:** Corrected Biome 3 `mossStoneMat` tiling (`Vec2(12, 2)`), raised `Torana` garlands (`+0.56 m`) for desktop camera clearance, applied `getSoftShadowTexture` to instanced coins in `CollectibleManager.ts`, and boosted `GHAT_STEPS` carved amber-teak / brass contrast in `ObstacleManager.ts`.

### Phase 3 (`T071`) — UI/HUD/UX Polish & `F01–F05` Remediation (`69f7435`)
- **`F01`:** Added `#race-static-note` inside Settings (`index.html`, `FriendRace.ts`), automatically revealed when `/race/health` is unavailable while keeping `#btn-friend-race` hidden on the static Home card.
- **`F02`:** Clarified the idle tease button to `😜 Tease · Dare` with accessible tooltip/`aria-label`, DOM-cached `.keyboard-hint` child handling in `src/main.ts`, and sharper Step 5 guidance in `src/ui/ControlsTutorial.ts`.
- **`F03`:** Consolidated `< 380px` running HUD sizing in `src/ui/mobile.css`, hid `.keyboard-hint` across coarse/compact/short-landscape viewports, and prevented `#btn-tease` wrapping in `667x375` short landscape (`milestone-320x568.png` and `milestone-667x375.png` verified clutter-free).
- **`F04`:** Updated Game Over cause copy in `src/main.ts` to Kathmandu festival terminology (`Festival Timber Barricade`, `Rolling Earthenware Matka`, `Sliding Temple Gate`, `Bazaar Supply Crates`).
- **`F05`:** Added cursor-preserving live uppercase normalization + `text-transform: uppercase` to `#race-code-input` in `src/multiplayer/FriendRace.ts`.

### Phase 4 (`T072`) — Distance-Scaled Anime Outlines, VFX Framing & Asset/PWA Hygiene (`7279892`)
- **Distance-Adaptive Ink Outlines (`src/fx/AnimeLook.ts`):** Scaled GLSL & WGSL inverted-hull extrusion cleanly with clip depth (`clamp(clipPos.w * 0.115, 0.60, 1.85)`) so distant approaching Pulu Kisi renders bold contours without bloating close-up Lakhey catch shots.
- **VFX Clearance (`src/fx/ParticleFxManager.ts`):** Lowered ambient biome motes (`playerY + 0.28 + Math.random() * 1.45`) and moved `emitToranaMilestoneCelebration` petals/sparkles slightly downrange (`z - 3.2`) with smaller initial scale so celebrations frame clearly down the alley.
- **PWA Precache Completeness & Unused PNG Removal (`scripts/pwa-build.mjs`, `E-06`):** Added `models/pine_deodar.glb` to the 35-file offline snapshot (`5,997,409` bytes) and removed 3 unreferenced duplicate PNG atlases totaling `2,703,286` bytes (`lakhey_cartoon_atlas.png`, `tuku_cartoon_atlas.png`, `kathmandu_env_atlas.png`) from `public/models/` (source copies preserved in `art-source/`).

---

## Final Build & Automated Verification (`7279892`)

All **25 automated suites** passed against the final built production snapshot (`5,997,409` bytes, `35` offline files) on `http://127.0.0.1:4380` (`RACE_TEST_HOOKS=1`, Chromium headless SwiftShader) and standalone Node servers:

| # | Suite | Result |
|---|---|---|
| 1 | `scripts/test-ui-mobile.mjs` | PASS (18/18 checks, 35 offline files) |
| 2 | `scripts/test-hud.mjs` | PASS (57/57 checks, 0 overlaps across 390–1280px) |
| 3 | `scripts/test-first-minute.mjs` | PASS (390x844, 844x390, 1280x800, blocked storage fallback) |
| 4 | `scripts/test-home-standoff.mjs` | PASS (all cases across 390x844, 844x390, 1280x800) |
| 5 | `scripts/test-movement.mjs` | PASS (stride peaks, 0 unfair rows, 0 page errors) |
| 6 | `scripts/test-obstacles.mjs` | PASS |
| 7 | `scripts/test-hazard-clarity.mjs` | PASS (Cases A–G, `durbarMean/riverMean/templeMean = 110 <= 136.53`) |
| 8 | `scripts/test-settings.mjs` | PASS (incl. `dialog320x568` unclipped, storage fallback, best marker) |
| 9 | `scripts/test-street-art.mjs` | PASS (`rebuilds.duringRun = 0`, `afterRetry = 0`) |
| 10 | `scripts/test-friend-race.mjs` | PASS (13/13 scenarios, 0 page errors) |
| 11 | `scripts/test-escape-race.mjs` | PASS (10/10 checks) |
| 12 | `scripts/test-sensory-juice.mjs` | PASS (5/5 checks) |
| 13 | `scripts/test-blessings.mjs` | PASS (7/7 checks) |
| 14 | `scripts/test-shield-hit.mjs` | PASS (238/238 checks across 36 scenarios) |
| 15 | `scripts/test-characters.mjs` | PASS (6/6 checks) |
| 16 | `scripts/test-character-polish.mjs` | PASS (Cases A–F after re-run from transient line-361 screenshot timeout in chained run) |
| 17 | `scripts/test-rival-ghost.mjs` | PASS (15/15 scenarios, 0 page errors) |
| 18 | `scripts/test-audio-headroom.mjs` | PASS (Normal `peak=0.8410 <= 0.95`, `over1=0`, `RMS=0.1572 >= 0.12`; Overlap `peak=0.8053`; Mute `0.0000`) |
| 19 | `scripts/test-environment.mjs` | PASS (Phone `38/117/75` draws, Desktop `37/124/80` draws `<= 170`) |
| 20 | `scripts/test-qa-fixes.mjs` | PASS (`QA-01`..`QA-09`, `R2-02`, 0 page errors) |
| 21 | `scripts/test-polish.mjs` | PASS (`320x568`, `390x844`, `667x375`, `844x390`, `1280x800`) |
| 22 | `scripts/capture-anime-look.mjs` | PASS (44 records across normal/`?anime=1`/`?anime=dark`, 0 errors) |
| 23 | `node --test scripts/test-race-server.mjs` | PASS (20/20 tests) |
| 24 | `node --test scripts/test-race-hosting.mjs` | PASS (3/3 modes: `built`, `dev`, `preview`) |
| 25 | `scripts/test-delivery.mjs` | PASS (Median ready `1118.6 ms <= 2500`, Max wire `4,147,066 <= 7,000,000`, 0 duplicates, offline + `/lakhey/test/` 200 OK) |

---

## Remaining Manual Verification & Director Decisions

- **Not tested:** Physical Android / iPhone hardware touch feel, real mobile Safari iOS audio unlock, and hardware GPU performance in `?anime=1` / `?anime=dark` (all automated runs used Windows Chromium headless SwiftShader).
- **Director approvals requested:**
  1. Visual approval of Blender assets: Lakhey v0.6, Pulu Kisi v0.2, and Deodar Pine v0.1 (`art-source/lakhey_v06/`, `pulu_kisi_v02/`, `hill_props_v01/`).
  2. Visual approval of textured Bagmati river, right-flank courtyard architecture, distance-scaled anime outlines, and soft radial shadows (`reports/evidence/T069/`..`T072/`).
  3. Copy approval of `😜 Tease · Dare`, static Settings multiplayer availability note, and harmonized Kathmandu obstacle descriptions in `src/main.ts`.
  4. Whether to merge `feat/intensive-polish` into `feat/t065-anime-look` / `staging_v2` once phone playtest passes (`docs/10_DECISIONS.md` intentionally left unedited for owner decision logging).
