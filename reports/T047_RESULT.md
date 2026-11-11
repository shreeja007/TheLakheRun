# T047 — Review fixes for T041–T046 and one staging branch

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-11  
**Ticket:** `tasks/T047_REVIEW_FIXES_AND_STAGING.md`

## Summary

Review of the six branches built over 2026-11-07/08 (T041 obstacle clarity, T042/T043 friend races and rival ghost, T044 escape race, T045 sensory juice, T046 power-ups). They form one straight chain, and every test suite passed. The review found four race-fairness and security bugs, a feature that cannot work on Vercel, cultural wording, and a warm-up gap. All are fixed on the new `staging` branch. `master` is untouched.

| # | Problem found | Fix |
|---|---|---|
| 1 | The test-only `test_time_warp` command was live in the real race server: one message could set a player's distance and win | Ignored unless the server process starts with `RACE_TEST_HOOKS=1`; values bounded |
| 2 | The server accepted "I crossed the finish" at any distance | A finish counts only at the course distance (the client reports exactly 1,120 m) |
| 3 | Photo finishes were decided by network arrival time: the client sent `performance.now()` (time since page load), which the server rejected and replaced with its receive time | Clients send race time from their fixed 120 Hz race clock (ms since the start); the server accepts it only within 1.5 s earlier to 0.25 s later than its own receive time |
| 4 | `?race_ws=` in a link could point the game at any server | Development builds only |
| 5 | Vercel cannot run the race server, so "Race a friend" would always fail there | The button appears only where a race server answers `/race/health` (Vercel returns 404, so it is hidden there) |
| 6 | T046 wording: "Prasad shield", "Sacred Blessing", feast "offering" to Lakhey, plus unsourced cultural claims in its report | Everyday-food wording ("Sel Roti shield", "Samay Baji snack"); review note added to `reports/T046_RESULT.md`; mechanics unchanged |
| 7 | Power-ups missing from the start-up shader warm-up | `BlessingsRoot` added |

**Not changed (owner decisions):**
- How often the phone vibrates (every landing and every close Lakhey footstep since T045).
- Whether the Sel Roti shield should also block the second edge bump.
- Older "sacred" names from earlier accepted work (for example "Sacred River Causeway").

## Changed files

| Path | Why changed |
|---|---|
| `server/race-server.mjs` | Fixes 1–3 (`allowTestHooks`, `raceDistance` options) |
| `server/index.mjs`, `scripts/race-plugin.mjs` | `/race/health` endpoint |
| `src/multiplayer/RaceClient.ts`, `src/multiplayer/FriendRace.ts`, `index.html` | Fixes 4–5 (button starts hidden) |
| `src/game/GameManager.ts` | Race clock for finish time; wording |
| `src/main.ts` | Warm-up; comment |
| `src/ui/RunFeedback.ts`, `index.html`, `src/runner/PlayerController.ts`, `src/world/BlessingManager.ts`, `src/audio/SoundManager.ts`, `src/fx/ParticleFxManager.ts`, `src/game/Haptics.ts` | Wording (visible text and comments) |
| `scripts/test-race-server.mjs` | Three new tests; finish tests use a short test course |
| `scripts/test-blessings.mjs`, `scripts/test-escape-race.mjs` | New wording; note that the escape test needs `RACE_TEST_HOOKS=1` |
| `reports/T046_RESULT.md`, `tasks/T047_*.md`, `tasks/00_TASK_INDEX.md`, `reports/T047_RESULT.md` | Tracking |

## Verification

- `npx tsc --noEmit -p .`: PASS. `npm run build`: PASS; 33 offline files, 7,390,158 bytes.
- `npm run test:race:server`: **20/20**, including the new tests:
  - a short finish claim doesn't count
  - `test_time_warp` is ignored without hooks
  - photo finish follows client race clocks, not arrival order
- `npm run test:race:hosting`: 3/3.
- Against `RACE_TEST_HOOKS=1 vite preview` on port 4190, all pass:
  - `test:ui` (18 checks)
  - `test:movement`, `test:obstacles`, `test:settings`, `test:street`
  - `test:race`, `test:ghost`
  - `test:escape` (10 checks), `test:sensory` (5), `test:blessings` (6)
  - `test-polish.mjs`
- `curl /race/health`: local race server `{"ok":true,...}`; `https://thelakherun.vercel.app/race/health`: 404, so the button stays hidden there.
- T038 frame probe (Intel GPU, 1,500 m):
  - 0 road rebuilds; draw calls 84–144.
  - Median frame 2.4–2.9 ms.
  - One frame of 21.6 ms and one of 33.6 ms (one per run), both at 54.5 m, where the first power-up is picked up. The pickup's effects and sounds each time under 0.5 ms; that frame's game update took 5.1 ms, probably first-time code compilation. It happens once per session. **Not fixed.**

## Browser and device tests

- Tested: Windows, headless Chrome 157.
- Not tested: phones; a real two-phone race after these fixes.

## Director approvals requested

1. Two-phone friend race on your Wi-Fi (see `docs/MULTIPLAYER_LOCAL.md`): do finishes and photo finishes feel right?
2. Vibration frequency and shield vs. edge bump, as listed above.
3. Where to host the race server if friend races should work online; Vercel can't.

## Suggested next ticket

Phone check of `staging`, then T047 acceptance; online race hosting if wanted. Not started.
