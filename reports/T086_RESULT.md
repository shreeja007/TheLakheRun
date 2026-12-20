# T086 — Tuku step ripple

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-20  
**Ticket:** `tasks/T086_TUKU_STEP_RIPPLE.md`

## Summary

Local Tuku emits one road ripple every second footstep. Each amber or river-blue ring expands from about 0.25 m to 0.9 m and fades via alpha blending from 0.35 opacity over 0.45 s. Six ring planes reuse the existing texture. Low frame rates halve the emission rate, and the OS reduced-motion preference suppresses new ripples.

Footsteps during jumps and slides are already suppressed by the controller. T086 also excludes dodge hops, timber bridge and river gap surfaces, and river hits. Pause, catch and race finish clear live ripples. Lakhey's 16 stomp-ring slots, shared particle behavior, footstep audio, collision rules and Friend Race synchronization retain their existing behavior.

## Changed files / assets

| Path | Why changed |
| --- | --- |
| `src/fx/TukuStepRipple.ts` | Tuku-only pool, fade, size/tint tuning and frame-rate sampling. |
| `src/fx/ParticleFxManager.ts` | Supplies the existing ring texture and runs the independent pool's update and reset. |
| `src/game/GameManager.ts` | Uses local footsteps and current run, crossing and biome state to drive ripples. |
| `src/world/ObstacleManager.ts`, `src/world/SpecialCrossingsManager.ts` | Read-only surface query based on the existing river channel and bridge deck dimensions. |
| `package.json`, `scripts/test-step-ripple.mjs` | Adds an npm check using PlayCanvas's null graphics device. |
| `reports/T086_RESULT.md`, `reports/evidence/T086/worker-checks.txt` | Ticket report and command output. |

## Verification commands and results

- `npx --no-install tsc --noEmit` passed with exit code 0.
- `npm run build` passed. Vite reported its large-chunk warning. The offline snapshot was 37 files and 6,349,556 bytes.
- `npm run test:step-ripple` passed 1/1 on Node 24. It covered alternate-footstep cadence, the six-ring cap, an ineligible footstep, alpha fade and slot reuse, tint, and halving and restoring cadence with simulated frame rates.
- Scoped `git diff --check` passed for the tracked source and package changes.

## Browser and device tests

- Worker verification ran on Windows with PlayCanvas's null graphics device. Browser suites, the 390 × 844 draw-call gate, and real-phone tests are pending.
- Supervisor check at 390 × 844. Capture a ring in Durbar Alley, on solid road in River Causeway (140–280 m), and in Lakhey's Domain (355–418 m). Repeat at night for legibility and confirm Lakhey's stomp rings still look the same.
- During a run, compare early and late cadence. Try a jump, hop dodge, a bridge crossing, a river fall, pause, catch and race finish. In Friend Race, confirm only the local runner creates rings. Run the existing browser suites and re-run timing failures alone before classifying them.

## Evidence

- [Worker command output](evidence/T086/worker-checks.txt). The supervisor can add the three viewport captures here after browser verification.

## Assumptions, defects and blockers

- Low frame rate means a smoothed rate below 30 FPS, with full cadence restored above 35 FPS to avoid switching repeatedly near the threshold. The settings panel's Effects slider controls audio. The ripple follows the OS reduced-motion preference used by other decorative effects.
- Actual visibility, fade on screen and draw-call impact need browser verification. The null graphics device verifies material and entity state without rendering pixels.

## Director approvals requested

- Approve the ripple after a real-phone run, including night legibility and how noticeable the ring feels in each place.

## Suggested next ticket

- After T086 acceptance, review the T087 Torana Laps design before authorizing its build.

## Supervisor verification (Claude, 2026-12-20)
- **Diff reviewed:** 40 lines in 5 existing files, plus new `src/fx/TukuStepRipple.ts`, `scripts/test-step-ripple.mjs` and a `test:step-ripple` script. The constants pulled out of `SpecialCrossingsManager.ts` change nothing (`L + 2 x 0.3` equals the old `L + 0.6`; river length 2.5 unchanged).
- **Re-run by Claude:** `tsc --noEmit` OK; `npm run build` OK (offline snapshot 6,349,556 B, was 6,346,177 B); all 26 checks pass on the new build, one at a time, 0 failures (24 npm scripts including `test:step-ripple`, plus `scripts/test-polish.mjs` and `scripts/capture-anime-look.mjs`). That includes the environment suite with the 170-draw-call limit at 390 x 844. Screenshot churn the runs caused in tracked evidence folders was reverted.
- **In the real game (desktop Chrome pane, page hidden so timing was not real-time):** pool of 6 rings found. The first ring spawned at Tuku's foot (y 0.025 m, 0.25 m wide, opacity 0.35, amber) and 0.2 s later was 0.5 m wide at opacity 0.21. Evidence: `ripple-frozen-desktop.jpg`, `ripple-zoom.png`.
- **Source check:** no ring while jumping or sliding; the footstep hook lives in the grounded-run branch (`PlayerController.ts` 903-922).
- **Not verified:** the blue River Causeway tint and Lakhey's Domain in the live game (unit-tested only); 390 x 844 phone captures; real-phone speed and readability; the slow-frame-rate fallback on a real slow phone.
- **Observations for the owner:** the ring is subtle and falls behind Tuku, partly hidden by Lakhey's mane when Lakhey is close. Codex added an off switch for the OS "reduce motion" setting (not in the ticket); with it on, no ring shows.
