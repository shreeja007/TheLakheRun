# T075 — T073 review follow-ups: slow-load rath hitch, friend-race barricades, same-frame warnings, rolling pots, rope height

**Status:** PLANNED (owner must authorize; after T073 acceptance)
**Milestone:** Polish and owner review
**Branch:** `staging`
**Dependencies:** T073 (parts 1+2 kept), Codex review 2026-12-07, D-019, D-022, D-025
**Read:** `AGENTS.md`, `tasks/T073_MERGE_AUDIT_FIXES.md`, `reports/T073_RESULT.md`, `inbox/2026-12-07_claude_t073-part3-attempt.diff`

## Objective

Fix the five edge cases Codex found after T073 parts 1+2, **one item at a time with a full 25-suite run between items**. A first attempt (T073 part 3, saved as the diff above) fixed them in one go and broke 5 suites, so it was reverted.

## In scope (one at a time, in this order)

1. **Same-frame warnings (A11 rest):** a river/bridge/rath/charge warning set in the same frame as a biome label, pickup or skill callout can be overwritten before the HUD reads it. Keep a safety slot. "SHIELD SAVED!" (`BLESSING_SAVED`) must count as safety too, or it disappears behind the edge-bump warning (`test:blessings`). Expected test updates: `test-first-minute.mjs` (the river warning may briefly replace the dare) and `test-polish.mjs` (river warning may replace the "River Causeway" label). Investigate first why the dare banner was hidden 1.5 s after the river jump in `test-first-minute.mjs:125` with the attempt.
2. **Rolling pots into the rath (A8 rest):** a rolling pot spawned before an oncoming rath can roll into the rath's only open lane. Block **rolling pots only**. Pulu crossings, charges and sliding gates must keep the part-2 rules: the attempt blocked them too and Pulu crossings fell from ~5 % to 2.5 % of street rows (`test:characters` needs 4–10 %, D-019 wants 6–8 %).
3. **Friend-race barricades (A10 rest):** both racers must get the same barricades and smashes. Decide smash targets when the charge spawns (seed, row, lane; static obstacles only) and ignore rolling pots in the race-mode barricade space check. Solo mode unchanged.
4. **Slow-load rath hitch (A6 rest):** if a rath GLB finishes loading after Play, it is batched mid-run (one stutter). Defer it to a non-running moment, including instant retry from the catch scene. The home screen and street must stay within draw-call limits (`test:environment` ≤ 170) even when art loads late.
5. **Rope height (A7 rest):** the visible haul rope (top ~0.615 m) is higher than its collider (0.42 m). Lower the visual to the collider; keep the vault as easy as now.

## Out of scope

- New features, tuning changes, Domain difficulty, anything outside the five items.
- Commits, pushes, master, deploy (Claude commits after verification, with owner approval).

## Acceptance criteria

- [ ] After **each** item: build + all 25 suites pass on a quiet machine (close other heavy programs first; timing suites fail under load).
- [ ] Pulu crossings stay 4–10 % of street rows; charges still from 100 m (D-025).
- [ ] `reports/T075_RESULT.md` from the template; chat summary ≤ 150 words.

## Stop / escalation conditions

- Any item needs a design choice (e.g. which message wins), or fixing it changes spawn rates or tuning: stop and ask.

**Do not start follow-up tickets without the owner's authorization.**
