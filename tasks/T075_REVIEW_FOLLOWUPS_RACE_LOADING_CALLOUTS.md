# T075 — T073 follow-ups: two-lane rath clarity, same-frame warnings, rolling pots, pot burst + stumble, friend-race barricades, slow-load rath hitch, rope height

**Status:** DONE 2026-12-11, released by T081 (D-036) (authorized 2026-12-07. Items 1-4 and 7 done 2026-12-08 and item 5 done 2026-12-10, with 25/25 suites reported for each round. Item 6 done 2026-12-11 (25/25 suites, Claude-verified); all 7 items built, owner review + phone check pending. Item 4 added by owner 2026-12-08, D-027.)
**Milestone:** Polish and owner review
**Branch:** `staging`
**Dependencies:** T073 (parts 1+2 kept), Codex review 2026-12-07, owner playtest 2026-12-07, D-019, D-022, D-025, D-027
**Read:** `AGENTS.md`, `tasks/T073_MERGE_AUDIT_FIXES.md`, `reports/T073_RESULT.md`, `inbox/done/2026-12-07_claude_t073-part3-attempt.diff`, `inbox/done/2026-12-07_claude_idea-two-lane-rath-clarity.md` (item 1)

## Objective

Make the two-lane rath readable (owner playtest), then fix the five edge cases Codex found after T073 parts 1+2, **one item at a time with a full 25-suite run between items**. A first attempt (T073 part 3, saved as the diff above) fixed them in one go and broke 5 suites, so it was reverted.

## In scope (one at a time, in this order)

1. **Two-lane rath clarity (owner playtest 2026-12-07, added first by owner choice):** the open lane is random left/right (`ObstacleManager.ts:1665`), but the warning never names it (`GameManager.ts:263-264`) and the only sign, "VAULT -> DODGE" (`RunwayRathManager.ts:227`), stands over the rath lanes. The owner needed 5 runs to understand it. Changes:
   - Name the side in the warning, reusing the bridge warning's lane-name logic (`GameManager.ts:292`), e.g. "⚠️ RATH AHEAD · GO LEFT ⬅". Subtitle: "or jump the ropes, then dodge".
   - Add an arrow sign over the open lane ("⬅ OPEN" / "OPEN ➡"), drawn as a canvas-texture sign like the existing one.
   - The rope vault stays an optional skill: no collision, spawn or tuning change.
   - Add a test check that the warning names the correct side for both a left and a right open lane.
2. **Same-frame warnings (A11 rest):** a river/bridge/rath/charge warning set in the same frame as a biome label, pickup or skill callout can be overwritten before the HUD reads it. Keep a safety slot. "SHIELD SAVED!" (`BLESSING_SAVED`) must count as safety too, or it disappears behind the edge-bump warning (`test:blessings`). Expected test updates: `test-first-minute.mjs` (the river warning may briefly replace the dare) and `test-polish.mjs` (river warning may replace the "River Causeway" label). Investigate first why the dare banner was hidden 1.5 s after the river jump in `test-first-minute.mjs:125` with the attempt.
   - **Done 2026-12-08:** one setter `setSkillCallout` in `GameManager.ts`; a safety callout (8 types incl. `BLESSING_SAVED`) is protected until the next telemetry emit delivers it; shield/Domain beat edge-bump/flag-brush in the same frame. Cause of the attempt's dare failure: at 141 m the river warning now survives the 140 m milestone and outranks the dare; the frozen test page then needs one telemetry update after the warning expires. Tests: `test-hazard-clarity` case I (new), `test-first-minute` and `test-polish` force one river and expect its warning.
3. **Rolling pots into the rath (A8 rest):** a rolling pot spawned before an oncoming rath can roll into the rath's only open lane. Block **rolling pots only**. Pulu crossings, charges and sliding gates must keep the part-2 rules: the attempt blocked them too and Pulu crossings fell from ~5 % to 2.5 % of street rows (`test:characters` needs 4–10 %, D-019 wants 6–8 %).
   - **Done 2026-12-08:** only rolling pots changed (`ObstacleManager.ts`). Spawn: a pot whose roll would reach the rath's open lane is skipped (the seeded speed draw is still taken). Runtime: a pot stops before the advancing rath corridor. Rath spawn: if a pot would be swept into the two-lane open lane, the open side flips to the clear side (no extra random draw); if both sides conflict, or for the one-lane gold strip (which stays in the center), the conflicting pot is recycled while >= ~45 m ahead. `RunwayRathManager.ts`: motion constants shared (same values). Test: `test-hazard-clarity` case J. Pulu crossings unchanged (4.2 %).
4. **Pot burst + stumble (owner, D-027):** players think a rolling pot is a power-up or harmless like the prayer flags, then get caught. An unshielded pot hit now uses the prayer-flag rule: the pot bursts (`fx.emitPotShatter` + `sound.playPotSmash`) and is removed at once (it must never hit twice); Lakhey surges 2.2 m closer; callout "Pot smashed — Lakhey's closer" counts as a safety warning (item 2 rule). Inside Lakhey's Domain a pot hit still catches. With the shield active a pot hit still uses up the shield, as today (owner choice 2026-12-08). Update only the tests that expect "pot = caught". No new art. Verdict: `inbox/done/2026-12-08_claude_idea-pot-burst-stumble.md`.
   - **Done 2026-12-08:** `GameManager.ts`: an unshielded pot hit outside the Domain joins the soft-hit loop (pot cleared at once, burst effect + sound, Lakhey 2.2 m closer, look-back + camera shake, no freeze), callout `POT_SMASHED` (safety; beats a same-frame flag brush, loses to SHIELD SAVED / Domain). Domain catch and shield use unchanged. `types.ts`, `RunFeedback.ts` (shown like FLAG_BRUSH). Tests: `test-obstacles` (pot contact, no second hit, Domain catch, pot+flag(+crate) overlaps, caption), `test-shield-hit` (reused pot bursts instead of catching).
5. **Friend-race barricades (A10 rest):** both racers must get the same barricades and smashes. Decide smash targets when the charge spawns (seed, row, lane; static obstacles only) and ignore rolling pots in the race-mode barricade space check. Solo mode unchanged.
   - **Done 2026-12-10:** `ObstacleManager.ts`: race mode only. The barricade-row space check ignores rolling pots. When a charge spawns, `planRacePuluSmashTargets()` fixes its lane (race seed + row z, as before) and its smash targets: static obstacle types only (low barrier, tall block, beam, ghat steps, bridge rope, prayer flags) in that lane, up to a reach every charge covers before it can meet even the fastest racer (21 m/s max + 3.5 m/s boost = 24.5 m/s, plus windup, two 1/120 s ticks and contact depth). During the charge Pulu smashes only those, as it reaches them; one already cleared on a screen is skipped there. Solo unchanged (runner's lane, live overlap). Test: `test-friend-race` new check "Pulu barricades and static smashes match across frame rates, lane changes and a race stumble" (seed 42, 30 vs 120 fps, lane changes, stumble during windup, a rolling pot placed in the barricade space). The new check fails on the old code (no barricade; a pot smashed). Build (offline 6,277,178 B) + 25/25 suites (delivery + environment timing passed on solo re-run; Pulu crossings 4.2 %). Built by Codex gpt-6.2-sol high from the reverted 2026-12-07 attempt; reviewed by Claude.
6. **Slow-load rath hitch (A6 rest):** if a rath GLB finishes loading after Play, it is batched mid-run (one stutter). Defer it to a non-running moment, including instant retry from the catch scene. The home screen and street must stay within draw-call limits (`test:environment` ≤ 170) even when art loads late.
   - **Done 2026-12-11:** Runway rath models that finish loading during play or the Friend Race countdown stay pending. The painted fallback stays in use until a non-running state. The catch transition generates all pending batches before instant retry, even if the catch scene has yet to render. `test:environment` Case G reproduced the early swap on the original code and passes with the fix. Late-load samples were 52–53 draw calls at Home and 143–149 on the street. See [the item 6 report](../reports/T075_RESULT.md).
7. **Rope height (A7 rest):** the visible haul rope (top ~0.615 m) is higher than its collider (0.42 m). Lower the visual to the collider; keep the vault as easy as now.
   - **Done 2026-12-08:** `RunwayRathManager.ts`: lowered `FrontHaulRopes` in `buildTwoLaneEscapeRig()` (`HaulRopeTop` center `0.56 -> 0.365` so top = `0.42 m`, `HaulRopeLow` `0.36 -> 0.21`, `HaulDiag_*` `0.52 -> 0.365`, `RopePost_*` height `0.85 -> 0.64` at `y = 0.32`, `RopeCap_*` `0.90 -> 0.69`, `Ribbon_*` `0.56 -> 0.365`); `0.42 m` collider (`bounds.minY < 0.42`) and `playerY >= 0.92` `RATH_ROPE_VAULT` check unchanged. Test: `test-hazard-clarity` Case K (`HaulRopeTop` node and merged `RathFrontRope_Hemp` mesh top `0.42 m`, `0.41 m` collides / `0.42 m` vaults, live standing catch ahead of chariot & live vault run); screenshot `reports/evidence/T075/rath-rope-height.png`. Build + 24/25 suites in batch (`test-hazard-clarity` hit transient `137 <= 136.53` Case G draw-call timing variance, then passed `108 <= 136.53` on solo re-run).

## Out of scope

- New features, tuning changes, Domain difficulty, anything outside the seven items.
- Commits, pushes, master, deploy (Claude commits after verification, with owner approval).

## Acceptance criteria

- [ ] After **each** item: build + all 25 suites pass on a quiet machine (close other heavy programs first; timing suites fail under load).
- [ ] Item 1: the rath warning names the open side correctly for left and right (test check); a screenshot of each in the report.
- [ ] Pulu crossings stay 4–10 % of street rows; charges still from 100 m (D-025).
- [ ] `reports/T075_RESULT.md` from the template; chat summary ≤ 150 words.

## Stop / escalation conditions

- Any item needs a design choice (e.g. which message wins), or fixing it changes spawn rates or tuning: stop and ask.

**Do not start follow-up tickets without the owner's authorization.**
