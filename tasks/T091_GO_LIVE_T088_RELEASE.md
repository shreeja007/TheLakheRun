# T091 — Release T088 (gentle speed climb) to the live site, after a Claude audit

**Authorized by:** owner, 2026-12-21: "before going live , let the claude ( worker ) audit the proj then if all is good then push to live." (D-048). The push is conditional on the audit being clean and my checks passing.
**What ships:** T088 only: from 2,100 m the base running speed rises 1 m/s per 420 m, capped at +3 (24 m/s from 3,360 m). Hazard types, patterns, row timing rule, coins, shields, Lakhey and HUD are unchanged. Below 2,100 m and in Friend Race nothing changes.
**Not shipped:** T090 (more obstacles): only a proposal, not built.
**Honest gap:** the owner has not played T088 on a phone (T088's own ticket asked for that). The owner chose to gate on the audit instead (D-048). Boosted-speed play (up to about 27.5 m/s) was checked by code reading, the audit and automated checks only.
**Status: DONE 2026-12-21.** Live = master 37afc34, verified; see `reports/T091_RESULT.md`. (The audit first found one blocker, a stale test expectation, which was fixed and re-audited clean before the push.)

## Gate (all must hold, or stop and report; no push)
1. Claude audit verdict CLEAN (no BLOCKER; every RISK explained to the owner).
2. `tsc --noEmit`, `npm run build`, all 30 checks pass (the 28 earlier ones plus `test:speed-climb` and `test-speed-climb-browser`; timing suites re-run alone before calling a failure real).
3. `git fetch`: origin/master = master = 061fa8e and `git merge-base --is-ancestor master staging` true.

## Steps
1. Rebuild; main JS identical to the build the checks ran on.
2. Commit on staging: T088 code, tests, reports, evidence, tickets T088/T090/T091, inbox verdict, D-047/D-048, task index. Do not commit `.claude/`.
3. Local tag `live-before-t091` on current master (061fa8e), not pushed.
4. Fast-forward `master` to staging (`git fetch . staging:master`, ff-only); `git push origin staging master`. No force-push.
5. Wait for Vercel; check https://thelakherun.vercel.app/: new `offline-build.json` version, main JS size equals the local build (after masking the race `buildId`), `sw.js` 200, `/race/health` 404, no "Race a friend" on Home, live `?start=3400` shows base speed 24 and no page errors.
6. Write `reports/T091_RESULT.md`, update index/START_HERE/LOG, commit on staging only, push staging.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. Tag `live-before-t091` marks the old live commit (061fa8e).
