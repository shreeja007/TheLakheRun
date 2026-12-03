# T072 — Phase 4: Distance-Scaled Anime Outlines, VFX Framing & PWA/Asset Hygiene

**Status:** AUTHORIZED (owner autonomous overnight polish delegation on 2026-12-04; branch `feat/intensive-polish`)
**Milestone:** Phase 4 — VFX, Outlines, Audio & Repo Hygiene
**Dependencies:** `T053`, `T054`, `T065`, `T066`, `T067`, `T071`
**Read:** `AGENTS.md`, `docs/ART_STYLE_ANIME_RESEARCH.md`

## Objective

Polish distance legibility in anime cel mode (`?anime=1` / `?anime=dark`), stop 3D ambient motes and Torana celebration bursts from crowding the top camera plane, complete offline PWA precaching for `pine_deodar.glb`, and remove dead duplicate atlas PNGs from `public/models/` (`E-06`) while verifying Web Audio limiter/mix headroom.

## In scope

1. Distance-adaptive inverted-hull ink outlines (`src/fx/AnimeLook.ts`): scale vertex extrusion in GLSL and WGSL `transformCoreVS` gently by camera view depth (`clamp(clipPos.w * 0.115, 0.60, 1.85)`) so distant Pulu Kisi keeps crisp contours and close Lakhey catch frames avoid heavy bloat.
2. VFX camera-clearance tuning (`src/fx/ParticleFxManager.ts`): tighten ambient biome mote height (`playerY + 0.28 + Math.random() * 1.45`) and subtle scale (`0.065–0.09`), and shift `emitToranaMilestoneCelebration` petals/sparkles slightly downrange (`z - 3.2`) with tighter initial scales so celebratory confetti frames ahead of Tuku rather than clipping the camera.
3. Offline PWA precache completeness (`scripts/pwa-build.mjs`): include `models/pine_deodar.glb` in the precached snapshot (35 files total).
4. Dead asset removal (`E-06`): remove unreferenced duplicate atlas PNGs `public/models/lakhey_cartoon_atlas.png` (`1,491,157` B), `public/models/kathmandu_env_atlas.png` (`876,712` B), and `public/models/tuku_cartoon_atlas.png` (`335,417` B) while keeping source originals in `art-source/` and required viewer/fallback GLBs untouched.

## Out of scope

- Further gameplay mechanics changes or server deployment.
- Editing `docs/10_DECISIONS.md`.

## Acceptance criteria

- [ ] `npm run build` succeeds and builds a complete 35-file offline PWA snapshot (`<= 7,000,000` B cold wire transfer).
- [ ] `test-audio-headroom.mjs`, `test-sensory-juice.mjs`, `test-blessings.mjs`, `test-shield-hit.mjs`, `test-character-polish.mjs`, `capture-anime-look.mjs`, `test-race-server.mjs`, and `test-delivery.mjs` all pass with zero shader or console errors.
