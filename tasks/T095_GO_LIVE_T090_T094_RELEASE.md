# T095 — Release T090 (late double rows) and T094 (Pulu Kisi fly and catch) to the live site

**Status: DONE 2026-12-22.** Live = master 6ef8953, verified; see `reports/T095_RESULT.md`.

**Authorized by:** owner, 2026-12-22: "nicee now this is goood , lets live this version" (said after playing the local preview) (D-053). "This version" is the preview build, which holds both T090 and T094.

**What ships**
- T094: a sideways Pulu Kisi hit now lasts 3.6 s. Tuku flies higher, Lakhey runs ahead and waits, Tuku lands, Lakhey lifts and catches Tuku.
- T090: after 2,100 m single rows become double rows; +2 points per lap, capped at +6.

**Honest gap:** not tried on a real phone. The owner's play-test was in the local preview; the T090 rows (from 2,100 m) may not have been reached in it.

## Gate (all must hold, or stop and report; no push)
1. Independent audit of `1bb57bb..release commit` is CLEAN (no BLOCKER; every RISK explained to the owner). Planned: Claude worker. It hit its usage limit on 2026-12-22 (resets 11:25pm), then Codex was out of credits and Antigravity over quota, so the owner chose Claude's own audit ("Audit it yourself").
2. On the release commit: `npm run build` and all 34 checks pass (timing and draw-call readings that fail are re-run alone before being called noise).
3. `git fetch`: origin/master = master = 1bb57bb and master is an ancestor of staging.

## Steps
1. Commit on staging: T090 and T094 code, tests, tickets, reports, evidence, this ticket, D-053, task index, log. No `.claude/`.
2. Audit and checks on that commit.
3. Local tag `live-before-t095` on the current master (1bb57bb), not pushed.
4. Fast-forward `master` to the release commit; `git push origin staging master`. No force-push.
5. Wait for Vercel; check https://thelakherun.vercel.app/: new `offline-build.json` version, main JS equals the local build (after masking the race `buildId`), `sw.js` 200, `/race/health` 404, `test:pulu-catch` against the live site passes, no page errors.
6. Write `reports/T095_RESULT.md`, update index, START_HERE and LOG, commit on staging only, push staging.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. Tag `live-before-t095` marks the old live commit (1bb57bb).
