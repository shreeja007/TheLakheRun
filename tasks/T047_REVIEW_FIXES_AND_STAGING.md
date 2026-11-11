# T047 — Review fixes for T041–T046 and one staging branch

**Status:** REVIEW — implementation complete; director/device acceptance pending  
**Authorization:** Direct owner instruction on 2026-11-11, after the review of T041–T046: "plan in what order we should go and finally merge the branches and make into one. At the last we will have master and the staging branch, do not merge in the master branch".  
**Branch:** `staging` (from T046 `e1bc2d4`). `master` is untouched.

## Scope

1. The race server ignores `test_time_warp` unless started with `RACE_TEST_HOOKS=1`.
2. A finish counts only at the finish distance, not because a client says so.
3. Photo finishes use each client's fixed 120 Hz race clock (ms since the start), bounded by the server's receive time, instead of network arrival time.
4. The `?race_ws=` socket override works only in development builds.
5. The race button appears only where a race server answers `/race/health` (hidden on static hosts such as Vercel).
6. Everyday-food wording for the T046 power-ups (mechanics unchanged), pending cultural review.
7. Power-ups join the start-up shader warm-up.
8. Combine all T041–T046 branches into `staging` and delete the merged feature branches.

## Exclusions

- Vibration frequency and whether the shield blocks the edge bump: design decisions left to the owner.
- No `master` merge, push or deployment.
