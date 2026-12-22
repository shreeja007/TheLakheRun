# T090 — More obstacles after 2,000 m

- **Implementation state** — BUILT AND VERIFIED on staging (see "Supervisor verification" at the end); one unrelated check fails on this machine
- **Director review state** — PENDING
- **Date** — 2026-12-22
- **Ticket** — `tasks/T090_MORE_OBSTACLES_AFTER_2000M.md`

## Summary

T090 is implemented on `staging` under D-049. Starting at 2,100 m, single rows lose two percentage points per 420 m and double rows gain the same share. The transfer reaches six points at 3,360 m, yielding about 12% single and 41% double. Squeeze, sliding-gate and Pulu Kisi weights retain their original values. The original speed, row timing, spacing, event rules, and race course still apply. A different row type can consume a different number of random draws, so the same seed can produce a different downstream layout.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/Difficulty.ts` | Groups the two tuning constants and applies the pure lap-based transfer. |
| `package.json` | Adds `test:late-rows`. |
| `scripts/test-late-rows.mjs` | Checks the exact old values, ramp and cap, untouched weights, and normalization. |
| `scripts/test-late-rows-browser.mjs` | Measures PlayerController timing, generates real seeded sequences, and searches for a legal route through each. |
| `reports/T090_RESULT.md`, `reports/evidence/T090/local-verification.txt` | Records the handoff and local results. |

## Verification commands and results

- `npx --no-install tsc --noEmit` passed.
- `npm run build` passed as a standalone command, with Vite's chunk-size warning. The offline snapshot contains 37 files and 6,355,969 bytes. A repeat inside the PowerShell transcript pipeline failed because esbuild was denied access while resolving `vite.config.ts`. The standalone rerun passed with the same snapshot version `fa679c0723f45042`.
- `npm run test:late-rows` passed 3/3. The first run caught a rounded fixture at 1,842 m. The test now pins the original squeeze weight of `0.21999999999999997`.
- `npm run test:laps` passed 3/3, `npm run test:speed-climb` passed 4/4, and `npm run test:step-ripple` passed 1/1.
- `node --check scripts/test-late-rows.mjs` and `node --check scripts/test-late-rows-browser.mjs` passed.
- `git diff --check` passed. Existing checks received no edits. The browser-based regression suites remain pending.

## Browser and device tests

The supervisor can set `UI_TEST_URL` to the running T090 preview and run `node scripts/test-late-rows-browser.mjs` using headless Chrome. The worker did not launch a preview or Playwright. Browser timing, exclusion counts, the 3,400 m practice run, and physical-device behavior are unverified.

## Evidence

See `reports/evidence/T090/local-verification.txt` for local results. On execution the browser checker prints its measured timings, negative controls, counts by biome and exclusion reason, and per-case results. It writes `reports/evidence/T090/fairness.json`. A no-path failure prints the seed and the row prefix through the failure, including the failed row's contact windows, and exits unsuccessfully.

## Assumptions, defects and blockers

- The 21 m/s baseline samples 512 independent five-row sequences beginning at 2,000 m. It ends before 2,100 m to keep all baseline rows on the original weights. It lands in Temple Hill. The late cases each sample 128 seeds from 3,360 m to below 4,200 m, covering two biome loops. Those cases advance `ObstacleManager.update` at 30 Hz with the game's spacing for 24 or 27.5 m/s and require at least 2,000 checked obstacle rows each.
- The search carries the reachable lane and earliest jump or slide recovery through each sequence. It steps the real `PlayerController` at 240 Hz to measure lane settling in both directions, including a second lane input one tick later. Jump and slide clearance come from measured player bounds and the spawner's obstacle bounds. Rolling pots use their spawn-time forward speed to project the contact interval. Lateral motion and vertical actions can overlap. The search requires a settled lane through each row's contact window and assumes actions recover normally. The controls exercise three walled lanes, an impossibly short two-lane switch, and a too-short jump recovery, plus feasible counterparts for the timing cases.
- Sliding gates, Pulu Kisi crossings and charges with their barricades, and rath, bridge and river events and their reserved corridor slots are outside the collision model. Their slots retain elapsed time, and the checker reports every excluded slot by reason. Pot interactions with those events, including stopping or being smashed, are outside the projected contact model. Ordinary empty slots are counted separately.
- The cases hold pace constant with up-front knowledge of the next row. They do not cover boost transitions over already-spawned rows, reaction or input latency, jump/slide cancels, within-row dodges, low-frame-rate collision sampling, or whether the approach cues are readable on a phone. The check evaluates no-hit routes through the modeled hazards. Bridge and river timing at 27.5 m/s remains an open playtest item.

## Director approvals requested

After the supervisor's browser checks, play from `?start=3400` and through Laps 1–4 on a phone to confirm the increased lane switching feels fair at base and boosted speeds. Review bridge and river timing during that playtest. Any no-path result requires review before changing row time or other design tuning.

## Suggested next ticket

Finish T090 supervisor verification and director acceptance first. No follow-on ticket is proposed before that review.

## Supervisor verification (Claude, 2026-12-22)

This section replaces the "browser acceptance pending" state above.

- **Diff reviewed:** only `src/game/Difficulty.ts` and one `package.json` script. Below 2,100 m the shift is exactly 0.
- `tsc --noEmit` and `npm run build` pass. `test:late-rows` 3/3, `test:speed-climb` 4/4, `test:laps` 3/3, `test:step-ripple` 1/1.
- **Fairness check run and tightened by me** (two small edits to `scripts/test-late-rows-browser.mjs`): skipped rows (gates, charges, events) now still take their time instead of counting as empty road, and two cases were added for the true worst case, a boost starting on rows already spaced at base speed. All five cases find a way through every sequence (2,000 m at 21 and 24.5 m/s; late laps at 24, 27.5, and 27.5 on 24 m rows). Measured lane change 0.36 s (one lane) and 0.40 s (two lanes). Negative controls report "no path". Details: `reports/evidence/T090/fairness.json`.
- **Claude worker audit** (run from the terminal, read-only): **CLEAN**, no blockers. Reply: `reports/evidence/T090/claude-audit.txt`.
- **Full check run: 31 of 32 passed. `environment` FAILS** and is not counted as a pass. Its real limit check (170 draw calls, phone size, all three streets) passed on the T090 build (52, 133, 98). It then fails while loading the desktop views (733 or 1,466 draw calls, or a 20 s timeout). It failed 5 times on the local build and once on the **live site, which does not contain T090**, with the same 733 figure, and it passed on 2026-12-21 on the code that is now live. So the cause is this machine or its browser today, not T090. Cause not yet found.
- Test-run evidence churn was restored or removed; only T086 to T088 and T090 evidence remains.

### Remaining risks
1. No one has played this on a phone (nor T088).
2. Pulu Kisi charge, rath, bridge and river rows are outside the fairness model. The charge meets Tuku about 5 m after the preceding row, which is now two-lane slightly more often (35% to 41%); the audit's hand calculation says it stays dodgeable and is tighter today at 21 m/s (inferred, not tested).
3. Ghat-step, rope and flag obstacle pools hold 6; more two-lane rows could empty them, which leaves a row easier, not harder (inferred).
4. The effect is small: about 6 rows in every 100 at full effect.

**State:** built and verified on `staging`, not committed, not live. Awaiting the owner's play-test and go-ahead.
