# T085 — Release T082-T084 to the live site

**Authorized by:** owner, 2026-12-19: "lets push this to master, I like this changes a lot and I have also tested it" (D-041).
**What ships:** staging 5b72f2b = T082 shield timer + fewer shields (D-038), T083 bigger Pulu Kisi (D-039), T084 river current (D-040).

## Steps
1. `git fetch`; staging 0 behind origin; `git merge-base --is-ancestor master staging` must be true.
2. Release prep commit on staging (this ticket, D-041, task index, LOG).
3. Local tag `live-before-t085` on the current master (d61816b) for rollback (not pushed).
4. Fast-forward `master` to staging; `git push origin staging master`. No force-push.
5. Wait for Vercel; check https://thelakherun.vercel.app/: new `offline-build.json` version, main JS size equals the local build and contains
   the new code ("Dodge! Pulu Kisi charges", `hud-shield-seconds`), `sw.js` parses, `/race/health` 404 (Friend Race stays hidden).
6. Write `reports/T085_RESULT.md`, commit on staging, push staging.

## Out of scope
Code changes, Friend Race server, DNS, Vercel settings.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on master after the owner says so. Tag `live-before-t085` marks the old live commit.
