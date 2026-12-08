# T076 — implementation result

**Implementation state:** COMPLETE
**Director review state:** PENDING (owner phone check of the live site still recommended)
**Date:** 2026-12-09
**Ticket:** `tasks/T076_GO_LIVE_STAGING_TO_MASTER.md`

## Summary

`master` was fast-forwarded from 390dfda (T040) to 35596da (= `staging`: T041-T075 items 1-4, the Dec 6-7 work, D-020..D-028) and pushed to GitHub. Vercel published it to https://thelakherun.vercel.app/ about 80 s after the push, so Vercel production does deploy from `master` (now OBSERVED, was INFERRED). No code changed in this ticket. Not done: T075 items 5-7, the phone playtest, iPhone/Safari, a race server.

## Changed files / assets

| Path | Why changed |
|---|---|
| `docs/10_DECISIONS.md` | D-028: owner "Go live now", overriding the phone-test-before-master rule for this release |
| `DECISIONS.md` | One line for D-028 (approved switch) |
| `START_HERE.md` | "Where we are now": live site = master = staging as of 2026-12-09 |
| `tasks/T076_GO_LIVE_STAGING_TO_MASTER.md`, `tasks/00_TASK_INDEX.md` | Deployment ticket and index row |
| `reports/T076_RESULT.md`, `LOG.md` | This report and the LOG line |

Git: local tag `live-before-t076` on 390dfda (not pushed), for rollback.

## Verification commands and results

- `npm run build` on staging: exit 0; offline snapshot 35 files, 6,269,662 bytes. The last full run of all 25 suites (2026-12-08, 9b51782, headless) covers the same code; it was not re-run for this ticket.
- `git merge-base --is-ancestor origin/master staging`: true; `git merge --ff-only`; `git push origin master staging`: `390dfda..35596da master`. origin/master = origin/staging = 35596da.
- Live `offline-build.json` changed from version 99678c3425a7c090 to b9f759f327c4b6ba after about 80 s.
- Live file list = local build file list (35 files) except the main JS name. Live `main-BLeylqrf.js` and local `main-DycOb4Xl.js` are the same size (2,535,141 bytes) and differ in 16 bytes only: the race `buildId` string (a hash of the build; Windows vs Linux checkout). CSS name identical.
- Live strings present: "Pot smashed", "Flags brushed", "RUSHING RIVER SURGE" (T075 items 2 and 4 are in the live code).
- Cache headers (`curl -I`): `/assets/*` `public, max-age=31536000, immutable`; `/models/*`, `/icons/*`, `/`, `index.html`, `sw.js`, `offline-build.json` `max-age=0, must-revalidate`; `manifest.webmanifest` `max-age=3600`. All as `vercel.json` and `docs/RELEASE_CHECKLIST.md` section 6 expect.
- `/race/health` on the live site: HTTP 404, so the Friend Race button stays hidden (seen on the home screen).

## Browser and device tests

- Tested: the Claude desktop app's built-in browser (Chromium, Windows 11) on the live URL: home screen loads, first-visit tutorial shows, Skip works, a run starts and plays to a catch at 51.5 m (sliding temple gate, no input given), catch screen and new best show. Only console error: the expected `/race/health` 404.
- Not tested: any phone, iPhone/Safari, real-GPU frame rate, installing the PWA and offline play on the live URL, a long run.

## Evidence

- Build fingerprints and header lines above. Screenshots were viewed in the session, not saved to the repo.

## Assumptions, defects and blockers

- The live site went out without the phone playtest (owner choice, D-028). The anime look's frame rate on phones is the main unknown.
- Players with the old offline copy get the new build when the service worker updates (`sw.js` and `offline-build.json` are not cached by the browser), probably on their next visit or the one after.
- Rollback: Vercel "Instant Rollback" to the previous production deployment (owner, in the Vercel dashboard), or a revert commit on `master` after the owner says so. No force-push.

## Director approvals requested

- Play the live site on your phone and say whether it stays live.

## Suggested next ticket

- T075 item 5 (friend-race barricades), after the owner's OK. Recommendation only.
