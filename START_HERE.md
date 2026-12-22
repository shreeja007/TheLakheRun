# START HERE
> Every AI: read this file, DECISIONS.md and the end of LOG.md before doing anything.
> Also obey `AGENTS.md` (one authorized ticket at a time, report in `reports/TXXX_RESULT.md`).
> Two laptops work on this project. Always `git pull` on **staging** first; commit + push before switching laptops.
> Branches: **master** = live site (owner-accepted only), **staging** = all work. No other long-lived branches.

## Goal
Release a short, replayable, stylized 3D browser runner for desktop and mobile. Tuku runs through an Indra Jatra-inspired Kathmandu street in a nonviolent chase with Lakhey. Done means a fun, tested web release with owner acceptance and cleared asset rights and provenance.

## Current phase
Polish from real-player feedback is nearly done.

## Where we are now
- Live on Vercel at https://thelakherun.vercel.app/ from master `1bb57bb` (T093, D-051, 2026-12-22). Includes T092 (a Pulu Kisi hit throws Tuku across the street, not into the houses; not yet play-tested by the owner), T079 menus, all seven T075 items, T077, T082–T084, T086 (Tuku step ripple), T087 (laps after 2,000 m: LAP banners, three lamp palettes, +500 points per lap, `?start=<metres>` practice start that saves nothing) and T088 (gentle speed climb: from 2,100 m the base speed gains 1 m/s per 420 m, capped at 24 m/s from 3,360 m; row timing, hazards and coins unchanged).
- Friend Race stays hidden live because there is no race server. Rollback tags from `live-before-t076` through `live-before-t093` are local only.
- Staging is pushed to GitHub and holds all released work. T090 is uncommitted and exists only on the laptop where it was built.
- On 2026-12-19, fresh players got shields too often. T082 cuts shield frequency roughly in half and makes each pickup last 8 s or one hit, with an “8 s” countdown under Sound.
- Players tried to jump Pulu Kisi. T083 makes it 1.3× bigger and says “Dodge!” T084 makes river falls carry Tuku downstream from every lane. All three fixes are live.
- All 30 checks passed on 2026-12-21 (the 28 of 2026-12-20, plus `test:speed-climb` and `scripts/test-speed-climb-browser.mjs`; `test:movement` now expects 23.14 m/s at 3,000 m and 24 m/s at 3,400 m). Timing checks (ui, settings, hazard clarity case G, delivery, escape) can fail while the machine is busy, for example with game tabs open in the in-app browser; re-run them alone before calling a failure real.
- On 2026-12-11, the owner checked the live site on Android. Menus looked good and play was smooth after loading. Lakhey’s Domain is final (D-037). One white screen appeared at startup and the cause is unknown.
- Owner accepted T086 (D-044) and T087 (D-046) on 2026-12-20, and T082–T084 (D-038–D-040, 2026-12-19), T079 (D-035), T077 (D-029), T073 (D-026) and T001–T034 (D-016).

## Next step (only ONE)
- Owner plays Lap 1 to Lap 4 of the live game on a phone (`?start=2090` or `?start=3400` jumps there and saves nothing) and says whether the T088 speed climb feels fair. It went live on 2026-12-21 after a clean Claude audit instead of a play-test first (D-048), so this check is still open, mainly boosted speed (up to about 27.5 m/s), the bridge's 8 m jump/slide gap (about 0.29 s) and the bigger Tuku lean.
- T090 (more two-lane rows after 2,100 m, +2 points per lap, capped +6) is built and verified on one laptop only (D-049; code and report uncommitted there), NOT live. Play it with T088 (`?start=3400`); it goes live only when the owner says so. Open: `test:environment` fails on this laptop since 2026-12-22 (also against the live site, so not caused by T090). The pending real-phone check of the live shield timer, bigger Pulu Kisi, river fall, step ripple and laps is still open.
- Then the parked CrazyGames Basic Launch fits (see `PARKING.md`, 2026-12-11).

## Open questions
- For the 2026-12-11 white screen, was a reload needed? Was it Chrome or a chat-app link? Was it the first visit after a release?
- Did fresh players notice the Samay Baji platter? See the parked offering idea in `inbox/done/2026-12-14_claude_idea-offering-to-lakhey.md`.
- Leaving Lakhey’s Domain sets Friend Race hearts to 0 (`src/game/GameManager.ts`, around line 1067). The issue is open and has yet to be parked. Friend Race is hidden live.
- Older items include QA-09, QA-06/07 and `docs/13_OPEN_QUESTIONS.md`.

## Important files
- `docs/10_DECISIONS.md` (D-001–D-041) and `tasks/00_TASK_INDEX.md` (through T085).
- `reports/T085_RESULT.md`, `reports/T082_RESULT.md` and `reports/T083_RESULT.md`.
- `docs/RELEASE_CHECKLIST.md` and `docs/14_UI_DESIGN_SYSTEM.md`.
- `src/game/BlessingTuning.ts` holds shield numbers.
- `10_USER_SIMULATION_AND_PROBLEMS.md` covers simulated players.
- `docs/00_PROJECT_STATUS.md` is stale after 2026-11-18.

Last synced: 2026-12-20 by claude (written by Codex)
