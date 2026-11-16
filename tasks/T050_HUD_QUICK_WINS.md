# T050 — HUD and state quick wins (T049 P-01, P-09, P-10, P-12, P-13, P-15)

**State:** AUTHORIZED 2026-11-16 by the Game Director ("Yes, start ticket 1").
**Base:** current branch (staging + T048 + T049). Do not switch branches, commit or push.
**Source:** `reports/T049_POLISH_AUDIT.md` (read the six findings and their evidence first).

## Rules

- Read `AGENTS.md` first. Change only what these six findings need: `index.html`, `src/ui/*`, `src/main.ts`, `src/game/GameManager.ts`, `src/runner/PlayerController.ts` (P-09 only), `src/multiplayer/FriendRace.ts` (P-10 copy only), a new `scripts/test-hud.mjs`, a `test:hud` entry in `package.json`, `reports/T050_RESULT.md`, `reports/evidence/T050/`, and the T050 row in `tasks/00_TASK_INDEX.md`.
- Do **not** change scoring rules, distances, speeds, hitboxes, race rules or server code, art, audio, or what the tutorial/home screen contains (that is a later ticket).
- No new dependencies, no network. Keep the existing visual style (fonts, colours, panel look).

## Fixes

1. **P-01 Distance always readable.** The distance never truncates or shrinks to an ellipsis, whatever badges are showing (shield badge, coins, `2x` multiplier, sound button). Give distance a non-shrinking minimum width and move or shorten the shield badge (e.g. its own small row, or an icon plus short label). Nothing in the top HUD may overlap.
2. **P-09 One distance after a catch.** When the run ends, the top HUD distance freezes at the contact distance, so HUD, results card and saved best show the **same** number (same rounding). The catch animation may keep moving; the number may not.
3. **P-10 Race copy.** Entry, lobby and results text describe the race as it actually works: first to the finish line (use the existing distance constant, don't hard-code 1,120) and what happens if Lakhey catches you early. Read the race code to get this right; don't invent rules.
4. **P-12 Short landscape dialogs.** At 844×390 and 667×375 the settings **Done** button and the race-error **Back to solo** button are fully visible without scrolling (e.g. a sticky footer). Portrait layouts stay as they are.
5. **P-13 Results controls.** On the results / game-over screen, Tease is hidden (not just ignored), and exactly **one** retry/play action is visible. Tease comes back on the next run.
6. **P-15 Debug label.** The debug HUD value currently labelled "Tris" shows draw calls; label it "Draws". Don't add a triangle counter.

## Tests: new `scripts/test-hud.mjs` (must pass)

Run at 390×844 (touch), 844×390 (touch), 667×375 (touch) and 1280×800:

| Case | Setup | Expected |
|---|---|---|
| A | Shield active + `2x` + coins 999, distance forced to 6, 1,234 and 12,345 m | Distance text is the full number (no `…`, `scrollWidth <= clientWidth`); no two top-HUD element boxes overlap; all inside the viewport |
| B | Normal run ending in a catch, then wait 1.5 s | HUD distance == results distance == saved best |
| C | Results screen | Tease not visible; exactly one visible retry/play button |
| D | Retry after C | Tease visible again in the new run |
| E | Settings open at 844×390 and 667×375 | Done button box fully inside the viewport, without scrolling |
| F | Race entry with no server, after Create fails, at 844×390 | Back to solo fully inside the viewport |
| G | Race lobby text | Contains the finish distance from the code constant; does not contain "Farthest distance wins" |
| H | `/?debug=1` | Label reads "Draws" |

Save one before and one after screenshot per fix at 390×844 (JPEG, quality ~70). Evidence total under **3 MB**. No regression-suite screenshots in the evidence folder.

## Done means

1. `npm run build` passes.
2. Against a preview on 127.0.0.1:4190 (or Vite's preview API fallback as in T048/T049): `test:hud`, `test:ui`, `test:movement`, `test:obstacles`, `test:settings`, `test:sensory`, `test:blessings`, `test:race`, `test:escape`, and `node scripts/test-polish.mjs` run from inside `reports/evidence/T050/` so it doesn't overwrite T034 evidence. Say exactly which ones you could not run; never claim an unrun suite passed.
3. `reports/T050_RESULT.md` from `reports/REPORT_TEMPLATE.md`; T050 row in `tasks/00_TASK_INDEX.md` set to REVIEW.
4. Final message under 150 words: files changed, test results with counts, anything not run or not verified. No code.
