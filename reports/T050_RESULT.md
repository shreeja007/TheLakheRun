# T050 — implementation result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-17 (work started 2026-11-16)  
**Ticket:** `tasks/T050_HUD_QUICK_WINS.md`

## Summary

Implemented the six authorized T049 findings (P-01, P-09, P-10, P-12, P-13, P-15). Running distance has a nonshrinking minimum width; the existing shield badge occupies its own row. Solo telemetry uses the existing contact-distance latch, with one-decimal catch/results display matching saved best rounding. The catch animation still moves.

Race entry/lobby copy takes the finish distance from `RACE_TOTAL_DISTANCE` and explains the existing early-catch rule: the caught player stops; an opponent already ahead or subsequently passing that distance wins. If neither reaches the finish, the server compares distance to the nearest tenth. Results preserve finish/tie/time-limit reasons while making the distance fallback explicit; the compact live course label retains its existing formatting. Short landscape settings/race dialogs keep their exit buttons sticky. Results hide Tease and the extra retry action; restarting restores Tease. The existing forward-draw diagnostic is labelled Draws.

Scoring rules, distance/speed constants, hitboxes, race/server rules, art, audio, tutorial/home contents, dependencies, decision log and acceptance records did not change. No branch switch, commit, push, deployment or external network access.

## Changed files / assets

| Path | Why changed |
|---|---|
| `index.html` | Rename the misleading Tris diagnostic to Draws. |
| `src/ui/mobile.css` | Nonshrinking running distance, separate shield row, landscape-only sticky dialog exits; existing fonts/colours/panels retained. |
| `src/main.ts` | Catch distance uses results rounding; hide irrelevant results actions and restore them on state change. |
| `src/game/GameManager.ts` | Reuse contact-distance telemetry for solo as well as race. |
| `src/multiplayer/FriendRace.ts` | Copy only: constant-derived finish objective and accurate early-catch/results explanation. |
| `scripts/test-hud.mjs`, `package.json` | New `test:hud` entry and responsive state/geometry/copy assertions, baseline mode, JPEG capture and JSON results. |
| `reports/evidence/T050/` | Six before/after portrait JPEG pairs, structured HUD measurements, verification logs and sandbox-only reproducibility helpers. |
| `tasks/00_TASK_INDEX.md` | T050 review status. |
| `reports/T050_RESULT.md` | Required completion report. |

## Verification commands and results

- Initial `npm run build` and retry: TypeScript passed, Vite config loading failed with ancestor-directory access denied. Logs: `build.log`, `build-retry.log`. A direct CLI-import workaround also failed (`ERR_PACKAGE_PATH_NOT_EXPORTED`), retained in `build-runner-attempt.log`.
- Successful build command: `$env:NODE_OPTIONS = '--import ./reports/evidence/T050/config-dir.mjs'; npm run build -- --configLoader runner`. The evidence-only shim supplies the existing config's `__dirname`; no project config changed. Final output: 1,292 modules; offline snapshot 33 files / 7,391,126 bytes, version `c314576ba5b06d26`, in `build-final.log`. Existing large-chunk warning remains.
- Port 4190 was occupied. Static preview API fallback: `node --input-type=module -e 'import { preview } from "vite"; await preview({ configFile: false, preview: { host: "127.0.0.1", port: 4191, strictPort: true } });'`.
- Local race-enabled preview: `$env:RACE_TEST_HOOKS = '1'; node --input-type=module -e 'import { preview } from "vite"; import { friendRacePlugin } from "./scripts/race-plugin.mjs"; await preview({ configFile: false, plugins: [friendRacePlugin()], preview: { host: "127.0.0.1", port: 4192, strictPort: true } });'`. Existing test-only hooks are needed by escape verification; no server code changed.
- Baseline: `UI_TEST_URL=http://127.0.0.1:4191`, `HUD_BASELINE=1`, `node scripts/test-hud.mjs`: 9/41 checks passed, documenting expected failures before fixes; no page exceptions. An initial harness attempt was blocked by the debug panel covering Settings, corrected by removing the debug class from the document element before normal-HUD testing. No product workaround was introduced.
- `UI_TEST_URL=http://127.0.0.1:4191`, `npm run test:hud`: initial updated suite passed 41/41; final expanded suite passed **57/57**, including entry/lobby and early-catch/finish/tie result copy at every viewport, with no page exceptions. Logs: `test-hud.log`, `test-hud-final.log`.
- `UI_TEST_URL=http://127.0.0.1:4191`, `UI_TEST_EVIDENCE_DIR=$env:LOCALAPPDATA/Temp/lakhey-t050-regressions/ui`, `npm run test:ui`: final rerun **18/18**, including touch, real catch/retry, storage denial, offline play and waiting-worker updates. Logs: initial path failure in `test-ui-initial-failure.log`; success in `test-ui.log`.
- Final result: **10/10 required suites passed** (HUD, UI, movement, obstacles, settings, sensory, blessings, race, escape, polish). No required suite was omitted. `git diff --check` passed. Initial sequence exits remain in `suite-exits.json`; rerun exits are in `final-check-exits.json`; `final-summary.json` consolidates the final passing results.
- `reports/evidence/T050/run-suites.ps1` records the exact eight regression commands, origins and temporary output paths, followed by `node ../../../scripts/test-polish.mjs` from inside `reports/evidence/T050/`. Regression screenshots are excluded from retained evidence. The initial UI attempt failed because its helper URL-encoded the abbreviated Windows temporary path (`SHREEJ~2`); the rerun uses the full user-directory path.

| Command | Result |
|---|---|
| `npm run test:movement` | PASS: movement regressions, gesture A–G and bounce/camera cadence; no page errors. |
| `npm run test:obstacles` | PASS: 24 crossing cases plus flag reuse, solid hazards, jump/slide rules and gate stops. |
| `npm run test:settings` | PASS: dialog layouts, persistent settings/audio, shake, vibration, blocked storage and best marker; no page errors. |
| `npm run test:sensory` | PASS: 5/5 checks; no page errors. |
| `npm run test:blessings` | PASS: 6/6 checks; no page errors. |
| `npm run test:race` | PASS: 13/13 checks; real local clients, catch animation latching, lifecycle handling and deterministic course comparisons at 12/24/30/60/120 FPS; no page errors. |
| `npm run test:escape` | PASS: 10/10 checks; dare/burst/cooldown, live course label, final stretch, finish corridor, finish result and rematch; no page errors. |
| `Push-Location reports/evidence/T050; node ../../../scripts/test-polish.mjs; Pop-Location` | PASS: 6/6 groups (five viewports plus corrupt storage/reduced motion); no page errors. |

## Browser and device tests

- Tested: Windows, installed Chrome 157.0.8103.78, headless Playwright, SwiftShader software WebGL. HUD viewports: 390×844, 844×390, 667×375 with touch capability, and 1280×800. All six after screenshots visually inspected.
- The new HUD suite freezes automatic simulation for deterministic badge/layout setup, forces distance/coins/shield through real telemetry, and lets an ordinary seeded collision trigger the catch. It steps the catch, resumes updates, and waits 1.5 real seconds after results; character motion is checked independently of frozen distance. Storage starts without a previous best so equality with the saved record is meaningful.
- Race-copy checks use isolated room fixtures; missing-service checks close only the test socket. Existing race/escape suites exercise actual local two-client transport and gameplay. These fixtures do not certify physical-device race feel.
- In-app browser bootstrap failed before connecting (`sandboxPolicy` metadata missing); existing repository Playwright setup used as fallback.
- Not tested: physical Android/iPhone, Safari, Firefox, Edge, real touch comfort, director acceptance.

Manual director checks (pending):

1. Run with shield, coins and multiplier; confirm readable distance and separated badges at portrait/landscape sizes.
2. Let Lakhey catch the runner; compare HUD, results and newly saved best. Confirm only Challenge Again appears and Tease returns after retry.
3. Open Settings at 844×390 and 667×375; verify Done is visible immediately. Open a race invite without a server, fail Create, and verify Back to solo stays visible.
4. Create/join a local race; review finish objective, early-catch explanation and results. Open `/?debug=1` and confirm Draws.

## Evidence

- `reports/evidence/T050/P-01-{before,after}-390.jpg` through the corresponding P-09, P-10, P-12, P-13 and P-15 pairs: one JPEG per fix per state, 390×844, quality 70.
- `hud-before.json`, `hud-after.json`: exact strings, distance equality, element boxes, overlap/viewport checks, copy assertions and page exceptions.
- At 844×390, Done was y=315–359 and race Back to solo y=319–365; at 667×375, Done was y=300–344, fully in view with no test scroll action.
- Suite output and final counts are retained in `test-*.log`, `suite-exits.json`, `final-check-exits.json` and `final-summary.json`. Twelve JPEGs total **446,682 bytes**; the complete retained evidence folder is **under 1 MB**, below the 3 MB limit. No regression-suite screenshots remain in it.
- Regression JSON is retained under `verification/`; polish JSON remains under `reports/evidence/T034/after/` **inside this ticket's evidence folder**. The original T034 evidence was not overwritten. All regression PNGs were excluded or removed after verification.

## Assumptions, defects and blockers

- An existing higher personal best is intentionally preserved; equality with the caught distance applies when the run earns that best. No record rule changed.
- Running distance remains whole metres. At contact it switches to the existing results precision (one decimal) and stays fixed through the animation/results. Raw player animation telemetry may continue moving; displayed/current result distance uses the latch.
- Portrait dialog styles are unchanged. Only short landscape uses sticky exits; dialog bodies remain scrollable.
- Ordinary Vite config loading is restricted in this sandbox; the successful build uses the established evidence-only workaround. Physical hardware/browser coverage and director acceptance remain open.

## Director approvals requested

- Playtest and accept T050. No additional product decision was needed for these six authorized fixes. No approval was recorded on the director's behalf.

## Suggested next ticket

- Director-selected follow-up from T049, such as first-minute Tease explanation (P-02), after T050 review. Recommendation only; not started.

## Supervisor verification (Claude, 2026-11-17)

Independent re-run against `vite preview` (race plugin, `RACE_TEST_HOOKS=1`): build, `test:hud`, `test:ui`, `test:movement`, `test:obstacles`, `test:settings`, `test:sensory`, `test:blessings`, `test:race`, `test:escape`, `test:street` and `test-polish.mjs` all exit 0. Supervisor change: the debug label now reads "Draw Calls … | Forward draws …", so it no longer shows two near-identical "draw" labels; check H updated to match.
