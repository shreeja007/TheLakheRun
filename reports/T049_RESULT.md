# T049 — implementation result

**Implementation state:** COMPLETE (audit deliverables; environment/device limits below)  
**Director review state:** PENDING  
**Date:** 2026-11-16  
**Ticket:** `tasks/T049_POLISH_AUDIT.md`

## Summary

Completed an audit of the current production build with **15 evidenced findings: 0 P0, 7 P1, 8 P2**. Ranked findings, required metrics, a top-five list, five proposed fix groupings and a separate release-readiness list are in [T049_POLISH_AUDIT.md](T049_POLISH_AUDIT.md).

The top five are shield-induced distance clipping, missing Tease instructions, inconsistent action cues on themed hazards, competing home controls and insufficient audio headroom. No fixes were implemented. Gameplay, inputs, assets, server, existing scripts, dependencies, configuration, decision log and approval state did not change. No branch switch, commit, push, upload or deployment.

## Changed files / assets

| Path | Why changed |
|---|---|
| `reports/T049_POLISH_AUDIT.md` | Ranked findings, all required numbers, evidence and limits. |
| `reports/T049_RESULT.md` | Mandatory completion report using the repository template. |
| `reports/evidence/T049/` | JPEG captures, JSON/CSV metrics, logs and new throwaway audit scripts. Total under 5 MB. |
| `tasks/00_TASK_INDEX.md` | T049 moved to REVIEW, pending director acceptance. |

`dist/` was regenerated as ignored build output only. No incidental tracked application files changed.

## Verification commands and results

- `npm run build` — failed twice while esbuild loaded `vite.config.ts`: ancestor directory access denied. TypeScript reached the Vite step. Both failures are retained in `build.log` and `build-retry.log`; this is not reported as a passing ordinary command.
- Sandbox-only workaround: `$env:NODE_OPTIONS = '--import ./reports/evidence/T049/scripts/config-dir.mjs'; npm run build -- --configLoader runner` — **PASS**. The shim supplies `__dirname` for the unchanged Vite config. 1,292 modules, 33 offline files / 7,390,230 raw bytes, snapshot `39bec886c7bb61f3`; existing large-chunk warning. See `build-runner.log`. No config/source edits were needed.
- Attempted `node --input-type=module -e 'import { preview } from "vite"; await preview({ configFile: false, preview: { host: "127.0.0.1", port: 4190, strictPort: true } });'` — port in use. Same API command with port **4191** served the fresh production build without the race plugin. Existing port-4190 instance was not stopped. Production main chunk `main-Dr4idu4x.js` verified in `initial.json`.
- In-app browser connection failed before bootstrap with missing `sandboxPolicy` metadata. Standalone installed Chrome/Playwright used as the documented fallback.
- `node reports/evidence/T049/scripts/inspect.mjs` — initial inspection passed after removing an attempt to serialize the circular engine statistics object. The first attempt saved screenshots before failing; final inspection records only scalar stats.
- `node reports/evidence/T049/scripts/audit.mjs capture` — **PASS** for all three requested viewports, four tutorial steps, first run, three unattended runs, each biome, nine hazards, shield, Tease, pause, settings, results and race entry/error without a race server. An earlier attempt timed out on the install dialog in a worker-blocked fixture; retained as `capture-attempt.log/json`. That was a Playwright registration-stub artifact, not a product finding; the worker-enabled supplemental check opened it correctly.
- `node reports/evidence/T049/scripts/audit.mjs load` — **PASS**, three fresh contexts, browser-side encoded transfer accounting and gzip JS sizes. Worker-bootstrap body accounting was incomplete in `request.sizes()`, so the proxy measurement below is the authoritative compressed-body total.
- `node reports/evidence/T049/scripts/wire-load.mjs` — **PASS**, three cold contexts through a local encoding-preserving byte-counting proxy to production preview. Median **1,221 ms**; **11,130,734 compressed response-body bytes** each. Runtime gzip JS **619,776 bytes**. Excludes HTTP/transport overhead; no network throttling or production-host extrapolation.
- `node reports/evidence/T049/scripts/audit.mjs performance` — **PASS**, two sequential 60-second samples at 1× and 4× CDP CPU throttle, 1280×800, collision bypass for endurance. Average/p95 frame intervals **133.29/183.30 ms** and **166.18/216.70 ms**. Measured submitted WebGL triangles and draws by biome. Slow software rendering is explicitly not a physical-device benchmark.
- `node reports/evidence/T049/scripts/audit.mjs robustness` — **PASS**: 180,060 ms run with **0 console errors / 0 warnings / 0 page exceptions**, orientation/resize, denied storage and settings fallback. Headless tab activation did not change visibility; actual OS backgrounding remains unverified.
- `node reports/evidence/T049/scripts/supplement.mjs` — **PASS**: worker-enabled shortcut menu, audio signal/buses/mute/paused-unmute, offering feedback, natural 21 m/s crossing approach at all viewports, same-origin iframe start and resize. Peaks **1.685 normal / 1.946 overlapping effects**, measured before destination. No subjective listening claim.
- `node reports/evidence/T049/scripts/events.mjs` — **PASS**: blessing and race-prepare frame probes; synthetic hidden/visible handler held paused distance; mute settled to zero. Temporarily launched existing `server/index.mjs --host 127.0.0.1 --port 4192` from the throwaway script, created/joined a local two-client race, reached RUNNING, saved one capture, and terminated that child server in `finally`. No test hooks, remote service or server edits. Race preparation had a **666.6 ms** frame in this software environment.
- `node reports/evidence/T049/scripts/biomes.mjs` — normal-update lighting/fog captures for all three biomes at all requested viewports, replacing the earlier deterministic biome images; metadata in `biomes.json`.
- `node reports/evidence/T049/scripts/inventory.mjs` — **PASS**: all 40 public files inventoried, 11 unrequested in the normal load, four comparison PNG hashes/source-reference searches. No automatic removal or license conclusion.
- `node reports/evidence/T049/scripts/final-checks.mjs` — checks `git diff --check`, protected files, allowed paths, required evidence, finding counts and evidence budget; results in `final-checks.json`. Its first attempt trimmed a leading Git status column and misparsed the task-index path; corrected the audit helper and reran. Changes restricted to reports and the T049 task-index row. No full regression suites were needed for an audit with no implementation changes.

## Browser and device tests

- Tested: installed Chrome 157.0.8103.78 on Windows, headless SwiftShader, real production page, keyboard/button interaction, emulated touch capability and viewport layout at 390×844, 844×390, 1280×800, DPR 1. Local same-origin iframe resized from 844×390 to 390×600.
- Not tested: physical Android/iPhone, native gesture feel, Safari/Firefox/Edge, actual OS tab/app interruption, notches/browser-toolbar changes, hardware GPU performance/heat, cross-origin or sandboxed portal iframe, live CrazyGames integration, HTTPS installation/offline/update and real-network load times.
- Not personally assessed: speaker/headphone mix, subjective repetition fatigue, representative first-time-human reaction/retention, cultural authenticity or upstream rights.

Manual director steps: collect a shield while reading distance; use Tease without prior coaching; identify river steps/rope/flags at high speed; rotate and background on a phone; inspect short landscape settings; compare HUD/results after a catch; listen to the default mix with overlapping rewards; retry repeatedly; test an actual two-device race. Acceptance remains pending.

## Evidence

- [Audit](T049_POLISH_AUDIT.md): every finding has a screenshot, metric or source-line reference; includes all required numbers and tested-versus-untested boundaries.
- [Capture inventory](evidence/T049/capture.json), [cold wire load](evidence/T049/wire-load.json), [performance](evidence/T049/performance.json), [robustness](evidence/T049/robustness.json), [audio/iframe/crossing](evidence/T049/supplement.json), [event probes](evidence/T049/events.json), [asset inventory](evidence/T049/inventory.json), [biome capture metadata](evidence/T049/biomes.json).
- JPEG evidence sets: `home-*`, `tutorial-*`, `first-run-*`, `biome-*`, `hazard-*`, `blessing-*`, `tease-*`, `pause-*`, `settings-*`, `results-*`, `race-no-server-*`, `race-error-*`; supplementary crossing/offering/rotation/storage/shortcut/race-start captures. Evidence is under 5 MB; final byte count is in `final-checks.json`.
- `frames-1x.csv`, `frames-4x.csv` retain sampled frame intervals, biome, draw calls, submitted triangles and distance. Logs preserve the build/config limitations and failed audit-harness attempt.

## Assumptions, defects and blockers

- Audit deliverables are complete; the unmodified ordinary build invocation remains sandbox-blocked, while the fresh TypeScript/production build succeeded with an isolated loader workaround. This distinction is retained instead of marking the plain command green.
- Measurements describe this checkout and environment. Software rendering is slow; CPU throttling does not reproduce a particular phone. The 100 ms frame-delta clamp affects simulated distance during very slow frames. Endurance collision bypass and controlled captures cannot establish human fairness or gameplay acceptance.
- Hardware/subjective checks are unavailable and explicitly listed, rather than guessed. Actual backgrounding did not occur in headless mode; synthetic handler coverage is labeled as such.
- Release list identifies root hosting assumptions, incomplete provenance evidence and unknown comparison-image origins. It does not certify rights, assert infringement or authorize deployment.
- The first attempt to inspect port 4190 saw a race-enabled page. The final screenshot set and metrics use the isolated static preview, except the explicitly separate race-start check. No existing process was killed.

## Director approvals requested

- Select the first bounded fix ticket and accept or revise the ranking. Agree how to teach Tease/food effects and reduce initial control density; no product choice was silently implemented.
- Review audio balance/headroom by ear, choose a real performance target/budget and run physical-device acceptance checks.
- Resolve asset provenance, comparison-image origin and cultural/release gates before publication. This report records no new approval in `docs/10_DECISIONS.md`.

## Suggested next ticket

- **Shield HUD readability (P-01) only:** preserve distance when shield/coin/multiplier information appears, with responsive evidence. Five broader grouping options are recommendations in the audit; no next ticket has been started.

## Supervisor review (Claude, 2026-11-16)

Findings P-01, P-03 and P-04 were confirmed by looking at the screenshots. Additional observations from the same screenshots, not yet in the findings table:
- **S-1:** On touch screens the four movement buttons plus Tease/Pause take the bottom ~110 px during every run, although swipes are the main control.
- **S-2:** Lakhey's large mask sits at the bottom centre of the view, behind the Tease/Pause buttons, as a big red shape that partly hides the road behind Tuku.
- **S-3:** The `2x` badge appears with no explanation.
P-07 frame times come from SwiftShader software rendering and do not predict phone or GPU performance. They show only that a real-device profile is needed.
