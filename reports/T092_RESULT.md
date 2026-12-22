# T092 — Pulu Kisi knock stays on the road

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-22  
**Ticket:** `tasks/T092_PULU_KNOCK_STAYS_ON_THE_ROAD.md`

## Summary

Pulu Kisi knocks Tuku inward from either outer lane. Hits within 0.5 m of the centre use the existing target-lane direction. The cartwheel lands at x = ±2.6 m and the camera settles 3.6 m back from the landing point along x. The other three styles cap the camera at ±3.0 m during the knock. Height, spin, timing, backward travel, audio, the shared Lakhey scoop, and the river sweep retain their existing code.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/GameManager.ts` | Aim inward on Pulu hits more than 0.5 m from the centre. |
| `src/runner/PlayerController.ts` | Interpolate to the street landing point and limit the other three knock cameras before the scoop. |
| `src/main.ts` | Show “Pulu Kisi bumped you across the street.” after the cartwheel. |
| `scripts/test-characters.mjs` | The old landing-x assertion encoded the bug by requiring \|x\| > 3.5 m. The replacement requires 2.4 m ≤ \|x\| ≤ 2.9 m. Only that assertion and its message changed. |
| `scripts/test-pulu-knock.mjs` | Drive the real game at 60 fixed steps per second and check player and camera x for four styles across three lanes and two outward lane changes. |
| `package.json` | Register `test:pulu-knock` alongside the existing scripts. |
| `reports/T092_RESULT.md` | Record implementation and verification status. |

## Verification commands and results

- `npx tsc --noEmit` passed with exit code 0.
- `npm run build` passed with exit code 0. Vite transformed 1,300 modules and emitted its chunk-size warning for chunks exceeding 500 kB after minification.
- `node --check scripts/test-pulu-knock.mjs` and `node --check scripts/test-characters.mjs` passed with exit code 0.
- `git diff --check` passed with exit code 0. Git printed line-ending notices for files already modified before T092.

## Browser and device tests

The supervisor will run `npm run test:pulu-knock` and the existing suite, including `npm run test:characters`, against a preview set via `UI_TEST_URL`. Browser runs on the baseline and fixed build, physical-device playtesting, and the after screenshots are pending.

## Evidence

- The existing [before screenshot](evidence/T092/before_sheet.jpg) and [before measurements](evidence/T092/before_numbers.txt) document the original left-lane landing at x = −6.60 m. That exceeds the new check’s 2.9 m bound. The baseline failure is expected from those values and awaits confirmation by running the check.
- The regression check reports the lane, clash style, frame, progress, player x and camera x for the first violating sample in each failing case.

## Assumptions, defects and blockers

- The scripted catch starts at 100 m on the street, with the camera placed by the normal `teleportZ` method. The two mid-change cases then represent x = ±0.4 m with the target lane on the same side.
- In the three scoop styles, the ±3.05 m camera test applies through the knock phase. The full sequence, including the scoop, must keep camera x at or above −3.1 m. The scripted position checks still need a visual check of the framing around the façades.

## Director approvals requested

Play a Pulu Kisi hit in the leftmost lane and confirm the cartwheel stays on the street and the camera keeps Tuku in view. Acceptance remains pending.

## Suggested next ticket

Finish T092 browser verification and director playtesting before starting another ticket.

## Supervisor verification (Claude, 2026-12-22)

- Diff read: 14 lines added, 8 removed in `src/`, only what the ticket lists.
- `scripts/test-pulu-knock.mjs` passes on the fixed build and fails on the old live code (`evidence/T092/check_fails_on_old_code.txt`).
- Real elephant hits (charge in all three lanes, crossing in both outer lanes): Tuku stays within 2.6 m of the middle (`evidence/T092/real_hits_after_sheet.jpg`).
- The camera cut into Lakhey's scoop was already there; it went from 3.4-4.75 m sideways to 2.1-2.75 m.
- The ordinary Lakhey catch was checked on street, river and hill: not behind any wall. On the bridge a red post can cross the view (unchanged by this ticket).
- All 33 checks: 30 passed, 3 failed (`evidence/T092/local-verification.txt`). None of the 3 is caused by T092.
- Not verified: a real phone, and the owner's play test.
- Left out on purpose: looking for an obstacle-free landing spot (visual only).

![before and after, left lane](evidence/T092/before_after_left_lane.jpg)
