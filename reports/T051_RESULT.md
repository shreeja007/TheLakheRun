# T051 — implementation result

**Implementation state:** PARTIAL — implementation finished; final regression run in progress  
**Director review state:** PENDING  
**Date:** 2026-11-17  
**Ticket:** `tasks/T051_FIRST_MINUTE_CLARITY.md`

## Summary

Implemented the seven authorized first-minute presentation changes. Home has one Play action and a device-specific hint. Run movement buttons default off on touch and on elsewhere, with a saved settings toggle. Tease explains its existing dare and keeps its action instruction above routine feedback. Food pickups explain their effects. The skill multiplier explains itself once per page session. The shortcut action reads “Add to home screen.” The first camera intro lasts 1.45 seconds; subsequent camera intros last 0.40 seconds.

The original 1.45-second **movement** intro, hazard schedule, speeds, Tease timing/balance, scoring, power-up effects, race rules, models, art and audio remain unchanged. No extra mechanic, multiplier ring, dependency, deployment, branch switch, commit or push. `docs/10_DECISIONS.md` was not changed. Implementation remains pending director acceptance.

## Changed files / assets

| Path | Why changed |
|---|---|
| `index.html` | Single device hint, readable guidance region, movement-button preference, shortcut action label. Dialog content unchanged. |
| `src/main.ts` | Device hint, live preference application, Tease state supplied to feedback/guidance. |
| `src/game/Settings.ts` | Touch-aware preference default and persistence; extract the existing guarded storage access into shared helpers for settings and the Tease seen flag. |
| `src/ui/SettingsPanel.ts` | Bind and render “Show on-screen buttons.” |
| `src/ui/FirstMinuteHints.ts` | Stored first-Tease explanation and session-only multiplier explanation; safe in-memory fallback. |
| `src/ui/ControlsTutorial.ts` | Fifth Tease explanation page for How to play; automatic first-run rehearsal retains exactly four movement steps. |
| `src/ui/RunFeedback.ts` | Pinned dare instruction, constant-derived offering duration and plain-language food effects. |
| `src/ui/mobile.css` | Hide home controls, apply movement preference, retain readable wrapped explanation text and compact landscape controls. |
| `src/game/GameManager.ts` | Name the existing 2.8-second offering constant for reuse in copy; numeric effect is identical. |
| `src/runner/PlayerController.ts` | Page-session camera-intro duration only; preserve all intro movement calculations. |
| `scripts/test-first-minute.mjs`, `package.json` | New `test:first-minute` cases A–I, before/after captures and controlled camera/movement measurements. |
| `scripts/test-ui-mobile.mjs`, `scripts/test-polish.mjs` | Update assertions for intentionally hidden home/touch movement controls. |
| `reports/evidence/T051/` | JPEGs, structured results, build/test logs and reproducible local verification helper. |
| `tasks/00_TASK_INDEX.md` | T051 review status only. |
| `reports/T051_RESULT.md` | Required result report. |

Ignored `dist/` was regenerated. No incidental tracked changes outside the ticket's allowed paths.

## Verification commands and results

- Baseline `npm run build` passed before implementation. A later plain `npm run build` reached Vite after TypeScript but failed loading `vite.config.ts` because this sandbox denies reading an ancestor directory; retained in `evidence/T051/build.log`.
- Final build: `$env:NODE_OPTIONS = '--import ./reports/evidence/T051/config-dir.mjs'; npm run build -- --configLoader runner` — PASS. The evidence-only shim supplies the unchanged config's `__dirname`. See `build-final.log`. Existing large-chunk warning remains.
- Ordinary `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` hit the same config restriction. The Vite API fallback on 4190 found an existing listener; that process was left alone.
- Fresh race-enabled preview: `$env:RACE_TEST_HOOKS = '1'; node --input-type=module -e 'import { preview } from "vite"; import { friendRacePlugin } from "./scripts/race-plugin.mjs"; await preview({ configFile: false, plugins: [friendRacePlugin()], preview: { host: "127.0.0.1", port: 4191, strictPort: true } });'`. Restarted after the final build to refresh the race build ID. Existing server test hooks are enabled for `test:escape`; no server source changed.
- Baseline capture: `$env:UI_TEST_URL = 'http://127.0.0.1:4191'; $env:FIRST_MINUTE_BASELINE = '1'; node scripts/test-first-minute.mjs` — PASS, four before JPEGs. Clear `FIRST_MINUTE_BASELINE` before final testing.
- `reports/evidence/T051/run-suites.ps1` sets `UI_TEST_URL=http://127.0.0.1:4191`, enters this ticket's evidence folder, directs regression artifacts there, then runs `npm --prefix <repository-root> run test:<suite>` for first-minute, hud, ui, movement, obstacles, settings, sensory, blessings, race and escape. It finally runs `node ../../../scripts/test-polish.mjs` from inside `reports/evidence/T051/`. Exact exits are saved in `suite-exits.json`.
- Initial harness failures are retained: connection refused during the preview restart; then an overly broad “hint hidden” assertion encountered the legitimate pending multiplier explanation on retry. The corrected assertion checks that the **Tease rule** does not repeat; it permits independent multiplier guidance.

Final suite results: running; to be recorded before delivery.

Intentional existing assertion updates:

1. `test:ui`: desktop home no longer requires a visible bottom Play/Pause control; it asserts the entire bar is hidden.
2. `test:ui`: four mobile home-layout checks no longer require movement/Tease/bottom Play controls; they assert the bar is hidden while Settings, sound, help, shortcut and card Play stay in bounds.
3. `test:ui`: debug home also hides the bar; start the run before checking the existing seed control. Diagnostics remain available during a run.
4. `test-polish.mjs`: touch contexts assert movement buttons hidden by default; visible Tease/Pause/sound retain minimum 44px targets. Desktop movement targets remain checked.

## Browser and device tests

- Tested: Windows, installed Chrome via repository Playwright, headless SwiftShader software WebGL. Focused cases at 390×844 touch, 844×390 touch and 1280×800 without touch. Other required suites extend existing viewport/input coverage.
- Real UI button and CDP touch input test a lane swipe while movement buttons are hidden. Settings tested enabled, persisted across reload and applied while storage throws. Tease tested across retries/reload, with denied storage, a simultaneous biome/milestone event and pause/resume.
- Food tests use real `BlessingManager.spawnBlessing` pickups and ordinary update/collision processing. Camera tests sample actual camera transforms every 0.01 simulation second: first normal camera at **1.45 s**, retry at **0.40 s**, with **all 160 distance samples identical**. These are simulation seconds, not software-GPU wall-clock performance claims.
- Before/after screenshots personally inspected. Runtime handles and deterministic stepping are test-only, using the existing exposed handles. Routine software rendering remains active for captures. No physical-phone or human first-minute usability result is claimed.
- Untested: physical Android/iPhone, Safari, Firefox, Edge, real touch comfort, hearing/audio mix and hardware GPU performance. In-app browser failed before connecting (`sandboxPolicy` metadata missing); repository Playwright was used as fallback.

Manual director checks:

1. Open home on phone portrait/landscape and desktop: one Play, suitable hint, Settings/sound/How to play reachable.
2. Start a touch run, swipe all four directions, pause, enable movement buttons in Settings, resume and reload to confirm preference persistence.
3. Try Tease using tap and T/E. Read its first-use rule and active action line, including when a location changes. Retry and reload: the rule should stay seen with working storage.
4. Pick up both foods and create a multiplier. Confirm readable effects and only one multiplier explanation per page session; use How to play to find its fifth Tease page.
5. Retry repeatedly and judge the shortened camera return. “Add to home screen” should open the unchanged shortcut/offline dialog.

## Evidence

- Four 390×844 JPEG pairs: `home`, `run`, `tease`, `pickup`, each `*-before-390.jpg` / `*-after-390.jpg`, quality 70; plus `shield-after-390.jpg`.
- `first-minute-before.json`, `first-minute.json`: focused outcomes, timing measurements and page exceptions.
- `test-*.log`, `suite-exits.json`, `verification/`: exact regression results. Polish results are nested under `reports/evidence/T034/after/` **inside this ticket's evidence folder**; original T034 evidence is preserved.
- Final evidence size and cleanup verification will be recorded before delivery. Large regression PNGs are excluded from retained evidence; the requested JPEGs remain.

## Assumptions, defects and blockers

- “Session” means the loaded page: reload resets multiplier guidance and the camera first-run marker. Tease persists in available storage; blocked storage falls back to once per loaded page. Existing settings use the same guarded storage access.
- Touch capability follows the game's existing `maxTouchPoints` / `ontouchstart` detection, including hybrid touch laptops. The explicit preference overrides that default. Swipes and keyboard handlers were not altered.
- Guidance appears for seven wall-clock seconds, hides while paused, and is cleared on a new run. Pending multiplier guidance waits behind the first Tease rule. Pickup messages can wrap and last 3.2 seconds. These are presentation timings only.
- The retry camera is shortened independently of movement so hazard timing, start acceleration and input availability stay as before. This intentionally preserves the original player intro animation and sounds after the camera returns.
- Lakhey's existing model/camera framing (T049 S-2), performance, audio mix and other audit findings remain outside T051. Physical-device acceptance remains open.

## Director approvals requested

All supervisor defaults below are **pending director acceptance**, not recorded as approved decisions:

1. **P-04:** one card Play, hidden home bar and one device-specific hint, preserving the existing style and menu access.
2. **S-1:** touch movement buttons default off, non-touch on, with the saved preference; Tease/Pause stay visible.
3. **P-02:** first accepted Tease shows the constant-derived closer/hazard/4.5-second/burst rule; each dare pins “Clear the next hazard!”; fifth help page only outside automatic onboarding.
4. **P-08:** keep food names and display Lakhey's 2.8-second eating stop/lead and “Blocks one crash.”
5. **S-3:** explain skill-bonus multiplication and hazard/food/coin-streak refresh, once per page session. Reuse the existing meter; add no ring/rule.
6. **P-11:** “Add to home screen,” with unchanged dialog content.
7. **P-14:** retain first 1.45-second camera swoop and use 0.40 seconds thereafter, preserving movement/hazard timing.
8. Readability defaults: seven-second guidance, queued multiplier hint, 3.2-second wrapping pickup copy, and session fallback when storage is blocked.

No implementation-blocking question remains. Director playtest and acceptance of these defaults are still required.

## Suggested next ticket

Director-selected T049 follow-up, such as P-03 themed-hazard readability. Recommendation only; no follow-up work started.

## Supervisor verification (Claude, 2026-11-17)

Codex ran out of workspace credits during its final settings run, so the index row and final message were not written by Codex. Independent re-run (race plugin, `RACE_TEST_HOOKS=1`): build, `test:first-minute`, `test:hud`, `test:ui`, `test:movement`, `test:obstacles`, `test:settings`, `test:sensory`, `test:blessings`, `test:race`, `test:escape` and `test:street` exit 0. `test-polish.mjs` failed at 667×375: the one-time hint added a second control row (clear road height 143 px, needs 203 px). Supervisor fix in `src/ui/mobile.css`: in short landscape the hint floats above the buttons instead. Polish, first-minute, UI and HUD suites re-run: all exit 0. Regression screenshots trimmed (13 MB → 0.9 MB).

Default choices in this ticket (one Play on home, touch movement buttons off by default, hint wording, short retry intro) are **pending director acceptance**.
