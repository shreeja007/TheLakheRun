# T048 — Swipe chaining (M8) and one bounce per footstep (M10)

**State:** AUTHORIZED 2026-11-16 by the Game Director (direct instruction: "Swipe + bounce fixes").
**Base:** branch `staging` (T047). Work on the current branch; do not switch branches, commit or push.
**Source:** `reports/T035_RESULT.md`, items M8 and M10.

## Rules

- Read `AGENTS.md` first. Touch only the files this ticket needs: `src/input/InputManager.ts`, `src/runner/PlayerController.ts`, whichever file holds the running camera bob, `scripts/test-movement.mjs`, `reports/T048_RESULT.md`, `reports/evidence/T048/`, and the T048 row in `tasks/00_TASK_INDEX.md`.
- No new dependencies, no network, never open `.env` or anything under `server/` secrets.
- Do not change jump/slide/lane timing, hitboxes, difficulty, Lakhey (`GuardianController.ts`) or any other gameplay rule.

## 1. M8 — chain swipes without lifting the finger

Today `swipeConsumed` allows one swipe per finger press.

Build this:
- After a swipe is recognized, re-anchor the swipe start to the current pointer position and keep tracking the same press.
- The next swipe in that press is recognized only if its direction **differs** from the previous swipe in that press (left→up, up→right, down→left etc.). A long drag in one direction still gives exactly **one** action. (Reason: repeated same-direction lane changes from one long drag would cause edge bumps, and a second edge bump ends the run.)
- Keep the 30 px threshold, the tap rule and the existing horizontal-vs-vertical choice. Pointer up / cancel resets everything as today.
- A tap must still not fire after any swipe in that press.

## 2. M10 — one running bounce per footstep

`PlayerController.ts` lines ~710 and ~715 use `|sin(strideTime·2)|`, and the T035 audit says the running camera bob does the same. Verify how many footsteps happen per stride cycle in the leg animation, then make the body bounce and the camera bob peak **once per footstep** (low point at foot contact if the code makes that easy). Keep the bounce height the same. Leave `GuardianController.ts` alone.

## Tests (add to `scripts/test-movement.mjs`; must pass)

| Case | Input (pointer events on the canvas, one press, no pointerup until the end) | Expected |
|---|---|---|
| A | move 40 px left, then 40 px up from there | exactly LEFT then JUMP |
| B | move 40 px left, then 40 px right, then 40 px down | LEFT, RIGHT, SLIDE |
| C | one 150 px drag left | exactly one LEFT (lane changes by 1) |
| D | move 40 px left, then 40 px further left | exactly one LEFT |
| E | press and release with < 15 px movement in < 350 ms | same as before (tap behaviour unchanged) |
| F | press, swipe left, release, press again, swipe left | two LEFTs |
| G | sample Tuku's bounce over one full leg stride cycle while running | number of bounce peaks == number of footsteps in that cycle (expected 2); same for camera bob |

All existing cases in every suite must keep passing.

## Done means

1. `npm run build` passes.
2. Run against a preview (`npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` in the background, `UI_TEST_URL=http://127.0.0.1:4190`): `test:movement`, `test:ui`, `test:obstacles`, `test:settings`, `test:sensory`, `test:blessings`, `node scripts/test-polish.mjs`. If the sandbox stops you starting the preview or the browser, say exactly which commands you could not run — do not claim they passed.
3. `reports/T048_RESULT.md` written from `reports/REPORT_TEMPLATE.md`, with before/after numbers for case G, and the T048 row in `tasks/00_TASK_INDEX.md` set to REVIEW.
4. Final message under 150 words: files changed, test results with counts, anything not run or not verified. No code.

## Open question for the director (do not decide)

Should a same-direction second swipe in one press (e.g. two lane changes left without lifting) be allowed later? This ticket says no.
