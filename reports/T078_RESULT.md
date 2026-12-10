# T078 — implementation result

**Implementation state:** COMPLETE
**Director review state:** PENDING (owner phone check of the live site still recommended)
**Date:** 2026-12-10
**Ticket:** `tasks/T078_GO_LIVE_ITEM5_RELEASE.md`

## Summary

`master` was fast-forwarded from 35596da (T076 release) to 0cf1ece (= `staging`: T075 items 5 and 7, T077, D-029, D-030) and pushed to GitHub. Vercel published it to https://thelakherun.vercel.app/ within about 25 s. New for players: the two-lane rath's haul rope is drawn at its real height (T075 item 7). The Friend Race work (T077 hearts + spectator cam, T075 item 5 barricade parity) is in the live code but stays hidden, because the live site has no race server.

## Changed files / assets

| Path | Why changed |
|---|---|
| `docs/10_DECISIONS.md` | D-030: owner releases staging now, before the phone check and T075 item 6 |
| `DECISIONS.md` | One line for D-030 |
| `START_HERE.md` | "Where we are now": live site = master 0cf1ece as of 2026-12-10 |
| `tasks/T078_GO_LIVE_ITEM5_RELEASE.md`, `tasks/00_TASK_INDEX.md` | Release ticket and index row |
| `reports/T078_RESULT.md`, `LOG.md` | This report and the LOG line |

Git: local tag `live-before-t078` on 35596da (not pushed), for rollback.

## Verification commands and results

- Code: f14795d passed `npm run build` + all 25 suites headless on 2026-12-10 (delivery and environment timing passed on a solo re-run). 0cf1ece adds docs only.
- `npm run build` on 0cf1ece: offline snapshot 35 files, 6,277,178 bytes.
- `git merge-base --is-ancestor origin/master staging`: true; `git merge --ff-only`; `git push origin master staging`: `35596da..0cf1ece master`.
- Live `offline-build.json` changed from b9f759f327c4b6ba to 86159a91f1314ae6 about 25 s after the push.
- Live file list = local build file list (35 files) except the main JS name. Live `main-DNtsULqu.js` and local `main-DnunOmaR.js` are the same size (2,542,165 bytes) and differ in 15 bytes only: the race `buildId` string (Vercel builds separately, as in T076).
- Live code contains `planRacePuluSmashTargets`, `STATIC_SMASH_TYPES` (item 5), `race-hearts-you`, `SPECTATING` (T077) and "Pot smashed" (item 4).
- Cache headers (`curl -I`): `/assets/*` `public, max-age=31536000, immutable`; `/models/*`, `/icons/*`, `/`, `index.html`, `sw.js`, `offline-build.json` `max-age=0, must-revalidate`; `manifest.webmanifest` `max-age=3600`. As `vercel.json` sets them.
- `/race/health` on the live site: HTTP 404; the Friend Race button is hidden (`#btn-friend-race` hidden = true).

## Browser and device tests

- Tested: the Claude desktop app's built-in browser (Chromium, Windows 11) on the live URL. The page loaded `main-DNtsULqu.js`; home screen shows Play, Bazaar, How to play, no Friend Race button; Play → first-visit tutorial → Skip → state RUNNING, distance increasing. The pane was hidden during the test, so the browser throttled frames (about 1 m/s); smoothness was not judged. Only console error: the expected `/race/health` 404.
- Not tested: any phone, iPhone/Safari, real-GPU frame rate, a long run, offline play from the installed app.

## Evidence

- Build fingerprints, header lines and the console check above. Screenshots were viewed in the session, not saved to the repo.

## Assumptions, defects and blockers

- Released before the owner's phone check of the D-028 release and before T075 item 6 (slow-load rath stutter): owner choice, D-030.
- Players with the old offline copy get the new build when the service worker updates, probably on their next visit or the one after.
- Rollback: Vercel "Instant Rollback" to the previous production deployment (owner), or a revert commit on `master` after the owner says so. No force-push.

## Director approvals requested

- Play the live site on your phone and say whether it stays live.

## Suggested next ticket

- T075 item 6 (slow-load rath stutter), after the owner's OK. Recommendation only.
