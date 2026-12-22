# T094 — implementation result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-22  
**Ticket:** `tasks/T094_PULU_KISI_FLY_AND_CATCH.md`

## Summary

`FLY_SIDE` runs for 3.6 s. Tuku tumbles to a roughly 4 m apex above standing height, travels 3.4 m back and lands at x = ±2.6 m at 1.65 s. The camera stays behind Tuku and settles 2.2 m toward the street center, 2.8 m high and 4.8 m behind the landing. Lakhey runs ahead during the flight, turns by 1.4 s and waits 2 m ahead and 0.6 m inward from the landing. He walks in from 2.20 s and scoops from 2.85 s, finishing 0.65 m ahead of Tuku. Tuku faces the camera while seated and turns three-quarter during the lift. Retry restores Lakhey's yaw to zero. The hit and landing sounds play at their original beats, with one roar and celebration at lift start.

The three other Pulu styles, regular catch and river sweep retain their 2.6 s timelines. Game Over text, art, dependencies and the separate T090 difficulty work retain their existing content.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/GameManager.ts`, `src/runner/PuluSideCatch.ts` | Sideways sequence timing and sound/FX cues. |
| `src/runner/PlayerController.ts`, `src/runner/GuardianController.ts` | Flight, seated pose, approach, shared scoop poses and sideways camera. |
| `scripts/test-pulu-catch.mjs`, `package.json` | 390×844 regression check and npm entry. Revision 1 refreshes the PlayCanvas camera matrix between synchronous steps and checks Lakhey's stationary wait, head visibility, clearance, camera position behind Tuku and retry yaw. |
| `scripts/test-pulu-knock.mjs` | Raised the frame cap from 180 to 240. Bounds and assertions retain their existing values. |
| `reports/T094_RESULT.md` | Ticket handoff and verification record. |

## Verification commands and results

- `npx --no-install tsc --noEmit` passed.
- `npm run build` failed because the sandbox denied esbuild access to a parent directory while loading the Vite config. `npm run build -- --configLoader runner` then exposed the config's dependency on `__dirname`.
- With `$env:NODE_OPTIONS='--import=data:text/javascript,globalThis.__dirname%3Dprocess.cwd()'`, `npm run build -- --configLoader runner` passed. Vite reported a chunk larger than 500 kB. The offline snapshot contains 37 files and 6,358,766 bytes.
- `node --check scripts/test-pulu-catch.mjs` and `node --check scripts/test-pulu-knock.mjs` passed.
- `git diff --check -- src/game/GameManager.ts src/runner/GuardianController.ts src/runner/PlayerController.ts` passed.

## Browser and device tests

Revision 1 browser runs and physical-device checks are pending. The supervisor's first-build run showed Tuku on screen where the scripted projection reported him out of frame. PlayCanvas normally invalidates the view matrix on prerender, which the synchronous test loop skips.

## Evidence

Against the supervisor's running preview, set `UI_TEST_URL` and set `EVIDENCE_DIR` to `reports/evidence/T094`. Run `npm run test:pulu-catch` for the three lane starts and four 390×844 stills at 0.9, 2.0, 2.6 and 3.5 s. Run `npm run test:pulu-knock`, `npm run test:characters` and `npm run test:character-polish` for the related regressions. The existing stills show the first build. Revision 1 stills and review are pending.

## Assumptions, defects and blockers

The camera uses a fixed point inside the street for the landing and lift. The new check measures projected roots and heads. Visual review still needs to confirm the silhouettes stay clear, especially during the approach, and that the scoop looks soft on a phone.

## Director approvals requested

Play a sideways Pulu hit on a phone and confirm the landing, wait, approach and lift feel right.

## Suggested next ticket

Complete T094 browser and phone acceptance before opening another ticket.

## Supervisor verification (2026-12-22, replaces the "pending" browser notes above)

- `scripts/test-pulu-catch.mjs` failed on the live (old) build (2.6 s) and passes on the final build: lanes -1, 0, +1 at 390x844, 3.62 s, 4.00 m apex, landing at 1.63 s; the other three Pulu styles still take 2.6 s.
- Watched a real charging-elephant hit frame by frame (lanes -1, 0, +1 across the builds): the elephant leaves the view, no page errors.
- First build rejected: the camera swung round to face the houses and Lakhey was off screen during the wait (ticket Revision 1).
- Fixed by the supervisor after Revision 1: the distance meter read negative while Lakhey stood ahead of Tuku (2 lines in `GuardianController.ts`, plus one assertion in the new check; it failed first).
- Full run of 34 checks: 33 passed; `test:delivery` failed on load time (3128 ms, then 2536 ms, limit 2500) and passed twice on a quiet machine (2288 and 2039 ms). The run included the uncommitted T090 changes. Screenshots that the run rewrote in older ticket folders were restored.
- Final pictures: `reports/evidence/T094/` (scripted run, no elephant).
- Not verified: a real phone and the owner's play test.
- Seen, left as is: at the end Tuku is held directly in front of Lakhey and hides most of the mask. In the first moments Lakhey runs through the bottom of the picture.
- Not committed, not pushed, not live.

