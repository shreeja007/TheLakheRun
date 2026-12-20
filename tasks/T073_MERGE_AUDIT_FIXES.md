# T073 — Merge-audit fixes: 11 bugs, rath stutter + size, renames, nonviolent wording, 2 test updates

**Status:** ACCEPTED 2026-12-07 by the owner after a playtest (D-026). Built + verified 25/25 suites; edge cases and the two-lane rath clarity fix are in T075; see `reports/T073_RESULT.md`
**Milestone:** Polish and owner review
**Branch:** `staging` (only working branch; see root `DECISIONS.md` 2026-12-07)
**Dependencies:** D-020..D-025 (owner answers 2026-12-07), audit `inbox/done/2026-12-07_claude_merge-audit.md`
**Read:** `AGENTS.md`, `START_HERE.md`, `docs/10_DECISIONS.md` (D-005, D-017..D-025), the audit file

## Objective

Make staging release-ready on automated checks: fix the bugs found in the 2026-12-07 merge audit, apply what the owner decided (D-022..D-025), and bring all 25 suites back to green without loosening any check that is not covered by D-025.

## In scope

### A. Bugs (audit table; items 7–11 were found by reviewers and not yet traced: reproduce or trace first, and report "not reproduced" instead of changing code if they are not real)
1. Bought head-start charm does not activate on the first run after Play (works on Retry). `GameManager.ts` ~:337 sets RUNNING before the switch, so `case 'START'` (~:403–405, `activateRunStartPerks()`) never runs; perks only run in `retry()`.
2. "Tap steer" (`tapHalfSteer`) is saved but never loaded. `Settings.ts` `loadSettings()` ~:49–64.
3. Tuku v04 material names in code do not match the GLB: code uses `Mat_EyeIris`, `Mat_SatchelLeather`, `Mat_ShoeSole` (`PlayerController.ts` ~:292, ~:2367–2368); GLB has `Mat_EyeDark`, `Mat_CharcoalBag`, `Mat_CreamSole`. Result: outline on irises, no hit flash on bag/shoes.
4. Tuku stays flashed red for the whole 2.6 s catch scene: `collisionFlashTimer` only decays in `update()` and the CAUGHT branch (`GameManager.ts` ~:505–527) returns before `player.update()`.
5. Centre-lane Pulu charge smashes obstacles in all 3 lanes (+3x shake/SFX): `ObstacleManager.ts` ~:2062 `smashMinX/MaxX = slideX ± 1.25` with lane width 2.0. Only the charging lane should be cleared.
6. Rath models are batched mid-run (`RunwayRathManager.ts` ~:309 `batchArticulatedModel`) → 5 batch rebuilds in `test:street` (must be 0). Prepare every rath variant before the run starts.
7. After vaulting the haul ropes as prompted, Tuku can hit the chariot right behind them (`RunwayRathManager.ts` ~:515).
8. Obstacles / food can spawn in front of a rath or on the single-lane bridge (`ObstacleManager.ts` ~:1622, `BlessingManager.ts` ~:361).
9. A mission can pay out twice after reopening the game (`ProgressionManager.ts` ~:151, ~:246).
10. Friend race: Pulu removes different barricades per player, so the course differs (`ObstacleManager.ts` ~:1997). Must be deterministic from the shared race seed.
11. The dare banner can hide the river/bridge warning (`RunFeedback.ts` ~:39). Safety warnings must win.

### B. Raths (D-022)
- No batch rebuilds during a run (bug 6).
- Make the three rath GLBs smaller (`public/models/bhairab_rath.glb` 979 KB, `kumari_rath.glb` 954 KB, `ganesh_rath.glb` 833 KB) so the offline cold download is **≤ 6,500,000 B** (now ~6.9 MB of the 7.0 MB budget). Use the existing source `art-source/rath_blockout_v01/generate_rath.py` with the installed Blender 5.2 and/or smaller textures. No new npm dependencies. Keep the look; supply before/after preview images and sizes.

### C. Names (D-023)
- Player-visible names of invented places drop the word "Sacred": e.g. "Sacred River Causeway" → "River Causeway" (`RoadView.ts` :38, :2002), "Sacred Gupha Cavern/cave" → "Gupha Cave". Find every player-visible string (HUD zone labels, callouts, catch text, loading/menus).
- Do **not** rename Swayambhu or Sagarmatha (their research is T074).

### D. Nonviolent wording (D-005, D-024)
- Replace combat wording in player-visible text with playful festival wording: e.g. "JUGGERNAUT DODGED" (`GameManager.ts` :757), "war-trumpet", "obliterates", and similar. Report the full before → after list.
- Sound or code identifiers that players never see may stay.

### E. Tests (D-025)
- `scripts/test-movement.mjs`: expect Lakhey's edge-bump recovery at the new value (~3.5 s; pick a window that would still catch a regression, e.g. 2.5–4.5 s).
- `scripts/test-characters.mjs`: accept Pulu charges before 250 m and outside the street biome; keep the other checks (Pulu still not in every row; ending = Tuku flung clear, unhurt).
- Add a regression check where practical for bugs 1, 2, 4 and 5 (e.g. in `test:settings`, `test:shield`, `test:characters`).

## Out of scope

- Any new feature, mode, outfit, world or currency change.
- Swayambhu / Sagarmatha research or renaming (T074).
- Changing Lakhey's Domain difficulty (owner judges it in the phone playtest, D-024).
- Minor visuals noted in the audit screenshots (hazard banner overlapping the zone label, Lakhey's mane covering Tuku up close, confetti cube behind the Tease button): parked in `PARKING.md`.
- Merging to master, deploying, editing `docs/10_DECISIONS.md`, commits or pushes (Claude commits after verification, with owner approval).

## Acceptance criteria

- [ ] `npm run build` succeeds; offline cold download ≤ 6,500,000 B (report exact bytes).
- [ ] All 25 suites pass on a quiet machine against `RACE_TEST_HOOKS=1 npx vite preview --host 127.0.0.1 --port 4380 --strictPort` with `UI_TEST_URL=http://127.0.0.1:4380` (race-server, race-hosting and delivery start their own servers). `test:street` shows 0 batch rebuilds during the run.
- [ ] Bugs 1–6 fixed; bugs 7–11 each fixed or reported "not reproduced" with evidence.
- [ ] No player-visible "Sacred" on invented places; no combat wording in player-visible text (list grep commands used).
- [ ] No console or shader errors in the suites.
- [ ] `reports/evidence` noise from test runs is restored (`git checkout -- reports/evidence`) except evidence this ticket adds on purpose.

## Verification requested

- Exact commands and pass/fail for every suite; before/after rath sizes and preview images; screenshots of a cave label, a river label and the Pulu-dodged callout.
- Headless Chrome + SwiftShader only: say so. Real phone, iPhone/Safari and real GPU remain untested.

## Deliverables and report

- Code, asset and test changes on `staging` (uncommitted, for Claude to review).
- `reports/T073_RESULT.md` from `reports/REPORT_TEMPLATE.md`.
- Final chat summary ≤ 150 words.

## Stop / escalation conditions

- A fix needs a design choice (e.g. how a mission reward should work, what Domain should do): stop and ask.
- Rath files cannot reach the size target without visible quality loss: stop and report options with sizes and previews.
- Any change to Domain difficulty, Pulu ending or tuning beyond D-025.

**Do not start T074 or any other ticket without the owner's authorization.**
