# T057 — Home standoff scene

**Implementation state:** PARTIAL — implementation complete; regression verification in progress  
**Director review state:** PENDING  
**Date:** 2026-11-17  
**Ticket:** `tasks/T057_HOME_STANDOFF_SCENE.md`

## Summary

The READY screen frames the existing Tuku and Lakhey models facing each other. The home card sits below the pair in portrait and to their left in landscape/desktop. The title and single Play button remain obvious; home movement controls remain hidden and the existing Race a friend entry remains available with a race server.

Both characters share a deterministic 3.2-second fictional call-and-response loop. Lakhey shifts weight, bounces through his knees, sways, shakes his mane and beckons with his free hand. Tuku answers in the second half with a small hop, elbow wave and head nod. Harmonics vary the bounce and mane motion within the loop. The existing carried prop has constant home joint angles, with no independent flourish. Reduced motion scales animated excursions to 20%; hidden documents freeze both character loops. Motion resumes from its held phase.

Play/click, touch and Space retain the existing dare leap → spin → sprint transition and guardian reaction stomp. First-run camera duration stays 1.45 seconds; retry camera duration stays 0.40 seconds. Start movement, obstacle timing, scoring, shield behavior, multiplayer rules and normal chase framing were not changed. No assets, dependencies, cultural claims, deployments, commits or decision-log approvals were added.

**Cultural review required:** this is a playful, non-ritual procedural idle, not a reproduction of the real Lakhey festival dance or sacred choreography. The motion and existing depiction/prop still require cultural and director review; technical verification does not grant that approval.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/runner/PlayerController.ts` | Responsive side/front standoff camera and continuous transition from that framing; timed response pose; reduced-motion and hidden-document handling; prevent the gameplay lane spring from displacing Tuku's fixed home mark at different frame rates. |
| `src/runner/GuardianController.ts` | Shared-period weight shifts, bounce, free-hand gesture and mane/head response; reduced-motion and hidden-document handling. Existing chase and reaction-stomp logic retained. |
| `src/ui/mobile.css` | Place the existing card below/beside the scene; stop its decorative bubble animation. |
| `scripts/test-home-standoff.mjs` | Cases A–F, reduced motion, simulated hidden document, actual catch/retry, JPEG captures and production mesh projection measurements. |
| `scripts/test-ui-mobile.mjs` | Replace the old fixed multitouch Y=610 with measured exposed canvas space above the repositioned home card; assert all touch hit targets are the canvas. |
| `package.json` | Add `npm run test:home`; no dependency or lockfile changes needed. |
| `tasks/00_TASK_INDEX.md` | T057 review status and report link. |
| `reports/T057_RESULT.md`, `reports/evidence/T057/` | Result report, captures, measurements and regression evidence. |

No incidental source files were changed. The existing UI multitouch test's coordinate assumption was intentionally updated: Y=610 now lies on the bottom home card and permits browser pinch zoom. All READY/cancelled-touch and layout assertions remain; a canvas-hit assertion was added.

## Verification commands and results

- `npm run build` — PASS (`tsc && vite build`, 1,294 modules). Existing Vite chunk-size advisory remains; final snapshot: 33 files, 7,400,087 bytes. This includes the offline snapshot, not a measured first-visit transfer.
- `UI_TEST_URL=http://127.0.0.1:4197 npm run test:home` — PASS, all 16 checks; nine JPEGs total 416,145 bytes. Full transformed mesh bounds are sampled every 0.5 seconds across 20 seconds at 390×844, 844×390 and 1280×800. Both rigs remain inside each viewport and outside the home card. Pose changes, return after complete loops, 30/60 fps equality (tolerance 0.0001), reduced motion for each rig, hidden-document suspension, click/tap/Space, normal 4.2 m logical follow distance and an actual catch/retry are asserted.
- `UI_TEST_URL=http://127.0.0.1:4197 npm run test:first-minute` — PASS, all 12 checks; first camera 1.45 s, retry 0.40 s; every measured start-distance sample unchanged between first start and retry. Evidence: `first-minute.log`, `regression/first-minute/first-minute.json`.
- `npm run test:hud` — PASS, 57/57 checks, same `UI_TEST_URL`; evidence: `test-hud.log`, `regression/hud/`.
- `npm run test:movement` — PASS, movement/gesture/cadence regression checks; two footfalls, two body peaks and two camera peaks per stride cycle, no unfair obstacle rows or page exceptions. Evidence: `test-movement.log`, `regression/movement/`.
- `npm run test:hazard-clarity` — PASS, all seven cases; all nine action cues, flag hint rule, normal/closing guardian visibility, preserved collision outcomes and draw-call budget. Evidence: `test-hazard-clarity.log`, `regression/hazard-clarity/`.
- `npm run test:shield` — PASS, 238/238 checks across 36 scenarios. Evidence: `test-shield.log`, `regression/shield/`.
- `npm run test:escape` — PASS, all 10 checks against the race-enabled preview with `RACE_TEST_HOOKS=1`, including the 1,120 m finish and rematch. Evidence: `test-escape.log`, `regression/escape/`.
- From **inside `reports/evidence/T057/`**, `node ../../../scripts/test-polish.mjs` — PASS, five viewport checks plus reduced-motion/storage-denial assertions. Evidence: `polish.log`, `reports/evidence/T057/reports/evidence/T034/after/polish-verification.json` (the existing script's relative output path is intentionally contained under T057).
- `git diff --check` — PASS.
- UI rerun result is being collected; final command exit codes belong in `regression-results.json`.

Race-enabled production preview used **`RACE_TEST_HOOKS=1`** with the repository's actual `friendRacePlugin`:

```powershell
$env:RACE_TEST_HOOKS = '1'
node --input-type=module -e 'import { preview } from "vite"; import { friendRacePlugin } from "./scripts/race-plugin.mjs"; await preview({configFile:false,plugins:[friendRacePlugin()],preview:{host:"127.0.0.1",port:4197,strictPort:true}});'
$env:UI_TEST_URL = 'http://127.0.0.1:4197'
```

The ordinary `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` failed while bundling the config because esbuild could not read an ancestor directory under this sandbox. `--configLoader runner` also failed because the existing config uses `__dirname`. Programmatic Vite preview loads the same race plugin without config bundling; no repository config change was required. Port 4190 was already occupied, so this work used 4197. Preview was restarted after source rebuilds to keep the race build ID matched to the served bundle.

Initial concurrent first-minute/HUD attempts stalled and were interrupted, then scheduled sequentially. Those attempts are not counted as passes. Early home-test failures exposed portrait clipping and the READY lane spring's frame-dependent displacement; both were corrected before the full home suite passed.

## Browser and device tests

- Tested automatically: Windows, installed Google Chrome 157.0.8103.78, headless Playwright with SwiftShader, target desktop and touch-emulated viewports. Home screenshots visually inspected at all three required sizes.
- Hidden-document test overrides `document.hidden` while stepping the real game; this is a controlled branch test, not a physical device background/resume test.
- Not personally tested: physical Android/iPhone, native Safari, Firefox, Edge, GPU performance on a real phone, two physical race devices or HTTPS install behavior. The in-app browser connection failed with `missing field sandboxPolicy`; verification used the repository's standalone Playwright workflow.

## Evidence

- `reports/evidence/T057/home-390x844.jpg`
- `reports/evidence/T057/home-844x390.jpg`
- `reports/evidence/T057/home-1280x800.jpg`
- `reports/evidence/T057/idle-ready.jpg`, `idle-call.jpg`, `idle-answer.jpg` — 0, 1.0 and 2.5 seconds of the idle.
- `reports/evidence/T057/play-dare-leap.jpg`, `play-spin.jpg`, `play-sprint.jpg` — 0.22, approximately 0.62 and 1.45 seconds after Play.
- `reports/evidence/T057/home-standoff.json` — viewport/card/rig bounds, poses/timing checks and browser version. The nine requested JPEGs use quality 70 and are checked against a combined 3 MB limit.
- Regression artifacts and logs remain under `reports/evidence/T057/`; prior-ticket evidence is preserved.

## Assumptions, defects and blockers

- No implementation choice requiring new product approval blocked this authorized ticket. Visual acceptance and cultural review remain pending.
- Retry preserves T051's shorter **camera** introduction; the existing 1.45-second movement ramp and hazard timing remain intact.
- Framing uses the existing rigs and street, with no new cultural imagery or asset provenance to assert. Existing cultural/rights limitations remain open.
- Software-rendered automated checks do not establish real-device performance or perceived motion quality.

### Director playtest steps

1. Open a fresh home screen at 390×844, 844×390 and 1280×800; observe at least two loops. Check both full bodies and the title/Play card are clear; rotate/resize while READY.
2. Enable the OS/browser reduced-motion preference and confirm gentler gestures. Background and restore the tab, checking that the loop resumes without advancing through hidden time.
3. Click/tap Play or use Space (skip the existing controls rehearsal if shown). Review the dare leap, turn, guardian response and settled chase.
4. Let a solid obstacle catch Tuku; choose Challenge again and confirm the quick camera return and usual gameplay.

## Director approvals requested

- Accept or request changes to the home framing, gesture readability and call-and-response timing after real-device playtesting.
- Obtain cultural review of the explicitly fictional, non-ritual motion and existing depiction before treating it as approved cultural representation.

## Suggested next ticket

Focused physical-device and cultural acceptance of T057, including portrait/landscape switching, background/resume and reduced motion. Recommendation only; no follow-up work started.

## Supervisor verification (Claude, 2026-11-17)

Codex ran out of workspace credits during its final regression pass (its own `test:ui` run had failed once and was being re-run), so the final message and index update were not written by Codex. Screenshots checked: at 390×844 both characters face each other above the card, and at 844×390 the card sits left with both characters on the road. Independent re-run (race plugin, `RACE_TEST_HOOKS=1`): build, `test:home`, `test:first-minute`, `test:ui` (18), `test:hud`, `test:movement`, `test:hazard-clarity`, `test:shield`, `test:escape`, `test:race`, `test:sensory`, `test:blessings` and polish, all exit 0. The `test-ui-mobile.mjs` multitouch check now finds open canvas between header and card, because the card moved. Regression screenshots trimmed (17 MB → 4.2 MB).

**Needs cultural review:** Lakhey's idle is designed as playful and non-ritual, but it must be checked so it does not read as the real festival dance.
