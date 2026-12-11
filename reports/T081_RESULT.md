# T081 — implementation result

**Implementation state:** COMPLETE
**Director review state:** Release requested by owner (D-036); nothing left to accept in this ticket
**Date:** 2026-12-11
**Ticket:** `tasks/T081_GO_LIVE_ITEM6_RELEASE.md` (D-036)

## Summary

T075 item 6 (slow-load rath stutter fix) is live. `master` was fast-forwarded af56556 → d61816b and pushed. Vercel published it to https://thelakherun.vercel.app/ about 55 s after the push. All 7 T075 items are now live.

## Changed files / assets

- **Git:**
  - commit d61816b on staging: D-036 + D-037, this ticket, task index, T075 status, phone-check notes in LOG.md, AI idea check (inbox + PARKING.md). Code = 3222647 (T075 item 6), unchanged since it was tested.
  - local tag `live-before-t081` on af56556 (not pushed), for rollback
  - `git push origin staging master`: `af56556..d61816b master`, `3222647..d61816b staging`
- **Not committed:** `.claude/` (local app settings only).

## Verification commands and results

- **Code:** the same source passed `npx tsc --noEmit`, `npm run build` and 25/25 suites headless on 2026-12-11 (`reports/T075_RESULT.md`). No source, script or server file changed since 3222647 (`git status` clean for those paths).
- **Build before release:** `npm run build` PASS; offline snapshot 37 files, 6,344,646 B (same as the T075 run).
- **Before the push:** `git fetch` found staging 0 behind origin; `git merge-base --is-ancestor master staging`: true.
- **Live build:**
  - live `offline-build.json` went from 1b1cc1426011dcd0 to ad72bad1962e10b7 (37 files)
  - same file list as the local build, apart from the main JS name
  - live `main-BtrIzDru.js` and local `main-B_9D-y5v.js` are the same size (2,542,268 B); both contain the item 6 code (`pendingModel`)
  - total bytes differ by 388 B (local CRLF line endings in index.html, as in T080)
  - live `sw.js` parses and equals the local one apart from cache version and JS name
- **Friend Race:** `/race/health` → 404, so the Friend Race button stays hidden.

## Browser and device tests

- **Headless Chrome (Playwright, 390 × 844 phone emulation, Windows), live URL:** new JS loaded; game ready after ~8.9 s; offline copy (service worker) registered and active; only console error = the expected `/race/health` 404.
- **Claude desktop app's built-in browser, live URL:** new JS loaded; Home shows Play / How to play / Bazaar; first-run tutorial shown (fresh profile), Skip → state RUNNING and distance increased (7.5 → 10.7 m). The pane was in the background, so frame rate there means nothing.
  - In this browser the offline copy did NOT register ("An unknown error occurred when fetching the script"), and Home said "Offline play isn't available here". The same live `sw.js` registers fine in headless Chrome, so this looks specific to the app's built-in browser, not the release. Not proven on a phone.
- **Not tested:** any phone after this release, iPhone/Safari, a slow real network.

## Assumptions, defects and blockers

- **Returning players** keep the previous build on their first visit after the release; the new one is used after they close all game tabs and reopen (offline-copy design).
- **Open:** one white screen at start on the owner's Android phone (2026-12-11, before this release). Cause unknown; owner asked: reload needed? Chrome or chat-app link? first visit after the menu release? Known code facts: the page stays white until `main-*.css` (37 KB) arrives, and there is no error/reload screen if loading fails.
- **Rollback:** Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. No force-push.

## Director approvals requested

- None for this release. Optional: answer the three white-screen questions.

## Suggested next ticket

- If the white screen happens again: a small ticket to show the dark loading screen at once (CSS not render-blocking) and add a "tap to reload" screen when loading fails.
- Fresh-player test (3–5 people who never played) before any difficulty change or Smart Lakhey (parked).
