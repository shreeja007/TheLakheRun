# T063 — implementation result

**Implementation state:** PARTIAL (audit complete; build round 1 = 6 of 12 findings fixed; the rest proposed below)
**Director review state:** PENDING
**Date:** 2026-11-18
**Ticket:** `tasks/T063_CHARACTER_ANIMATION_AUDIT_AND_POLISH.md`
**Workers:** audit by Antigravity (Gemini 3.8 Flash High, effort high); build by Antigravity (Gemini 3.8 Flash High, effort high) after Antigravity's Claude Opus 4.6 quota ran out mid-brief; supervisor (Claude) review, tuning and test fixes. Codex was not used.

## Summary

Full audit in `reports/T063_CHARACTER_AUDIT.md` (12 findings: 2 P0, 6 P1, 4 P2; all seven supervisor observations confirmed in source). Round 1 fixed the six highest-impact, low-risk findings. All fixes are visual or camera-only: follow distance, catch rules, collisions, speeds and scoring are unchanged.

| ID | What the player sees now |
|---|---|
| C-01 (P0) | When Lakhey closes in, the camera rises (up to +2.2 m at 1.2 m distance), looks down a little and tracks Tuku's lane more. Lakhey sinks into a lower reaching crouch (up to 0.3 m) and his beat surge is damped. At 2.1 m, Tuku's head and upper body stay fully visible above Lakhey; at 1.3 m, his head stays visible in every lane on phone and desktop. At normal distance (≥ 3.4 m) the camera is exactly as before. |
| C-02 (P0) | The catch camera no longer passes through Lakhey's arm cloth; it arcs around him (≥ 0.6 m clear of every part) and ends on a side three-quarter view of Lakhey holding Tuku up. |
| C-03 (P1) | Lakhey's three hops at toranas are now visible: during a hop he rises to full height and opacity, then settles back to the faded at-rest look (T052). |
| C-04 (P1) | Particle spawns now scale with frame time (`p·dt·60`), so 30/60/120 Hz screens show the same density (measured within 4 % over 40 s). Catch alignment uses exponential smoothing. |
| C-06 (P1) | Lakhey's arms flare out a little on the backswing so the striped cloth doesn't pass through the robe. |
| C-10 (P2) | Spectators no longer pop as Tuku passes (phase now accumulates with dt instead of `time × changing rate`). |

**Integration fix (same branch, before T063):** merging the WIP brought back `flashCollision()` and hitstop on Sel Roti shield absorption, which T056 had removed because they froze Tuku in the stumble pose. Removed again in the shared `useShield()` (covers obstacle hits and the T058 edge-bump block).

## Changed files

| Path | Why |
|---|---|
| `src/runner/PlayerController.ts` | Chase-proximity camera (C-01); catch camera arc (C-02); exponential catch alignment (C-04) |
| `src/runner/GuardianController.ts` | Close-range crouch, surge damping, small centre pull and reduced sway yaw (C-01); hop visibility (C-03); exponential catch smoothing (C-04); backswing flare (C-06) |
| `src/game/GameManager.ts` | Frame-time-scaled spawn chances (C-04) |
| `src/world/StreetArt.ts`, `src/world/RoadView.ts` | Spectator phase accumulates with dt, which RoadView now passes in (C-10) |
| `scripts/test-character-polish.mjs`, `package.json` | New `npm run test:character-polish` (cases A–F below) |
| `reports/T063_CHARACTER_AUDIT.md`, `reports/evidence/T063/` | Audit and evidence |

## Verification

`npm run build` passes. Race-enabled preview (`RACE_TEST_HOOKS=1`, port 4197); every suite was run in sequence (`reports/evidence/T063/regression-summary.txt`): race:server, race:hosting, ui, hud, first-minute, home, movement, obstacles, hazard-clarity, settings, street, race, escape, sensory, blessings, shield, characters, character-polish, ghost, audio, delivery and `test-polish.mjs` — all exit 0. The only failure was a statistical flake in character-polish case E (fixed by sampling 40 s; re-run twice, both exit 0).

`test:character-polish`:
- A: Tuku's head/upper body checked by ray occlusion against each Lakhey part (90+ sample points), at 2.1 m and 1.3 m, centre and right lane, 390×844 and 1280×800. Result: head 100 % visible in all 8 cases; upper body 100 % at 2.1 m, 42–69 % at 1.3 m.
- B: camera at normal distance identical to the old formula (incl. stride sway) within 2 cm; proximity exactly 0.
- C: catch camera ≥ 0.6 m outside every Lakhey part for all 180 frames.
- D: hop at rest reaches opacity ≥ 0.95 with Lakhey on screen.
- E: particle counts at 30/60/120 fps within ±12 % (seen ±4 %).
- F: spectator per-frame lift change ≤ 4.5 cm (smooth peak 3.6 cm; the old phase jump was far larger).

Supervisor fixes to the worker's test: it projected with a stale camera matrix (PlayCanvas refreshes the view matrix only on render), its whole-model box-overlap rule counted Lakhey's raised chāmara sticks as covering Tuku, and its baseline omitted the existing stride sway.

## Browser and device tests

- Tested: headless Chrome (SwiftShader WebGL) on Windows 11 only, emulated Pixel 5 (390×844) and 1280×800.
- Not tested: physical Android/iPhone, Safari, Firefox, real 120 Hz display, real frame times.

## Evidence

`reports/evidence/T063/before/` (character contact sheet, v02 vs v03 Tuku comparison, close-chase before/first attempt) and `after/` (close chase in both lanes at both sizes, catch mid/end, hop).

## Round 2 (2026-11-18, owner: "Continue to C-05/C-07")

**C-07 — refined Tuku now in game.** Diagnosis: `tuku_refined_v03.glb` had its UV V axis flipped (Blender bottom-left origin written into glTF, which is top-left), so every part sampled the palette's dark filler rows. Sampled the right way up, the parts land exactly on the locked D-018 swatches (jacket `#2F7875`, shirt `#E8DDCA`, scarf `#8C414B`, gold `#DEA94B`). New `scripts/fix-glb-flip-v.mjs` flips V on all 36 UV accessors (geometry, nodes, material and palette untouched). The game now loads v03 (same 54-node rig, driven unchanged by the procedural animation). The offline precache and the ghost test's missing-model route point to v03. Provenance and hashes: `art-source/tuku_refinement_v03/RUNTIME_GLB_PROVENANCE.md`.

**C-05 — joint gaps resolved by v03.** Studio close-ups of the sprint and all three slide styles (`round2/joint-bends-v02-vs-v03.jpg`): v02 shows notches and box seams at knees and elbows; v03's rounded knee and sleeve volumes keep the joints continuous. No extra joint geometry was added.

What v03 changes that you should review (not in the D-018 spec): a small hood at the back of the collar, a face, shaped hands, sneakers, and no ink outline. 10.9k triangles (v02: 9.5k); one material instead of three, so it batches into fewer draw calls. `tuku_blockout_v02.glb` stays in `public/models` (unused) so you can switch back by changing one URL in `PlayerController.ts`.

**Test changes:**
- `capture-characters.mjs` hides the new sky dome in its studio views.
- `test-environment.mjs` now waits for assets to finish loading before measuring.

**Start-up draw-call spike (pre-existing; investigated and fixed, owner: "Yes, investigate it").** Batching was not the cause: by 0.15 s the street is fully batched (115 batches, nothing pending). The spike comes from T038's shader warm-up (`src/main.ts`). For two frames, the warm-up draws with frustum culling off and every pooled obstacle and particle enabled (≈680 draw calls), so the first run doesn't stutter while shaders compile. But it re-armed on every asset `load` event. The home screen therefore got a pair of heavy frames, each a hitch on a phone, for every arriving asset: 10 heavy frames on a normal connection, 20 on emulated slow 4G (measured per frame).

Fix: a load now only flags that a warm-up is wanted. The two frames run once nothing is still loading (`asset.loading`), or at the latest 2.5 s after the previous warm-up if loading drags on (slow network, early Play). Shaders are still pre-compiled on the home screen.

Result: 4 heavy frames on a normal connection, 8 on slow 4G, then a steady 38 draw calls. New `test:environment` case F fails if warm-up stops running (< 2 heavy frames) or goes back to once per asset (> 6). Not measured on a real phone.

The investigation exposed a broken check in `test:hazard-clarity` case G (pre-existing):
- **What was wrong:** it read draw-call stats without rendering, and "moved" between biomes with `setDebugDistance`, which only changes the score distance. So all three biome numbers were one stale frame (97/97/97, 69/69/69, then 112/112/112). Whether it passed depended on whatever was drawn last.
- **Fix:** it now renders and runs into each biome. That page still carries objects left by earlier cases, so it guards against T049's highest budget (136.5). The real per-biome budget is `test:environment` case B.

Verification:
- Full sequential regression on the race-enabled preview (port 4380): every suite and the polish check exit 0, except hazard-clarity case G as described above.
- After the case G fix, hazard-clarity was re-run 3 times: exit 0 each time.

Windows now reserves ports 4092–4291 on this machine, so the old test port 4190 (and 4197) can no longer be used. Use `UI_TEST_URL` with a port outside that range.

**Verification:**
- Build passes.
- Full sequential regression (`round2/regression-summary.txt`): all suites and polish exit 0 except:
  - `test:delivery`: failed once at 2,574 ms ready, under machine load; it passed twice when re-run alone (median 1,764 ms).
  - `test:environment`: failed on the loading-time reading above; it passes after the wait-for-load change.
- Not tested on a physical phone.

## Not done / proposed (needs a decision or art work)

- ~~C-05~~ and ~~C-07~~: done in round 2 (above), pending your art review of v03.
- **C-08 stride cadence / foot sliding**: changing cadence would undo T048's tuned one-bounce-per-step; needs a feel decision.
- **C-09 Lakhey 35.9k triangles, 9 materials**: can be cut by regenerating with `scratch/build_lakhey_cartoon_v05.cjs` (fewer mane segments, atlas); left for a performance pass.
- C-11 (shared rig schema), C-12 (edge-stumble framing): minor.

## Director approvals requested

1. The close-chase camera lift (feel check on a phone: is the higher view when Lakhey is right behind you good?).
2. Lakhey's lower reaching crouch when close, and the catch camera's new end framing.
3. Whether to commission the v03 Tuku art fix (C-07) and the Lakhey triangle reduction (C-09).

## Suggested next ticket

T064 environment build (already authorized) — then a short art ticket for C-05/C-07 if you want the refined Tuku.
