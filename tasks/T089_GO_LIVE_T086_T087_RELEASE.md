# T089 — Release T086 + T087 to the live site

**Authorized by:** owner, 2026-12-20: "I have played and tested, its good lets push to live" (D-046).
**What ships:** T086 Tuku step ripple (accepted D-044) and T087 laps after 2,000 m (accepted D-046): LAP banners from 2,100 m every 420 m, three rotating lamp palettes, +500 base points per lap (no coins), "Guardian Legend · Lap n", and the `?start=<metres>` practice start that saves nothing (so anyone can use it on the live site; it only affects the page they open).
**Not shipped:** T088 (speed climb). No speed, hazard or coin change.
**Status: DONE 2026-12-20.** Live = master 061fa8e, verified; see `reports/T089_RESULT.md`.

## Steps
1. `git fetch`; staging 0 behind origin; `git merge-base --is-ancestor master staging` must be true. (Done 2026-12-20: master 295188e = origin/master; staging ee7ed3c = origin/staging.)
2. Rebuild; the main JS must be identical to the build the 28 checks ran on (`main-BZbuJKvJ.js`).
3. Commit on staging: T086 + T087 code, tests, tickets, reports, evidence, D-042..D-046, brain files. Do not commit `.claude/`.
4. Local tag `live-before-t089` on the current master (295188e) for rollback (not pushed).
5. Fast-forward `master` to staging (`git fetch . staging:master`, ff-only); `git push origin staging master`. No force-push.
6. Wait for Vercel; check https://thelakherun.vercel.app/: new `offline-build.json` version, main JS size equals the local build and contains the new code (`Guardian Legend`, `Lap`, `hud-practice`), `sw.js` 200, `/race/health` 404 (Friend Race stays hidden), no "Race a friend" on Home.
7. Write `reports/T089_RESULT.md`, commit on staging, push staging.

## Out of scope
Code changes, Friend Race server, DNS, Vercel settings, T088.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. Tag `live-before-t089` marks the old live commit (295188e).
