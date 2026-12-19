# T082 — Sel Roti shield timer and spawn rate

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-19  
**Ticket:** `tasks/T082_SHIELD_TIMER_AND_RATE.md`

## Summary

Sel Roti pickups last 8 seconds of gameplay or until a hit uses them. The solo Bazaar charm lasts 15 seconds or until a hit. The timer runs in Lakhey's Domain and freezes outside active play. A second pickup resets it to 8 seconds and awards the existing 100-point base bonus and 5 coins without adding grace. The existing post-hit grace remains. The chance per blessing slot is 45% Samay Baji, 30% shield and 25% empty.

Domain and Friend Race heart rules, scoring, coin prices, missions, art and sound remain at their existing settings.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/BlessingTuning.ts` | Central values for duration, warning, slot spacing and spawn odds |
| `src/game/GameManager.ts` | Shared shield timer, pickup refresh, charm duration, clearing and telemetry |
| `src/world/BlessingManager.ts` | Empty slots consume the same seeded placement rolls so Samay Baji slots and lanes are preserved |
| `index.html`, `src/main.ts` | Shield badge progress and low-time blink, reduced-motion support, guide and charm copy |
| `src/ui/RunFeedback.ts` | Pickup toast includes the duration |
| `scripts/test-blessings.mjs`, `scripts/test-hud.mjs`, `scripts/test-first-minute.mjs` | Timer, spawn, collision, pause, charm, race, HUD and wording coverage |
| `tasks/00_TASK_INDEX.md`, `reports/evidence/T082/` | Ticket registration and browser evidence |

## Verification commands and results

- `npx tsc --noEmit` passed. The initial run also passed with `npx --no-install tsc --noEmit`.
- `npm run build` passed with Vite's chunk-size warning. The offline snapshot has 37 files totaling 6,345,897 bytes.
- `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` failed when esbuild encountered a sandbox directory access restriction. `npm run serve:race -- --host 127.0.0.1 --port 4190` served the production bundle for Playwright at the same loopback address (`UI_TEST_URL`).
- `npm run test:blessings` passed 12 checks. Across 1,024 seeded clear-road slots, 279 (27.2%) were shields, 469 (45.8%) were Samay Baji and 276 (27.0%) were empty. A repeat matched every slot, and the offering slots and lanes matched the old roll.
- `npm run test:hud` passed 73 checks, including badge fit and fill, the last-two-second blink and both motion settings.
- `npm run test:first-minute` passed 12 checks, including pickup toast and guide copy.
- `npm run test:obstacles` passed, including pot, Domain and 24 crossing cases.
- `npm run test:shield` passed 238 checks across 36 scenarios.
- `npm run test:race` passed 14 checks, including a two-client race, shield-before-heart behavior and seeded course consistency.
- `git diff --check` and `node --check` for the three edited suites passed.

### Supervisor verification (Claude, 2026-12-19)

- Reviewed the source diff: timer ticks only inside the RUNNING update (`effectiveDt`), `isPrasadShieldActive()` = time left > 0, every old `prasadShieldActive` use replaced (pots, Domain, edge bump, race hearts). Spawn roll: <=0.45 Samay Baji (unchanged), 0.45-0.75 shield, >=0.75 empty; placement rolls still run on empty slots, so Samay Baji layout is identical.
- Supervisor fixes (small): (1) `activatePrasadShield` keeps a longer remaining time, so a Sel Roti picked up during the 15 s start shield no longer cuts it to 8 s; (2) HUD countdown bar 2 px marigold -> 4 px light yellow, and the whole badge blinks in the last 2 s (was only the bar; it was almost invisible in the 390 px screenshot).
- `npx tsc --noEmit` + `npm run build`: PASS (offline snapshot 37 files, 6,345,611 B).
- Full run against `vite preview` with `RACE_TEST_HOOKS=1` (port 4175): 22/24 in the batch; `test:hazard-clarity` (durbar draw-call mean 149 > 136.53 under load) and `test:escape` failed, both PASS when re-run alone = **24/24**. After the CSS fix, hud, ui, first-minute, blessings and polish re-run: 5/5 PASS.
- `test:escape` note: it checks the callout right after teleporting to 1,005 m; once, a Sel Roti pickup at the 1,005 m blessing slot replaced the "FINAL STRETCH!" callout. Race seeds vary, so this is a flaky test (it could happen before T082 too, now less often). Not fixed here.
- Old evidence folders overwritten by the test runs were restored with git; only `reports/evidence/T082/` is new (~1 MB).
- Not tested: real phone, iPhone/Safari, how the shield feels to real players.

### Supervisor verification, round 2 (Claude, 2026-12-19)
- Reviewed the diff: the countdown pill shows only while RUNNING, whole seconds `ceil(timeLeft)`, ring offset from time left; aura flicker only in the last 2 s and off with reduced motion / Less screen shake. Screenshots checked at 390 x 844 and 844 x 390: "8 s" pill under Sound, no overlap.
- Supervisor fix: "8 s" in the pickup toast/callout now uses a no-break space (the 390 px toast wrapped "s" onto its own line); the two text checks in `test-first-minute` and `test-hud` accept it.
- Combined T082 (rounds 1+2) + T083 build: `npx tsc --noEmit` + `npm run build` PASS (offline snapshot 37 files, 6,346,185 B).
- Full run against `vite preview` with `RACE_TEST_HOOKS=1` (port 4175): 22/24 in the batch; `test:hazard-clarity` (draw-call mean 149 > 136.53 in the batch) and `test:escape` failed, both PASS alone (draw calls 124) = **24/24**.
- `test:escape` flake: right after the teleport to 1,005 m, a blessing pickup at that slot replaces the "FINAL STRETCH!" callout. This run it was a Samay Baji (unchanged by T082/T083), so the flake predates these tickets.
- Old evidence folders overwritten by the test runs were restored with git.
- Not tested: real phone, iPhone/Safari, real players.

## Browser and device tests

Playwright used headless Chrome 159 on Windows with software rendering. The HUD suite covers 320 × 568, 390 × 844, 844 × 390, 667 × 375 and 1280 × 800. Physical phones, Safari and Firefox await testing. The full suite is assigned to Claude by the ticket.

## Evidence

- [Blessings measurements](evidence/T082/blessings/summary.json)
- [HUD checks](evidence/T082/hud/hud-after.json) and expiring badge captures at [320 × 568](evidence/T082/hud/T082-shield-expiring-after-320.jpg) and [390 × 844](evidence/T082/hud/T082-shield-expiring-after-390.jpg)
- [First-minute checks](evidence/T082/first-minute/first-minute.json)

## Assumptions, defects and blockers

- Shield time uses the simulation clock, including the existing brief gameplay slowdowns. The charm expiry test suppresses the first biome celebration's hit-stop to measure 15 seconds precisely.

## Director approvals requested

- Play a solo run on a phone, collect Sel Roti, pause and resume, and check the badge and the new pickup frequency. Try a second pickup and a Bazaar charm if available. Acceptance remains pending.

## Suggested next ticket

- Finish director review of T082 before authorizing a follow-up ticket.

## Round 2 — Shield timer placement and warning

**Director review state:** PENDING

The shield timer now sits 8 px below Sound and aligns with the HUD’s right safe-area margin. The wood pill shows a draining marigold ring and a whole-second countdown. Moving it out of the left stack keeps the score and Lakhey meter in place when the shield appears or expires. During the final 2 seconds, the pill gets a cream border, the ring pulses, and Tuku’s golden aura flickers. Either motion setting keeps the ring and aura steady while the countdown continues. The Round 1 shield durations, spawn odds, hit protection and grace rules are preserved.

| Path | Round 2 change |
|---|---|
| `index.html` | Moved the timer to the Sound column and added the labeled timer and shield icon. |
| `src/ui/mobile.css` | Styled the pill, ring and warning with design-system tokens and motion preferences. |
| `src/main.ts` | Updates the timer from gameplay telemetry, using whole-second ring steps when motion is reduced. |
| `src/game/GameManager.ts` | Synchronizes the aura warning to the shield’s gameplay clock. |
| `src/runner/PlayerController.ts` | Flickers the existing aura and honors both motion settings. |
| `scripts/test-hud.mjs` | Checks positioning, countdown, aura, motion settings and overlap, and captures new screenshots. Existing shield tests keep using the same DOM ID. |

### Verification

- `npx --no-install tsc --noEmit` and `node --check scripts/test-hud.mjs` passed. `git diff --check` found no whitespace errors in the edited source and test files.
- `npm run build` passed on retry with the existing Vite chunk-size warning. The offline snapshot contains 37 files and totals 6,346,208 bytes. One attempt hit an esbuild directory access error, and the Vite runner fallback could not resolve the existing config’s `__dirname`.
- `npm run serve:race -- --host 127.0.0.1 --port 4192` served the production bundle locally. With that address set in `UI_TEST_URL`, `npm run test:hud` passed **86/86** checks and `npm run test:blessings` passed **12/12** checks.
- `npm run test:race` passed **14/14** checks using a fresh loopback server started with `RACE_TEST_HOOKS=1` on port 4193. The first attempt on the server left running across a rebuild timed out at the invalid-room check.
- The HUD suite used headless Chrome 159.0.8154.60 on Windows with software rendering. It verified the Round 2 layout at 320 × 568, 390 × 844, and 844 × 390 using the real HUD and a Friend Race layout fixture. Physical devices, Safari, Firefox, and assistive technology await manual testing.

### Evidence

| Viewport | Pickup | Low-time warning | Friend Race |
|---|---|---|---|
| 320 × 568 | [8 s](evidence/T082/hud/T082-round-2-pickup-after-320.jpg) | [2 s](evidence/T082/hud/T082-round-2-warning-after-320.jpg) | [Race HUD](evidence/T082/hud/T082-round-2-race-after-320.jpg) |
| 390 × 844 | [8 s](evidence/T082/hud/T082-round-2-pickup-after-390.jpg) | [2 s](evidence/T082/hud/T082-round-2-warning-after-390.jpg) | [Race HUD](evidence/T082/hud/T082-round-2-race-after-390.jpg) |
| 844 × 390 | [8 s](evidence/T082/hud/T082-round-2-pickup-after-844.jpg) | [2 s](evidence/T082/hud/T082-round-2-warning-after-844.jpg) | [Race HUD](evidence/T082/hud/T082-round-2-race-after-844.jpg) |

The [HUD check results](evidence/T082/hud/T082-round-2-hud.json) include measured bounds, ring fill and aura visibility across frames.

### Director review

In a phone run, collect Sel Roti and watch the last 2 seconds. Repeat with Less screen shake enabled to check that the countdown and steady outline are easy to read. Finish T082 acceptance before authorizing another ticket.
