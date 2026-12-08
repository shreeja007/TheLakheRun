# T076 — Go live: fast-forward master to staging and verify the live site

**Status:** DONE 2026-12-09: live site = master 35596da, verified (see `reports/T076_RESULT.md`); owner phone check pending
**Milestone:** Release
**Branch:** `master` (fast-forward from `staging`; no new code)
**Dependencies:** D-028; staging 360ac3b (code = 9b51782, 25/25 suites headless 2026-12-08)
**Read:** `AGENTS.md`, `docs/RELEASE_CHECKLIST.md` (section 6), `vercel.json`

## Authorization

Owner, 2026-12-09: "Go live now". Claude had recommended a ~15-minute phone test first (anime-look frame rate, Domain harshness, rope vault, rath sign, pot burst); the owner chose to go live without it. Recorded as D-028.

## Work

1. Build check of staging (`npm run build`). No new code; the last full 25-suite run (2026-12-08, 9b51782) covers the same code.
2. Local tag `live-before-t076` on 390dfda (the old live build, T040), for rollback.
3. Fast-forward `master` to `staging` and push `master` to GitHub. Vercel production deploys from `master` (INFERRED, not checked in the Vercel dashboard). If the live site does not change, the owner deploys or promotes the build in the Vercel dashboard. Claude does not sign in to Vercel.
4. Verify the live site (release checklist, section 6): new build served; cache headers from `vercel.json`; offline files present; Friend Race button hidden (`/race/health` 404); the game loads and a run starts in a browser.

## Rollback

If the live game is wrong: the owner uses Vercel "Instant Rollback" to the previous production deployment (fastest, no Git change), or Claude adds a revert commit on `master` after the owner says so. No force-push without the owner's approval.

## Out of scope

T075 items 5-7, any code change, the phone playtest (still recommended), iPhone/Safari, a race server.
