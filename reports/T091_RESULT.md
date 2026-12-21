# T091 — Release T088 (gentle speed climb) to the live site: result

**Outcome:** completed 2026-12-21. Live = master `37afc34` (was `061fa8e`). Authorized by the owner under D-048 on the condition that a Claude worker audit came back clean first.
**Director review state:** the owner has NOT yet played T088 on a phone. The phone play-test of Lap 1 to Lap 4 is still open.

## What shipped
T088 only: from 2,100 m the base running speed gains 1 m/s per 420 m, capped at +3 (24 m/s from 3,360 m). Below 2,100 m and in Friend Race nothing changes. Hazards, row timing rule, coins, shields, Lakhey and the HUD are unchanged. T090 (more obstacles) was not built and is not live.

## The audit gate (D-048)
- Audit worker: the separate Claude worker account was **not signed in** (`Not logged in`), so an in-app Claude subagent did the audit, read-only. This is a fresh Claude with no memory of the build, but the same model family as the supervisor, not a different account.
- First verdict **NOT CLEAN**: one real blocker (`scripts/test-movement.mjs` asserted exactly 21 m/s at 3,000 m, which T088 intentionally changes). It also named risks Codex's report had missed. I fixed the test (23.14 m/s at 3,000 m, 24 at 3,400 m, real-spawner rows also checked at 3,680 m) and had the audit re-check: verdict **CLEAN**, risks only.
- Codex built the change; I reviewed the diff and ran every check myself (details: `reports/T088_RESULT.md`, section "Supervisor verification").

## Release steps and evidence
- Pre-checks: origin/master = master = 061fa8e, origin/staging = staging = f4bb1f7, master an ancestor of staging.
- Commit `37afc34` on staging (16 files, `.claude/` left out). Local tag `live-before-t091` = 061fa8e (not pushed). `git fetch . staging:master` (fast-forward only), then `git push origin staging master`: `061fa8e..37afc34` for both. No force-push.
- Build identical to the one the checks ran on: `main-BY7ItySy.js`, 2,552,544 bytes, offline snapshot 37 files, version 9f114770510f5a3b.
- Vercel went live in about 40 s (`offline-build.json` version 537013e0f29d22dd to d7531eb7e077aa15; that string never matches the local one).
- Live main JS `main-BjMGi3Gf.js` is 2,552,544 bytes and **byte-identical to the local build** once the embedded race `buildId` string is masked. `sw.js`, `index.html` and `manifest.webmanifest` return 200; `/race/health` returns 404 (Friend Race stays hidden).
- Live play in Chrome (Playwright, 390 x 844): Home shows no "Race a friend" button; `/?start=3400` runs as Practice with base speed exactly 24 m/s; `/?start=2090` reads 21.9 m/s, which is the old 21 m/s plus the +0.9 Lakhey's Domain boost (that stretch is inside the Domain), so nothing changed below 2,100 m; no page errors.

## Not verified (risks, in order of importance)
1. No one has played Lap 1 to Lap 4 on a phone. Real play at the stacked top speed of about 27.5 m/s (24 base plus Tease +3.5, or Rath surge +2.6 and Domain +0.9) is untested. Codex and the audit checked it by reading the code only.
2. The bridge's fixed 8 m jump/slide spacing is about 0.29 s at 27.5 m/s (about 0.33 s at today's 24.5 m/s). River and bridge warnings stay at a fixed 22 m, about 0.8 s at top speed.
3. `scripts/test-obstacles.mjs` tests moving hazards only up to 21 m/s (speed loop 10.5, 15.2, 21). Adding 24 and 27.5 is a follow-up (the audit rated it a risk, not a blocker).
4. Rath skill windows (plus or minus 0.85 m, about 0.06 s at top speed) are bonus-only. Tuku's forward lean is about 21 degrees at top speed against about 16 today (visual only).
5. The separate Claude worker account still needs `/login` in a terminal.

## Rollback
Vercel "Instant Rollback" (owner), or a revert commit on `master` after the owner says so. Tag `live-before-t091` marks the old live commit (061fa8e).

## Suggested next
Owner plays Lap 1 to Lap 4 on a phone (`?start=3400` jumps to Lap 4). Then decide the T090 design (proposal only).
