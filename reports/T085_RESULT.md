# T085 — Release T082-T084 to the live site: result

**Ticket:** `tasks/T085_GO_LIVE_T082_T084_RELEASE.md` (D-041) · **Date:** 2026-12-19 · **By:** Claude (Opus 5.5), no worker

## Summary
T082 (shield 8 s + fewer shields + countdown under Sound), T083 (bigger Pulu Kisi, "Dodge!") and T084 (river current downstream) are live.
`master` was fast-forwarded d61816b -> 295188e and pushed. Vercel published it to https://thelakherun.vercel.app/ about 30 s after the push.

## What changed
- commit 5b72f2b on staging: T082-T084 code, tests, tickets, reports, evidence, D-038..D-040
- commit 295188e on staging: release prep (this ticket, D-041, task index, LOG)
- local tag `live-before-t085` on d61816b (not pushed), for rollback
- `git push origin staging master`: `d61816b..295188e master`, `5e146a1..295188e staging`
- No code change in this ticket.

## Verification
- **Before the push:** `git fetch`; origin/master = master = d61816b; `git merge-base --is-ancestor master staging`: true.
- **Live build:** `offline-build.json` went from ad72bad1962e10b7 to 600aabac79fee4ac. Live `main-dVg2Z0Cm.js` = 2,543,551 B, the same size as the local build;
  it contains `pickupShieldSeconds:8`, `starterShieldSeconds:15`, `shieldChance:.3`, "Dodge! Pulu Kisi charges" and `hud-shield-seconds`.
- `sw.js` -> 200. `/race/health` -> 404, so the Friend Race button stays hidden (checked: no "Race a friend" on the live Home).
- **Claude desktop app's built-in browser, live URL:** new JS loaded; How to play says "Blocks one crash for 8 seconds"; Play -> RUNNING, distance counting.
  Console: the expected `/race/health` 404 and "unknown error when fetching the script" = the known app-browser-only offline-copy failure (T081); live `sw.js` itself is fine.
- Code checks for this build were done in T082-T084: tsc + build OK, 24/24 suites (hazard-clarity + escape pass alone).
- Correction (after release): the usual set is 25 checks; `scripts/capture-anime-look.mjs` had been skipped. Run after release on the same build: PASS (44 records, 0 errors) = **25/25**.

## Not tested
Real phone (Android/iPhone/Safari) on the live site; real players after release. Players with the old offline copy get the new version after a reload.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. No force-push. Old live commit = tag `live-before-t085` (d61816b).
