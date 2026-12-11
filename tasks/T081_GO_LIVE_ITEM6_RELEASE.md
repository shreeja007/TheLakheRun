# T081 — Go live: release T075 item 6 (slow-load rath stutter fix)

**Status:** DONE 2026-12-11: live site = master d61816b, verified (see `reports/T081_RESULT.md`)
**Milestone:** Release
**Branch:** `master` (fast-forward from `staging`; no new code beyond T075 item 6, commit 3222647)
**Dependencies:** D-036; T075 item 6 on staging passed `npx tsc --noEmit`, `npm run build` and 25/25 suites headless on 2026-12-11 (`reports/T075_RESULT.md`); owner phone check of the live site 2026-12-11 (LOG.md)
**Read:** `AGENTS.md`, `docs/RELEASE_CHECKLIST.md`, `tasks/T080_GO_LIVE_MENU_RELEASE.md` (same steps)

## Authorization

Owner, 2026-12-11, after the phone check of the live site: "Yes, release it".

## What changes for players

- Late runway rath models no longer attach and rebuild during a run (or the Friend Race countdown). They wait and are added on catch, home or retry, so a slow connection does not cause a stutter mid-run.
- Gameplay, menus and difficulty are unchanged. Friend Race stays hidden on the live site (no race server).

## Work

1. Commit the brain notes, this ticket and D-036/D-037 on `staging`.
2. Put the local tag `live-before-t081` on master af56556, for rollback.
3. Fast-forward `master` to `staging`, then push `staging` and `master`.
4. Verify the live site as in T080:
   - the new build is served, with the same files as the local build (37 files, 6,344,646 B)
   - `/race/health` returns 404
   - the game loads and a run starts in a browser

## Rollback

The owner uses Vercel "Instant Rollback", or Claude adds a revert commit on `master` after the owner says so. No force-push.

## Out of scope

The one-time Android white screen at start (cause not known yet; owner asked for details), difficulty changes, Smart Lakhey (parked), iPhone/Safari.
