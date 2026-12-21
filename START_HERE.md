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
- Live on Vercel at https://thelakherun.vercel.app/ from master `061fa8e` (T089, D-046, 2026-12-20). Includes T079 menus, all seven T075 items, T077, T082–T084, T086 (Tuku step ripple) and T087 (laps after 2,000 m: LAP banners, three lamp palettes, +500 points per lap, `?start=<metres>` practice start that saves nothing).
- Friend Race stays hidden live because there is no race server. Rollback tags from `live-before-t076` through `live-before-t089` are local only.
- Staging contains all work and is pushed to GitHub.
- On 2026-12-19, fresh players got shields too often. T082 cuts shield frequency roughly in half and makes each pickup last 8 s or one hit, with an “8 s” countdown under Sound.
- Players tried to jump Pulu Kisi. T083 makes it 1.3× bigger and says “Dodge!” T084 makes river falls carry Tuku downstream from every lane. All three fixes are live.
- All 28 checks passed on 2026-12-20 (the 25 of 2026-12-19, plus `test:step-ripple`, `test:laps` and `scripts/test-laps-browser.mjs`). Timing checks (ui, settings, hazard clarity case G, delivery, escape) can fail while the machine is busy, for example with game tabs open in the in-app browser; re-run them alone before calling a failure real.
- On 2026-12-11, the owner checked the live site on Android. Menus looked good and play was smooth after loading. Lakhey’s Domain is final (D-037). One white screen appeared at startup and the cause is unknown.
- Owner accepted T086 (D-044) and T087 (D-046) on 2026-12-20, and T082–T084 (D-038–D-040, 2026-12-19), T079 (D-035), T077 (D-029), T073 (D-026) and T001–T034 (D-016).

## Next step (only ONE)
- Build T088 (`tasks/T088_GENTLE_SPEED_CLIMB_AFTER_2000M.md`: base speed +1 m/s per 420 m after 2,100 m, capped at +3, no new hazards). Its design was approved on 2026-12-20 (D-045) and T087 is now accepted and live (D-046), so it can be built on staging by Codex. It ships only after the owner plays it and says so. Check visibility and collisions at the stacked top speed (about 24.5 rising to about 27.5 m/s).
- Verdict and research for the laps work: `inbox/2026-12-20_claude_idea-step-ripple-and-post-2000m.md`. The pending real-phone check of the live shield timer, bigger Pulu Kisi, river fall, step ripple and laps is still open.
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
