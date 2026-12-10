# T078 — Go live: release staging (T075 items 5 + 7, T077) and verify the live site

**Status:** DONE 2026-12-10: live site = master 0cf1ece, verified (see `reports/T078_RESULT.md`); owner phone check pending
**Milestone:** Release
**Branch:** `master` (fast-forward from `staging`; no new code)
**Dependencies:** D-030; staging f14795d (25/25 suites headless 2026-12-10, delivery + environment timing on solo re-run)
**Read:** `AGENTS.md`, `docs/RELEASE_CHECKLIST.md` (section 6), `vercel.json`, `tasks/T076_GO_LIVE_STAGING_TO_MASTER.md` (same steps)

## Authorization

Owner, 2026-12-10: "lets push thismuch in the live. then we work on other task". Claude had recommended the owner's phone check of the live site and T075 item 6 (slow-load rath stutter) before the next release; the owner chose to release now. Recorded as D-030.

## What changes for players

- T075 item 7: the two-lane rath's haul rope is drawn at its real height (0.42 m).
- T077 (Friend Race 3 hearts, survivor continues, spectator cam) and T075 item 5 (same Pulu barricades for both racers) are in the code but stay hidden: the live site has no race server (`/race/health` 404), so the Friend Race button does not show.

## Work

1. Build check of staging (`npm run build`); the full 25-suite run on f14795d covers the same code.
2. Local tag `live-before-t078` on 35596da (the current live build, T076), for rollback.
3. Fast-forward `master` to `staging` and push `master` (Vercel production deploys from `master`, observed in T076).
4. Verify the live site as in T076: new build served, same files as the local build, cache headers, `/race/health` 404, the game loads and a run starts in a browser.

## Rollback

The owner uses Vercel "Instant Rollback" to the previous production deployment, or Claude adds a revert commit on `master` after the owner says so. No force-push.

## Out of scope

T075 item 6, any code change, the phone check (still recommended), iPhone/Safari, a race server.
