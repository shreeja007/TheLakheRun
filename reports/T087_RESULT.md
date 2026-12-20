# T087 — implementation result

**Implementation state:** COMPLETE on `staging`  
**Director review state:** PENDING  
**Date:** 2026-12-20  
**Ticket:** `tasks/T087_LAPS_AFTER_2000M_LOOK.md`

## Summary

Solo laps begin at 2,100 m and repeat every 420 m. Each lap reuses the Torana gate's bell and celebration. Its `LAP n` banner shows the actual multiplier-adjusted award from 500 base points, in addition to the gate's 150 base points. Laps award zero coins. Results display `Guardian Legend · Lap n`, and the Bazaar shows the title for the stored best rank distance.

The rose-marigold, lotus blue-white and saffron-red lamp palettes switch instantly and repeat. Lakhey's Domain uses the existing Grand Lamp Procession colours. The existing speed curve, hazard rules, 2,000 m payout, sky, fog and sun settings remain in force.

`?start=2040` starts and retries solo play at 2,040 m with a Practice tag. The run uses the ordinary distance-based hazard and biome rules, with spawn systems initialized near the start position. Practice leaves saved scores, wallet, missions, rank, owned items and Pulu ending history intact. Tutorial and hint progress stays local to regular play. Settings changes on the practice screen apply in memory. Friend Race starts at its usual start line and uses its existing rules.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/Laps.ts`, `src/game/GameManager.ts`, `src/types.ts` | Lap boundaries, bonus, callout, solo gating and practice start/retry |
| `src/game/ScoreManager.ts`, `src/game/ProgressionManager.ts` | Practice write guards and lap rank formatting |
| `src/world/RoadView.ts`, `src/world/StreetArt.ts` | Palette override for lamps, halos, the street kit and window glow, plus road positioning for practice |
| `src/world/ObstacleManager.ts`, `src/world/CollectibleManager.ts`, `src/world/BlessingManager.ts` | Initialize practice spawn cursors from the chosen distance |
| `index.html`, `src/main.ts`, `src/ui/mobile.css`, `src/ui/RunFeedback.ts` | Parse the URL once, reuse lap feedback styling and display the Practice tag and results rank |
| `src/ui/ControlsTutorial.ts`, `src/ui/FirstMinuteHints.ts`, `src/ui/SettingsPanel.ts` | Guard tutorial, hint and settings persistence during practice |
| `package.json`, `scripts/test-laps.mjs`, `scripts/test-laps-browser.mjs` | Pure checks and a supervisor-run browser check |
| `reports/T087_RESULT.md`, `reports/evidence/T087/checks.txt` | Ticket report and local verification summary |

## Verification commands and results

- `npx --no-install tsc --noEmit` passed.
- `npm run build` passed. Vite emitted its chunk-size warning. Main JavaScript bundle measured 2,551.10 kB minified and 656.40 kB gzip.
- `npm run test:laps` passed 3 of 3. It exercised lap boundaries, flag validation, persistence guards against seeded storage and normal writes after leaving practice.
- `npm run test:step-ripple` passed 1 of 1 using the existing test.
- `node --check scripts/test-laps-browser.mjs` and `git diff --check -- index.html package.json src` passed.

## Browser and device tests

- Worker verification covered TypeScript, the build and Node tests. Browser suites and the physical-device playtest are pending.
- With `UI_TEST_URL` set to a running preview, the supervisor can run `node scripts/test-laps-browser.mjs`. It exercises gates at 2,100 m, 2,520 m, 2,940 m and 3,360 m, including score, bell and FX counts, palette cycling, the results rank, retry and race isolation. The test isolates gate scoring from random collisions.
- The owner can open the preview with `?start=2040`, press Play and cross into Lap 1 naturally. Check the banner, single bell and readability on a phone, then retry to confirm the practice start.

## Evidence

- Local verification summary in `reports/evidence/T087/checks.txt`.
- The supervisor browser script captures small JPEGs of the first three lap banners and palettes at 1280 × 800 and 390 × 844 in `reports/evidence/T087/`. These captures are pending.

## Assumptions, defects and blockers

- Palette values use the existing emissive channel peaks and reuse the existing textures. Perceived brightness, hazard readability, bell playback and HUD layout need browser and phone review.
- Practice starts a fresh section at the requested distance. Random hazard history and bonuses earned before that point are absent.
- The existing 2,000 m callout carries 300 display points and credits 60 coins to the wallet. That milestone does not add points to the score.

## Director approvals requested

- Accept T087 after the supervisor's browser checks and the owner's phone playtest, with particular attention to visibility in each palette.

## Suggested next ticket

- T088 after T087 acceptance.

## Correction round 1

- Implemented on `staging`, pending supervisor browser verification and Director acceptance. `RoadView.ts` keeps each loaded window or lantern texture for restoration. During laps it uses a dim palette-tinted diffuse and the original texture's red channel for emission, including when textures arrive after a practice start. Returning to the cycle look restores the saved texture, white diffuse and RGB emission. `Batching.ts` and `StreetArt.ts` apply these colour changes to the rendered batch materials, including the halo and street kit lights. The palette table retains its existing channel peaks.
- `scripts/test-laps-browser.mjs` checks the source and rendered materials, original texture identity after Domain entry and retry, and texture arrival during a `?start=2560` Lap 2 practice run. It waits three animation frames and 500 ms before each JPEG at 1,300, 2,140, 2,560 and 2,980 m at 1280 × 800 and 390 × 844. The supervisor run adds the amber references and overwrites the six earlier lap images in `reports/evidence/T087/`.
- `npx --no-install tsc --noEmit`, `npm run build`, `npm run test:laps` (3/3), `npm run test:step-ripple` (1/1), and `node --check scripts/test-laps-browser.mjs` passed. The build emitted Vite's chunk-size warning.
- The browser suite and screenshot refresh are pending the supervisor run. Visual differences among the three palettes, perceived brightness and hazard readability at 390 × 844 still need review. T088 remains the next ticket after Director acceptance.

## Supervisor verification (Claude, 2026-12-20)

Round 1 was sent back once: the first build only changed the emissive numbers. In screenshots at the same street position, Lap 1 and Lap 3 looked like the plain amber look and Lap 2 changed only the Torana arch lanterns. Root cause (found by the worker in correction round 1): the near lamps, windows and string-light bulbs are drawn through PlayCanvas dynamic-batch clones of the materials, and the amber texture was also kept as the diffuse map. Round 1 now updates the batch clones (`updateBatchedMaterials` in `src/game/Batching.ts`) and swaps in a dim palette-tinted diffuse while a lap palette is active.

Verified by the supervisor (not taken from the worker's word):
- Diff review of all changed files against a snapshot taken before the build: lap logic, practice guards, batch-clone handling. No edits to ticket, brain or decision files by the worker.
- `npx --no-install tsc --noEmit` passes. `npm run build` passes (main JS 2,551.10 kB before the correction round). `npm run test:laps` 3/3 and `npm run test:step-ripple` 1/1 pass.
- Browser check `scripts/test-laps-browser.mjs` passes at 1280 x 800 and 390 x 844 (gates at 2,100 / 2,520 / 2,940 / 3,360 m: banner text, points with multiplier, exactly one bell and one celebration, three distinct palettes repeating on Lap 4, rank text "Guardian Legend · Lap 4", retry returns to 2,040 m, Friend Race is not practice, zero localStorage writes during practice, texture arriving late during a `?start=2560` run).
- I looked at the screenshots myself: Lap 1 rose lanterns and pink string lights, Lap 2 blue-white lanterns and bulbs, Lap 3 deeper orange-red lanterns, against a 1,300 m reference at the same loop offset. The road, hazard signs (DODGE, JUMP, SLIDE) and the HUD stay easy to read at 1280 x 800 and 390 x 844. Lap 3 versus plain amber is the subtlest pair.
- Natural play (no stubs) from `?start=2090`: "LAP 1" banner at 2,100 m; saved best run and progression unchanged before and after, no page errors. From `?start=2040` the run starts inside Lakhey's Domain (2,035-2,098 m), as the ticket numbers imply; `?start=2090` skips the Domain.
- Frame rate on a 390 x 844 emulated phone with software rendering: T087 build 16.4 fps, previous T086-only build 16.5 fps (same).
- All 28 checks pass (the 26 existing, plus `test:laps` and `test-laps-browser`). Not clean in one pass: `ui`, `hazard-clarity` (draw-call case), `settings` (hang after printing success) and `delivery` (load time 2.70 s against a 2.5 s guard) failed or hung only while the machine was loaded by my own browser-pane tabs; each passed when re-run alone on an idle machine (ui 109 s, settings 100 s, hazard-clarity 18 s, delivery 1.6 s and 2.2 s; the environment check, which holds the real 170 draw-call limit at 390 x 844, passed).

Not verified: a real phone (real GPU, touch, battery), the bell sound by ear, the Lap 1 / Lap 3 contrast on a bright phone screen, and the feel of Domain-to-lap transitions at full speed over a long run.

Observations for the owner (not changed): the lap bonus shows multiplied by the current combo (500 base x multiplier), the same way the Torana gate's 150 does; the 2,000 m banner still shows 300 points but only credits the 60 coins; `?start=2040` begins in Lakhey's Domain, so `?start=2090` is the easier way to watch Lap 1 begin.
