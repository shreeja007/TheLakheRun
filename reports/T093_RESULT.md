# T093 — Release T092 (Pulu Kisi knock stays on the street) to the live site: result

**Outcome:** completed 2026-12-22. Live = master `1bb57bb` (was `37afc34`). Authorized by the owner under D-051: "Audit, push fix".
**Director review state:** the owner has NOT play-tested T092, and it has not been tried on a real phone.

## What shipped
T092 only: a Pulu Kisi hit throws Tuku across the street instead of into the buildings, and the knock camera stays inside the street. The results card says "bumped you across the street". T090 (more two-lane rows) is **not** live and stays uncommitted on this laptop.

## Audit gate
- Claude worker (opus, read-only, run from the Terminal panel): **CLEAN**, no blockers (`reports/evidence/T093/claude_audit.txt`).
- Risk 1, fixed before the push: the new check only measured distance from the road centre, so an outward throw could slip through. It now also requires the knock to go toward the centre. Proven: it fails on all four styles with the throw flipped, and passes on the fix. Test-only change (`1bb57bb`); the built game file is the same.
- Risk 2, closed: the earlier 33-check run included T090. All 31 checks were rerun on a checkout holding only the release commit.
- Left as is (looks only or older behaviour): Tuku can land overlapping an obstacle he has just passed; the ordinary catch camera can still sit far right (audit read about x=6.1), slightly less than before.

## Checks
31/31 pass on the fix-only build (`reports/evidence/T093/checks.txt`). 30 passed in the full run, including the delivery and environment checks that failed earlier today. `test:race:hosting` failed only because the temporary worktree had no `node_modules` folder of its own; 3/3 pass with it linked in.

## Release steps and live evidence
- Pre-checks: origin/master = master = 37afc34; master and origin/staging ancestors of staging.
- Commits `6b3c771` (fix) and `1bb57bb` (tighter check). Local tag `live-before-t093` = 37afc34 (not pushed). Fast-forward, then `git push origin staging master`; no force.
- Vercel served the new version about 40 s after the push. Live main JS is identical to the local build once the race `buildId` is masked. `/race/health` 404, no "Race a friend" on Home, `test:pulu-knock` passes against the live site, no page errors (`reports/evidence/T093/live-verification.txt`).
- Real practice run on the live site with a forced left-lane hit: Tuku flies across and lands at x=+2.6 (`reports/evidence/T093/live_left_lane_hit.jpg`).

## Not verified
A real phone, the owner's play test, and a hit by a naturally spawned elephant on the live site (checked on staging before release).

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. Tag `live-before-t093` marks the old live commit (37afc34).

## Suggested next
Owner tries it on a phone (`https://thelakherun.vercel.app/?start=420`, stay in the left lane; Pulu Kisi is random). T090 is still waiting for a play test and a go/no-go.
