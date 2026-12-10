# T080 — implementation result

**Implementation state:** COMPLETE
**Director review state:** PENDING: owner phone check of the live site recommended
**Date:** 2026-12-11
**Ticket:** `tasks/T080_GO_LIVE_MENU_RELEASE.md` (D-035)

## Summary

The T079 menu redesign was committed on `staging` as af56556. `master` was fast-forwarded 0cf1ece → af56556 and pushed. Vercel published it to https://thelakherun.vercel.app/ about 45 s after the push.

## Changed files / assets

- **Git:**
  - commit af56556 on staging (T079 code, fonts, docs, evidence; D-035; this ticket)
  - local tag `live-before-t080` on 0cf1ece (not pushed), for rollback
  - `git push origin staging master`: `0cf1ece..af56556 master`, `cec74a1..af56556 staging`
- **Not committed:** `.claude/launch.json` (local preview setting only).

## Verification commands and results

- **Code:** the same source passed `npx tsc --noEmit`, `npm run build` and 25/25 suites headless on 2026-12-11 (`reports/T079_RESULT.md`). The committed fonts match the tested files (git blob sizes 33,188 and 18,176 B).
- **Before the push:** `git fetch --prune` found no other branches. staging was 0 behind origin. `git merge-base --is-ancestor master staging`: true.
- **Live build:**
  - live `offline-build.json` went from 86159a91f1314ae6 (35 files) to 1b1cc1426011dcd0 (37 files)
  - same file list as the local build, apart from the main JS name
  - live `main-B7nMeP_2.js` and local `main-Bw3T1BBg.js` are the same size (2,541,841 B)
  - the live HTML differs from the local build only in the script name; the 388-byte gap is local CRLF line endings
- **Fonts:** `/assets/baloo2-…woff2` → 200, `font/woff2`, 33,188 B. Fonts are cached `public, max-age=31536000, immutable`.
- **Friend Race:** `/race/health` → 404, so the Friend Race button stays hidden.

## Browser and device tests

- **Tested:** the Claude desktop app's built-in browser (Chromium, Windows 11), on the live URL.
  - **Offline-copy update:** the first visit served the old offline copy, and the new version was downloaded and waiting ("An update is saved. Close all game tabs and reopen to use it."). After closing the tab and reopening, the new build loaded (`main-B7nMeP_2.js`, Rozha One + Baloo 2 loaded).
  - **Home:** shows the new card, "Best run: 51.7m", and no Race a friend.
  - **Run and Pause:** Play started a run (RUNNING). Esc showed Pause with sound + Settings visible, one Resume, and no second Resume.
- **Not tested:** any phone, iPhone/Safari, offline play from an installed app.

## Assumptions, defects and blockers

- **Returning players** see the old menus on their first visit after the release. The new version appears once they close all game tabs and reopen, as the offline-copy design intends.
- **Rollback:** Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. No force-push.

## Director approvals requested

- Play the live site on your phone.

## Suggested next ticket

- T075 item 6 (slow-load rath stutter), after the owner's OK.
