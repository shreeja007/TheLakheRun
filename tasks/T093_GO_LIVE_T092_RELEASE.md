# T093 — Release T092 (Pulu Kisi knock stays on the street) to the live site, after a Claude audit

**Status: DONE 2026-12-22.** Live = master 1bb57bb, verified; see `reports/T093_RESULT.md`.

**Authorized by:** owner, 2026-12-22: "Audit, push fix" (answer to "Should I audit this fix and push it to the live site?") (D-051). The push is conditional on the audit being clean and my checks passing.
**What ships:** T092 only: a Pulu Kisi hit throws Tuku across the street instead of into the buildings, and the knock camera stays inside the street. The results-card line reads "bumped you across the street". One test expectation changed and one new check (`test:pulu-knock`).
**Not shipped:** T090 (more two-lane rows after 2,100 m). It stays uncommitted on the staging laptop.
**Honest gap:** the owner has not play-tested T092 and it has not been tried on a real phone. The owner chose to gate on the audit instead.

## Gate (all must hold, or stop and report; no push)
1. Claude worker audit verdict CLEAN (no BLOCKER; every RISK explained to the owner).
2. On a checkout holding only the release commit: `tsc --noEmit`, `npm run build`, all 31 checks pass (timing and draw-call readings that fail are re-run alone and compared with the old build before being called noise).
3. `git fetch`: origin/master = master = 37afc34 and master is an ancestor of staging.

## Steps
1. Commit on staging: T092 code, tests, ticket, report, evidence, T093 ticket, D-049 to D-051, task index, log. No T090 code, no `.claude/`.
2. Build and check that commit in a separate worktree. Claude worker audit of `37afc34..release commit`.
3. Local tag `live-before-t093` on current master (37afc34), not pushed.
4. Fast-forward `master` to the release commit; `git push origin staging master`. No force-push.
5. Wait for Vercel; check https://thelakherun.vercel.app/: new `offline-build.json` version, main JS equals the local build (after masking the race `buildId`), `sw.js` 200, `/race/health` 404, no "Race a friend" on Home, `test:pulu-knock` against the live site passes, no page errors.
6. Write `reports/T093_RESULT.md`, update index/START_HERE/LOG, commit on staging only, push staging.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. Tag `live-before-t093` marks the old live commit (37afc34).
