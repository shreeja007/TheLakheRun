# T048 — implementation result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-16  
**Ticket:** `tasks/T048_SWIPE_CHAINING_AND_RUN_BOUNCE.md`

## Summary

Implemented direction-changing swipes within one press and one running body/camera bounce per footstep. Continued same-direction movement re-anchors without repeating actions; any swipe suppresses the release tap. Release, cancellation, capture loss and blur clear the direction history.

The alternating legs use `sin(strideTime)` and its negative: two forward-leg plants in a full 2π cycle. Body and camera now use `abs(cos(strideTime))`, with lows at those plants. Intro body bounce uses the same cadence. Body heights remain 0.045 m during intro (scaled by the existing intro blend) and 0.048 m during running; camera height remains 0.025 m.

Jump/slide/lane timing, hitboxes, difficulty, footstep callbacks, GuardianController, assets, dependencies and other gameplay rules did not change. No external network, deployment, branch switch, commit or push.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/input/InputManager.ts` | Track previous swipe direction, re-anchor movement, retain tap suppression and reset history. |
| `src/runner/PlayerController.ts` | Correct intro/running body bounce and running camera bob cadence and phase. |
| `scripts/test-movement.mjs` | Canvas pointer cases A–F, cancellation and tap suppression; sample real body/camera/leg transforms and footstep callbacks for G. |
| `tasks/00_TASK_INDEX.md` | T048 moved to REVIEW, pending director acceptance. |
| `reports/T048_RESULT.md`, `reports/evidence/T048/` | This report, measured before/after results, suite logs and evidence. |

## Verification commands and results

- `npm run build`: passed after retry; 1,292 modules, offline snapshot 33 files / 7,390,230 bytes, version `39bec886c7bb61f3`. Existing large-chunk warnings remain. An intervening attempt failed on sandbox path access while loading Vite config; its output is preserved in `build.log`.
- Requested `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` failed: esbuild could not read an ancestor directory / resolve `vite.config.ts` (Access is denied). Retrying with `--configLoader runner` failed because the existing config uses `__dirname`.
- Local preview fallback, without changing project configuration: `node --input-type=module -e 'import { preview } from "vite"; await preview({ configFile: false, preview: { host: "127.0.0.1", port: 4190, strictPort: true } });'`.
- Baseline: `T048_BASELINE=1`, `MOVEMENT_EVIDENCE_DIR=reports/evidence/T048/before`, `UI_TEST_URL=http://127.0.0.1:4190`, `npm run test:movement`: passed existing movement checks and recorded baseline G; new swipe assertions and corrected-cadence assertions intentionally skipped only for this baseline measurement.
- Updated build: `UI_TEST_URL=http://127.0.0.1:4190`, `MOVEMENT_EVIDENCE_DIR=reports/evidence/T048/after`, `npm run test:movement`: passed all existing checks and all A–G cases, plus cancellation reset and no tap after returning to the press origin; zero page errors.
- `UI_TEST_EVIDENCE_DIR=reports/evidence/T048/ui`, `npm run test:ui`: passed 18 recorded checks, including browser touch emulation, storage failure, service-worker offline play and responsive layouts.
- `OBSTACLE_EVIDENCE_DIR=reports/evidence/T048/obstacles`, `npm run test:obstacles`: passed, including 24 crossing cases, flags, solid hazards, jump/slide rules and gate stops.
- `SETTINGS_EVIDENCE_DIR=reports/evidence/T048/settings`, `npm run test:settings`: passed all existing dialog, settings, separate audio buses, shake, vibration, storage and best-marker checks; zero page errors.
- `SENSORY_EVIDENCE_DIR=reports/evidence/T048/sensory`, `npm run test:sensory`: passed 5/5 checks; zero page errors.
- `BLESSINGS_EVIDENCE_DIR=reports/evidence/T048/blessings`, `npm run test:blessings`: passed 6/6 checks; zero page errors.
- `Push-Location reports/evidence/T048; node ../../../scripts/test-polish.mjs; Pop-Location`: passed 6/6 result groups (five viewports plus corrupt storage/reduced motion); zero page errors. The existing script hardcodes a relative evidence directory, so running it from this ticket's evidence folder preserves its code and confines output to `reports/evidence/T048/reports/evidence/T034/after/`.
- The same `UI_TEST_URL=http://127.0.0.1:4190` was set for every suite. Evidence environment variables above redirect generated files into this ticket's folder.
- Final result: build and all 7/7 required suites passed. `git diff --check`: passed. No requested suite was omitted; standard preview CLI startup failed, and all browser suites used the working Vite preview API fallback.

## Browser and device tests

- Tested: installed desktop Chrome 157.0.8103.78 in headless Playwright, software WebGL, on Windows. Pointer regression cases use synthetic primary-touch PointerEvents dispatched to the real canvas, with capture stubbed because synthetic events do not create a native active pointer. Existing UI suite provides browser touch emulation coverage.
- Not tested: physical Android/iPhone, Safari, Firefox, Edge, native touch feel, director gameplay acceptance.

Manual director playtest steps (pending):

1. Start a run. Keep one finger down and move left then up, then try left/right/down in a fresh run; confirm the lane/jump/slide sequence follows each turn without lifting.
2. From the centre lane, drag left continuously, including a second left segment. Confirm just one lane change and no edge warning. Lift and swipe left again; the existing edge warning should work.
3. Check a quick short tap behaves as before; releasing after a swipe must never produce a tap action. Cancel a press or background the page, return, and confirm a new press works normally.
4. Watch an unobstructed run and the intro: the body/camera should rise once between alternating foot plants and settle near each contact. Check jump/slide/lane feel is unchanged, including pause/resume and retry.

## Evidence

| G metric, one full leg stride (360 samples) | Before | After |
|---|---:|---:|
| Alternating leg plants | 2 | 2 |
| Footstep callbacks | 2 | 2 |
| Body bounce peaks | 4 | 2 |
| Camera bob peaks | 4 | 2 |
| Body height range | 0.048 m | 0.048 m |
| Camera height range | 0.025 m | 0.025 m |

- `reports/evidence/T048/before/movement-verification.json` and `after/movement-verification.json`: measured transforms, samples, gesture actions, existing movement metrics, zero page errors.
- `reports/evidence/T048/test-*.log`: exact suite output; per-suite evidence subfolders contain generated screenshots and structured results.
- `reports/evidence/T048/build-success.txt`: successful build summary; `build.log`: sandbox failure output; `remaining-suite-exits.json`: zero exit codes for the sequential sensory, blessings and polish runs.

## Assumptions, defects and blockers

- Cadence is verified through actual transforms and callbacks with deterministic stepping; bounce heights are compared to within 0.00001 m (camera transforms use float precision).
- Same-direction continued movement updates the anchor while retaining the previous emitted direction, allowing a subsequent turn from the latest threshold crossing. It never emits repeated same-direction actions within a press.
- Standard preview startup is restricted in this sandbox; the fallback serves the same production `dist` through Vite's preview API with default root hosting.
- After the failed rebuild, one movement attempt read the unchanged baseline bundle and correctly failed G (4 versus 2). The successful rebuild and full movement rerun passed. Concurrent browser verification caused a settings page-load timeout; sensory/blessings attempts were interrupted, then rerun sequentially. Initial timeout/interruption logs are retained.
- Physical-device feel and director acceptance remain open.

## Director approvals requested

- Playtest and accept T048 on desktop and a physical touch device.
- Open question retained, without changing this ticket's rule: should repeated same-direction swipes in one press be allowed in a future ticket? This implementation disallows them.

## Suggested next ticket

- Director-authorized physical-device swipe/bounce acceptance checks and any resulting bounded corrections. Not started.

## Supervisor verification (Claude, 2026-11-16)

Re-ran independently against `vite preview` on 127.0.0.1:4190 after `npm run build`: `test:movement` (A–G pass; body and camera peaks 2 per stride), `test:ui` (18/18), `test:obstacles`, `test:settings`, `test:sensory`, `test:blessings`, `test:street` and `test-polish.mjs`, all exit 0. Regression-suite screenshots (~20 MB) were removed from this evidence folder to keep the repository small; their JSON results and logs remain. Swipe feel on a real phone is not verified.
