# Release Checklist — Lakhey Run

**Date:** 2026-11-17  
**Branch:** `claude/staging-work` (built on local `staging`, including T048–T054 polish and T055 release prep)  
**Status:** All automated test suites passing on local supervisor runs. Physical device testing, cultural/rights sign-off, and Game Director acceptance pending.

---

## 1. Automated (done, re-run before release)

Re-run all suites against a local production build (`npm run build`) and preview before release:

- [ ] `npm run build` — TypeScript compile and Vite production bundle
- [ ] `npm run test:ui` — UI layout, touch emulation, offline service worker, responsive viewports
- [ ] `npm run test:hud` — HUD nonshrinking distance, unclipped shield row, latched catch telemetry, sticky dialog exits
- [ ] `npm run test:first-minute` — Single home Play button, default-hidden touch buttons, hint queues, 0.40s retry camera
- [ ] `npm run test:movement` — Gesture A–G cases, swipe chaining, single bounce/bob per footstep
- [ ] `npm run test:obstacles` — Obstacle collision boxes, clearance rules, 24 crossing scenarios
- [ ] `npm run test:hazard-clarity` — Action cues on all 9 hazards, flag hint once per session, Lakhey occlusion/closing checks
- [ ] `npm run test:settings` — Settings panel, volume sliders, screen shake, vibration, local storage fallback
- [ ] `npm run test:street` — Durbar street kit, asset loading, building textures
- [ ] `npm run test:sensory` — Ghungroo audio, haptics, landing tap, razor vault
- [ ] `npm run test:blessings` — Sel Roti Prasad Shield, Samay Baji offering, lead boost
- [ ] `npm run test:ghost` — Translucent rival ghost, pose relay, race-only camera
- [ ] `npm run test:race:server` — Node test runner suite for local race WebSocket server
- [ ] `npm run test:race:hosting` — Race server hosting integration checks
- [ ] `npm run test:race` — Two-client race lifecycle, room codes, finish/tie handling
- [ ] `npm run test:escape` — 1,120m escape race, finish torana gate, sprint corridor (requires preview started with `RACE_TEST_HOOKS=1`)
- [ ] `npm run test:audio` — Audio headroom, master limiter (< 0.95 peak, 0 samples > 1.0, RMS ≥ 0.12), mute settling
- [ ] `npm run test:delivery` — First-visit transfer (< 7 MB, 0 duplicate URLs), deferred raths, subpath `/lakhey/test/` and root
- [ ] `node scripts/test-polish.mjs` — Multi-viewport polish audit assertions and storage-denial robustness

---

## 2. Owner on a Real Android Phone

Test personally on a physical Android handset (Chrome):

- [ ] **Swipe chaining feel (T048):** Drag in one press and change directions (e.g., left then up, or left then right then down); verify lane/jump/slide responds smoothly without lifting finger.
- [ ] **Running bounce:** Check running bob cadence (one gentle body and camera bounce per footstep).
- [ ] **First-minute hints:** Verify Tease dare rule, food pickups (Prasad / Samay Baji), and 2x skill multiplier hints are clear and readable.
- [ ] **Touch controls:** Verify movement buttons are hidden by default on touch screens; verify toggle in Settings ("Show on-screen buttons") reveals them.
- [ ] **Audio loudness & balance (T053):** Listen through phone speakers and headphones; verify the new limiter and 0.62 master gain do not make the game too quiet.
- [ ] **Lakhey visibility (T052):** Confirm Lakhey is tucked down/faded at rest (road behind Tuku unobstructed) but clearly rises and turns opaque when closing in.
- [ ] **Hazard readability at speed:** Confirm `JUMP`, `DODGE`, and `SLIDE` action signs are instantly readable across all biomes (especially river boardwalk steps and bridge rope).
- [ ] **Visual smoothness:** Watch for any frame drops or hitches when Lakhey fades/surges or when background raths finish loading.
- [ ] **Haptics / Vibration:** Confirm device vibration triggers on edge bumps, crash impact, near misses, and pickups.

---

## 3. iPhone / Safari

Never tested in development; full verification required:

- [ ] Test in Mobile Safari on a physical iPhone.
- [ ] Verify WebGL canvas rendering, performance, and framerate stability.
- [ ] Verify touch swipe responsiveness and absence of iOS gesture conflicts (pinch, pull-to-refresh).
- [ ] Verify Web Audio unlocks on first user tap and plays without stutter or latency.
- [ ] Verify viewport sizing, safe-area insets, and dynamic island / notch padding.
- [ ] Verify layout in both portrait and landscape orientations.

---

## 4. Rights and Culture

- [ ] **Unverified public assets (T049 audit):** Establish explicit upstream provenance/license records for:
  - `public/models/tuku_blockout_v02.glb`
  - `public/models/lakhey_blockout_v01.glb`
  - `public/models/lakhey_blockout_v02.glb`
  - `public/models/tuku_refined_v03.glb`
  - Five legacy files: `kathmandu_facade_variant_a.glb`, `kathmandu_facade_variant_b.glb`, `kathmandu_obstacle_barrel.glb`, `kathmandu_obstacle_hurdle.glb`, `kathmandu_road_tile.glb`
  - Three standalone atlases: `kathmandu_env_atlas.png`, `lakhey_cartoon_atlas.png`, `tuku_cartoon_atlas.png`
  - The original source images behind the tiling textures in `public/models/textures/` (`tex_*.webp`)
  - Runtime animated Pulu Kisi model (verify against T022 static draft record)
- [ ] **Comparison images:** Clarify source and permitted usage for four non-runtime images:
  - `art-source/comparison_downloaded_back.png`, `_front.png`, `_hero.png`, `_sprint.png`
- [ ] **Cultural review — Lakhey:** Confirm respectful guardian framing, stylized non-sacred mask depiction, costume elements, and guardian behavior with cultural advisor.
- [ ] **Cultural review — Festival elements:** Review Pulu Kisi representation and background Kumari, Bhairab, and Ganesh sacred raths.

---

## 5. Decisions for the Director to Record in `10_DECISIONS.md`

- [ ] Accept or reject implementation tickets T035–T054.
- [ ] Approve T051 defaults: single Play button on home, on-screen movement buttons hidden by default on touch devices, hint text/timing, and shortened 0.40s retry intro camera.
- [ ] Approve T052 Lakhey rest visibility (0.4 opacity, -0.90m Y drop during calm running) and hazard sign styling (river-blue drape for Bridge Rope vs amber for Overhead Beam).
- [ ] Approve T048 swipe rule (disallow repeated same-direction swipes within a single continuous press).
- [ ] Formally confirm engine choice D-009 (PlayCanvas + TypeScript + Vite).
- [ ] Decide whether Friend Race feature ships with initial release (requires a running race server, or stays hidden on static hosting).

---

## 6. Release Steps

1. [ ] Merge work branch `claude/staging-work` into local `staging`.
2. [ ] Merge `staging` into `master`.
3. [ ] Deploy `master` to Vercel (owner action).
4. [ ] After deployment, verify (note: these Vercel rules match root paths; if the game is ever served from a subfolder, add matching rules) `vercel.json` HTTP response cache headers on live site:
   - `public, max-age=31536000, immutable` on `/assets/*`
   - `max-age=0, must-revalidate` on `/models/*`, `/icons/*`, `index.html`, `sw.js` and `offline-build.json`; `max-age=3600` on `manifest.webmanifest`
5. [ ] Verify PWA installability and offline play on the live production URL (`https://thelakherun.vercel.app/`).
6. [ ] Verify that the Friend Race button stays hidden when visiting the live static site without a race server.
7. [ ] *(Optional follow-up):* CrazyGames portal integration ticket if web portal distribution is desired.
