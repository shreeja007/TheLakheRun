# T056 — shield collision result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-17  
**Ticket:** `tasks/T056_SHIELD_COLLISION_BUG.md`

## Summary

Reproduced the reported glitch before modifying gameplay code, then fixed protected obstacle contacts. The shield called `flashCollision()`, which sets `isStumbling` permanently until reset/catch. Random calls during the 1.2-second grace period repeatedly restarted the collision flash and strong camera shake. The shield also invoked 0.35-timescale hitstop and left the contacted hazard visible, so Tuku passed through solid-looking geometry with a frozen stumble pose.

Protected hits now clear the exact contacted obstacle, preserve normal movement and the current action/pose, and use the existing shield burst, sound, haptics and small impact shake. Moving hazards remain cleared until ordinary pool recycling; their next activation restores normal visibility and collisions. Grace-period contacts also clear the contacted geometry.

Unchanged: one hit absorbed, 1.2-second grace, Lakhey's +1.4m push-back capped at 4.8m, food pickups, scoring, speed curves, unshielded hitboxes/catch behavior, other power-ups and soft flag rules. Flags still break without consuming a shield; sliding below overhead hazards still avoids contact. No assets, cultural representations, deployment configuration or decision-log approvals changed. No branch switch, commit, push or deployment.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/GameManager.ts` | Remove collision stumble/repeated grace flashes and shield hitstop; clear the precise protected contact. |
| `src/world/ObstacleManager.ts` | Return the contacted obstacle with collision information; clear it, including its guide and Pulu Kisi batch; suppress movement until recycled and restore state on activation. |
| `scripts/test-shield-hit.mjs` | Production-browser matrix, control trajectories, per-frame recordings, pool/grace/frame-rate checks and JPEG strips. |
| `package.json` | Add `test:shield`. No dependency changes. |
| `reports/evidence/T056/` | Before/after frame data, screenshot strips, regression summaries and command logs. |
| `tasks/00_TASK_INDEX.md` | Update T056 to review after verification. |
| `reports/T056_RESULT.md` | This required completion report. |

`PlayerController.ts` needed no changes: protected hits no longer invoke its fatal collision reaction. No incidental source files changed.

## Verification commands and results

Working branch: `claude/staging-work`. Initial `git status --short` was clean.

- `npm run build` before reproduction and after the fix: both exit 0; TypeScript and Vite production build passed. Existing >500kB chunk warning remains. Final offline snapshot: 33 files, 7,398,506 bytes.
- Baseline: `$env:UI_TEST_URL='http://127.0.0.1:4196'; $env:SHIELD_BASELINE='1'; node scripts/test-shield-hit.mjs`. All 36 contact classifications were verified. **133/223 checks passed; 90 expected failures** identify visible geometry, slowdown and stuck pose across all 30 shield-absorbing contacts. Baseline mode records failures without failing the process.
- Fixed build: `$env:UI_TEST_URL='http://127.0.0.1:4196'; npm run test:shield`: **238/238 checks passed**, 36 primary scenarios, eight pool lifecycle checks, one additional grace check and six additional frame-rate scenarios.
- `git diff --check`: passed.

The normal `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` could not load the config because esbuild encountered an ancestor-directory access denial; the runner-config fallback failed because the existing config uses `__dirname`. Port 4190 was also occupied. The actual preview used Vite's API with the repository's race plugin and production `dist`, bypassing only config-file compilation:

```powershell
$env:RACE_TEST_HOOKS = '1'
node --input-type=module -e 'import { preview } from "vite"; import { friendRacePlugin } from "./scripts/race-plugin.mjs"; const s = await preview({ configFile: false, base: "./", plugins: [friendRacePlugin()], preview: { host: "127.0.0.1", port: 4196, strictPort: true } }); s.printUrls();'
```

The preview was restarted after the build so its race build ID matched the new production bundle, then stopped after verification. All suites below used `$env:UI_TEST_URL='http://127.0.0.1:4196'` and their existing evidence-directory environment variable pointed at `reports/evidence/T056/regressions/<suite>`.

| Exact test command | Result |
|---|---|
| `npm run test:shield` | Exit 0; 238/238 checks, 36 primary scenarios. |
| `npm run test:blessings` | Exit 0; 6 checks. |
| `npm run test:obstacles` | Exit 0; 7 result groups, including 24 crossing configurations and 2,500m endurance. |
| `npm run test:movement` | Exit 0; 9 result groups, including swipe chains, poses, frame rates, low-FPS collision and difficulty. |
| `npm run test:hazard-clarity` | Exit 0; 7 checks. |
| `npm run test:sensory` | Exit 0; 5 checks. |
| `npm run test:hud` | Exit 0; 57/57 checks. |
| `npm run test:first-minute` | Exit 0; 12 checks, including blocked-storage fallback. |
| `npm run test:escape` | Exit 0; 10 checks, race test hooks enabled. |

## Browser and device tests

- Tested through Playwright: Windows, installed Chrome **157.0.8103.78**, headless with SwiftShader. Shield matrix at **390×844**, mobile/touch emulation, DPR 1, production assets and actual game collision/pickup logic. Simulation was stepped explicitly at 60Hz with automatic updates stopped; this records simulation frames, not physical display timing.
- Each of nine hazard types was tested standing, mid-lane-change, mid-jump and mid-slide. Low jumpable hazards were contacted on descent; taller hazards near the apex. Dynamic hazards used actual motion/bounds at a crossing/contact phase. No collision handler was stubbed for the shield matrix.
- 30 shield absorptions; three soft flag contacts; three valid slide clearances. Each primary scenario includes a matched run without an obstacle and 2.5 seconds of per-frame telemetry. Absorptions also verify a fresh unshielded tall hazard at +2 seconds catches normally.
- Additional shield smoke checks at 24, 30 and 120 FPS for crates and Pulu Kisi. All eight shield-absorbing obstacle types were recycled/reused and caught Tuku normally without a shield.
- Personally inspected before/after impact and +1-second screenshots: the crate obscures Tuku before the fix and clears on impact afterward; the stuck arms/legs recover to running afterward.
- Untested: physical Android/iPhone, physical touch/haptics, audible speaker assessment, Edge, Firefox and Safari. Mobile emulation is not physical-device acceptance. No interactive human playthrough was performed by the implementation agent.

Director manual playtest:

1. Start the production preview above; open desktop and a physical phone through an appropriate local/LAN preview address.
2. Collect Sel Roti in ordinary play, then contact each hazard while running and during a lane change/jump/slide that actually intersects it. Confirm visible clearance and uninterrupted action/run pose; ducked hazards and soft flags should retain the shield.
3. Confirm protection during the 1.2-second grace, then contact a genuinely new hazard after two seconds and confirm the normal friendly catch.
4. Retry; confirm cleared hazard types return visibly and remain solid without a shield. Check shake and shield sound/haptics on a physical device.

## Evidence

- Before strip: [contact sheet](evidence/T056/before/strip.jpg), [full-size tiles](evidence/T056/before/strip.html).
- After strip: [contact sheet](evidence/T056/after/strip.jpg), [full-size tiles](evidence/T056/after/strip.html).
- Both phases: 11 tiles at 100ms intervals from contact through +1 second, JPEG quality 70. All before/after JPEGs together: **1,102,340 bytes**, under 2MB.
- [Baseline summary](evidence/T056/before/summary.json), [fixed summary](evidence/T056/after/summary.json), [baseline command log](evidence/T056/before/test.txt), [fixed command log](evidence/T056/after/test.txt).
- Per-frame data: `evidence/T056/before/frames.json.gz` and `evidence/T056/after/frames.json.gz`. Standard gzip-compressed JSON includes positions, speed, lane/target, state, action/stumble/flash flags, actual joint angles, entity angles, camera position, hitstop and obstacle enabled/active/contact/bounds/guide state. The after file also contains pool lifecycle and frame-rate results.
- Required regression command logs and each suite's original JSON/screenshots: `evidence/T056/regressions/`.
- [Verification manifest](evidence/T056/verification.json): exact test commands, counts and exit codes.

| Measurement | Before | After |
|---|---|---|
| Shield absorptions in 36-case matrix | 30 | 30 |
| Stumble after absorption | Still active at +2.5s in all 30 | Never entered; action/normal run matches control |
| Lowest forward movement / normal speed-frame distance | 0.34998 | 0.99980 (speed ramp sampling) |
| Largest lateral deviation from control | 0.59881m | 0m |
| Largest forward deviation from control | 0.47846m | 0m |
| Immediately visibly cleared absorbed obstacles | 0/30 | 30/30 |
| New unshielded hazard at +2s | 30/30 caught | 30/30 caught |
| Tall-crate standing: maximum camera displacement per 60Hz frame | 0.51425m | 0.18466m |

The before pose comparator encountered the permanent stumble first; the fixed comparator additionally aligns retry's preserved stride phase so joint/height comparisons measure collision effects rather than unrelated animation phase.

## Assumptions, defects and blockers

- No remaining defect found in the tested shield cases. Physical-device feel and visual acceptance remain pending.
- Obstacles clear immediately inside the existing shield burst; this ticket adds no new destruction assets. Pulu Kisi is cleared/parked nonviolently using its existing batch-aware lifecycle.
- Existing unshielded skill celebrations can still briefly slow solo play; protected absorptions no longer introduce hitstop. Soft flags and genuine slide clearances keep those existing rules.
- Production chunk-size warning and local preview config-loader limitations are recorded above; no unrelated build/config changes were made.

## Director approvals requested

- Accept or request changes after physical-device review of the protected-hit presentation and preserved movement. No new gameplay-rule or cultural decision is requested. Technical completion does not constitute acceptance.

## Suggested next ticket

- A separately authorized physical-device acceptance pass for T056 on Android Chrome and iPhone Safari, including shield feedback, movement continuity and post-grace catch. Not started.

## Supervisor verification (Claude, 2026-11-17)

Source diff reviewed (clears the exact contacted obstacle, removes the permanent stumble, grace-period random flashes and shield hitstop). Independent re-run (race plugin, `RACE_TEST_HOOKS=1`): build, `test:shield`, `test:blessings`, `test:obstacles`, `test:movement`, `test:hazard-clarity`, `test:sensory`, `test:hud`, `test:first-minute`, `test:escape`, `test:race` and polish, all exit 0. Regression screenshots trimmed (15 MB → 5.9 MB; the remaining bulk is the per-frame reproduction data).
