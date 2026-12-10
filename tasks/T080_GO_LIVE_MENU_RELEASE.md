# T080 — Go live: release the T079 menu redesign

**Status:** DONE 2026-12-11: live site = master af56556, verified (see `reports/T080_RESULT.md`); owner phone check pending
**Milestone:** Release
**Branch:** `master` (fast-forward from `staging`; no new code beyond T079)
**Dependencies:** D-035; T079 built on staging, which passed `npx tsc --noEmit`, `npm run build` and 25/25 suites headless on 2026-12-11 (`reports/T079_RESULT.md`)
**Read:** `AGENTS.md`, `docs/RELEASE_CHECKLIST.md` (section 6), `tasks/T078_GO_LIVE_ITEM5_RELEASE.md` (same steps)

## Authorization

Owner, 2026-12-11, after playing the new menus in the local preview: "this is sooo good , lets push to live".

## What changes for players

All screens outside play get the T079 menu design (D-031..D-034):
- new fonts (Rozha One, Baloo 2), and the same panels and buttons on every screen
- plain words
- Home card, Game Over with cause + tip, How to play with "On the street", Settings, Bazaar, Pause with sound + Settings, Add to home screen, loading texts

Gameplay is unchanged. Friend Race stays hidden on the live site (no race server).

## Work

1. Commit T079 on `staging`.
2. Put the local tag `live-before-t080` on master 0cf1ece, for rollback.
3. Fast-forward `master` to `staging`, then push `staging` and `master`.
4. Verify the live site as in T078:
   - the new build is served, with the same files as the local build, both fonts included
   - `/race/health` returns 404
   - the new menus show and a run starts in a browser

## Rollback

The owner uses Vercel "Instant Rollback", or Claude adds a revert commit on `master` after the owner says so. No force-push.

## Out of scope

T075 item 6 (slow-load rath stutter), the in-run HUD, the phone check (owner).
