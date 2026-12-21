# T089 — Release T086 + T087 to the live site: result

**Ticket:** `tasks/T089_GO_LIVE_T086_T087_RELEASE.md` (D-046) · **Date:** 2026-12-20 · **By:** Claude (Sonnet 5.5), no worker for the release itself

## Summary
T086 (Tuku step ripple) and T087 (laps after 2,000 m: LAP banners from 2,100 m, three lamp palettes, +500 points per lap, "Guardian Legend · Lap n", `?start=` practice start) are live at https://thelakherun.vercel.app/. `master` was fast-forwarded 295188e -> 061fa8e and pushed with `staging`. No force-push. T088 (speed climb) is not part of it.

## What changed
- commit 061fa8e on staging: T086 + T087 code, tests, tickets, reports, evidence, D-042..D-046, brain files (49 files; `.claude/` left out).
- local tag `live-before-t089` on 295188e (not pushed), for rollback.
- `git push origin staging master`: `295188e..061fa8e master`, `ee7ed3c..061fa8e staging`.
- No code change in this ticket.

## Verification
- **Before the push:** `git fetch`; origin/master = master = 295188e; origin/staging = staging = ee7ed3c; `git merge-base --is-ancestor master staging`: true. The 28 checks and the screenshots were done on this exact source (tsc OK; local build main JS `main-BZbuJKvJ.js` 2,552,468 B).
- **Live build:** `offline-build.json` went from 600aabac79fee4ac to 537013e0f29d22dd (37 files, same file list). Live main JS is `main-DFsNLeNT.js`, 2,552,468 B = the same size as the local build, and byte-identical to it once the embedded race `buildId` string is masked (that string differs because the local working copy has Windows line endings; Friend Race is hidden live, so it has no effect). It contains `Guardian Legend`, `hud-practice`, `modal-lap-rank` and the step-ripple code. The CSS file name is identical.
- `sw.js` -> 200 and parses. `index.html`, `manifest.webmanifest` -> 200. `/race/health` -> 404, so Friend Race stays hidden.
- **Live play (Chrome via Playwright, 390 x 844, software rendering):** Home has no "Race a friend" button; first Play click opens the controls tutorial (existing first-visit behaviour); with the tutorial seen, a normal run reaches RUNNING and counts distance, no Practice tag; `/?start=2090` shows the Practice tag, the "LAP 1" banner at 2,100 m, localStorage unchanged before and after; no page errors in any of the three runs.

## Not tested
Real phone on the live site; real players. Players with the old offline copy get the new version after a reload. The live `?start=` practice start works for anyone who adds it to the address; it only changes their own page and saves nothing.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. No force-push. Old live commit = tag `live-before-t089` (295188e).
