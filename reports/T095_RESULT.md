# T095 result — T090 and T094 released to the live site

## 1. Ticket and outcome
Completed 2026-12-22. Live = `master` **6ef8953** at https://thelakherun.vercel.app/. Owner acceptance of the live build on a phone is still open.

## 2. What changed
- T094: a sideways Pulu Kisi hit now lasts 3.6 s. Tuku flies higher, Lakhey runs ahead and waits, Tuku lands, Lakhey lifts and catches Tuku.
- T090: after 2,100 m single rows become double rows; +2 points per lap, capped at +6.
- Not changed: the normal catch and the other three Pulu Kisi styles.

## 3. Verification (on commit 6ef8953)
- `npx tsc --noEmit` and `npm run build`: pass.
- All 34 checks: pass on the first run (`reports/evidence/T095/checks.txt`).
- Audit: **CLEAN**, see below.
- Live: offline snapshot `fc6bfe5b748bd784` → `6881ea88d35fda92`; live main JS equals the tested build (race `buildId` masked); `sw.js` 200; `/race/health` 404; no "Race a friend" button; `test:pulu-catch` and `test:pulu-knock` pass against the live site; a practice run from 3,400 m saves nothing; no page errors.

## Audit
Done by Claude (the supervisor) on the owner's instruction "Audit it yourself", because all three workers were out of usage (Claude worker 5-hour limit, Codex out of credits, Antigravity quota). It is **not fully independent**: the same session supervised and partly reviewed T094.

- Read: the source diff `1bb57bb..6ef8953`, the retry/home reset paths, Pulu Kisi spawn rules; searched the added lines for secrets (none).
- Probe (`reports/evidence/T095/probe.txt`): retry or Home at 0.5, 1.2, 2.0, 2.5, 3.2 and 4.0 s of the new catch, outer lanes, gives a next run identical to a fresh one; a normal catch and the three other Pulu styles match the old live build frame for frame.
- No blocker. Minor risks:
  1. At the end of the new catch Tuku is held in front of Lakhey and hides most of the mask.
  2. Tuku lands 0.8 m further back than before. Pulu Kisi spawns only on street sections, but a hit just after a river or bridge crossing was not checked on screen.
  3. The 4 m flight was not checked against overhead street decorations in every section.

## 4. Evidence
`reports/evidence/T095/`, `reports/evidence/T094/`.

## 5. Known limitations
- Not tried on a real phone. The T090 rows may not have been reached in the owner's play-test.
- Returning visitors can see the old offline copy until they close all game tabs and reopen.

## 6. Questions for the director
None blocking.

## 7. Suggested next
Owner phone check of the live site. No new ticket started.

## Rollback
Vercel "Instant Rollback", or a revert commit on `master` after the owner says so. Local tag `live-before-t095` = 1bb57bb.
