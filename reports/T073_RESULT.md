# T073 — implementation result

**Implementation state:** COMPLETE for bugs 1–6, 9, renames, wording, tests and rath size. Bugs 7, 8, 10, 11 fixed in their main case; 5 edge cases found in review moved to T075  
**Director review state:** ACCEPTED 2026-12-07 (D-026). Owner playtest: all good except the two-lane rath, where the open side is not named; fix is T075 item 1  
**Date:** 2026-12-07  
**Ticket:** `tasks/T073_MERGE_AUDIT_FIXES.md`  
**Workers:** Antigravity Gemini 4 Hydrogen **high** (parts 1–3, edit-only, no shell). Codex gpt-6.2-sol **high** read-only (2 reviews). Claude: briefs, small fixes, all builds/tests, revert of part 3.

## Summary

- **Part 1:** bugs 1–6, renames, nonviolent wording, 2 test updates and regression checks.
- **Part 2:** bugs 7–11 and the rath size script.
- **Part 3:** fixes for Codex's first review. It broke 5 suites (Pulu crossings fell from ~5 % to 2.5 %, "SHIELD SAVED!" was hidden behind the edge-bump warning, and the dare banner vanished after the river warning). Two rounds of repair didn't settle it, so part 3 was **reverted** to the tested part 1+2 code. Only its mission-rotation fix was kept. The attempt is saved in `inbox/done/2026-12-07_claude_t073-part3-attempt.diff`, and the remaining edge cases are ticket T075.

| Item | Result |
|---|---|
| 1 Charm on first run | Fixed: run-start perks run on the first Play, once per run (Retry no longer doubles) |
| 2 Tap steer lost on reload | Fixed: `loadSettings()` loads `tapHalfSteer` |
| 3 Tuku v04 material names | Fixed: `Mat_EyeDark`, `Mat_CharcoalBag`, `Mat_CreamSole` (checked against the GLB) |
| 4 Red flash during catch | Fixed: flash decays during CAUGHT and clears at GAME_OVER. Claude fixed a worker bug that left Tuku red after the flash ran out |
| 5 Centre-lane smash hits 3 lanes | Fixed: smash width ±0.9 m (lane width 2 m) |
| 6 Rath stutter | Fixed: all rath variants prepared at load; `test:street` 0 batch rebuilds during the run. Slow-connection edge case → T075 |
| 7 Rope vault then chariot | Fixed by layout: ropes 14.5 m ahead (was 7 m), sign "VAULT → DODGE", no speed surge after the vault. Visible rope higher than its collider → T075 |
| 8 Spawns in front of rath/bridge | Fixed for static obstacles and food. Rolling pot rolling into the rath lane → T075 |
| 9 Mission double payout | Fixed: paid missions persisted; a just-completed mission can't come straight back |
| 10 Friend-race barricades | Partly: Pulu's target lane and speed are seeded. Barricades can still differ with timing (Tease boost, rolling pots) → T075 |
| 11 Dare banner hides warning | Fixed for the dare: safety warnings outrank it. Same-frame overwrite by other callouts → T075 |
| Rath size (D-022) | 3 GLBs −642 KB (unused UVs removed by `scripts/strip-glb-unused-uvs.mjs`). Positions, normals, indices, nodes and materials byte-identical (Claude's own check). Offline snapshot 6,266,473 B (was ~6.9 MB; target ≤ 6.5 MB) |
| Renames (D-023) | "Sacred River Causeway" → "River Causeway". The Gupha cave has no on-screen name. Swayambhu/Sagarmatha untouched (T074) |
| Wording (D-024) | "JUGGERNAUT DODGED" → "PULU DODGED"; "smashed barrier" → "cleared barrier"; "Matador sidestep" → "Quick sidestep". Combat words remain only in code comments |
| Tests (D-025) | `test:movement` recovery window 2.5–4.5 s. `test:characters`: charges from 100 m, at least one before 250 m, still rare. New checks for bugs 1, 2, 4, 5 |

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/game/GameManager.ts` | 1 start flow; 4 flash in CAUGHT; 7 vault/prompt; wording |
| `src/game/Settings.ts` | 2 |
| `src/runner/PlayerController.ts` | 3, 4 |
| `src/world/ObstacleManager.ts` | 5, 8, 10 |
| `src/world/RunwayRathManager.ts` | 6, 7, 8 |
| `src/world/RoadView.ts` | rename; model load without 200 ms delay |
| `src/world/BlessingManager.ts`, `PickupPlacement.ts`, `CollectibleManager.ts`, `SpecialCrossingsManager.ts` | 8 food/obstacle placement, 7 |
| `src/game/ProgressionManager.ts` | 9 |
| `src/ui/RunFeedback.ts` | 11 |
| `scripts/test-movement.mjs`, `test-characters.mjs`, `test-settings.mjs`, `test-blessings.mjs` | D-025 values and new regression checks |
| `scripts/strip-glb-unused-uvs.mjs` (new) | Dependency-free GLB UV stripper (`--dry-run`) |
| `public/models/{bhairab,kumari,ganesh}_rath.glb` | UVs removed (979→752, 954→733, 833→640 KB) |
| `art-source/rath_blockout_v01/generate_rath.py` | `export_texcoords=False` for future exports |

## Verification commands and results

- Build: `npm run build` exit 0; "Offline game snapshot: 35 files, 6266473 bytes"; `npx tsc --noEmit` exit 0.
- Suites ran against `RACE_TEST_HOOKS=1 npx vite preview --host 127.0.0.1 --port 4380 --strictPort` with `UI_TEST_URL`.
- **Final code** (parts 1+2 plus mission-rotation fix): 22/25 passed in the full run. The 3 failures were timing-only, with every suite 2–4× slower than normal because other programs on the laptop were using the CPU:
  - `test-ui-mobile`: click timeout
  - `test-hazard-clarity`: brightness 138 vs 136.53
  - `test-delivery`: ready 2596 ms vs 2500

  All three passed on a re-run of the same build (delivery median ready 2101 ms). Result: **25/25**.
- The same parts 1+2 code without the mission fix also passed 25/25 in one full run earlier.
- Key numbers:
  - `test:street` rebuilds during run = 0
  - cold visit 4,349,614 wire bytes (≤ 7,000,000)
  - Pulu: 80 charges in 1,672 rows over 8 seeds; crossings 4.2 % of street rows
  - `capture-anime-look` 0 errors
- Codex review 1 found 5 major and 2 minor issues. Claude checked the 2 most important in code, and one more turned out to be Claude's own wording error in D-025, now corrected.
- Codex review 2 (of part 3) flagged the remaining edge cases now in T075.

## Browser and device tests

- Tested: headless Chromium + SwiftShader on Windows 11 only.
- Not tested: real phone, iPhone/Safari, real GPU, frame rate with the anime look on by default.

## Evidence

- Suite logs: Claude's session scratchpad (temporary). Test-generated screenshots were restored to their committed versions so the diff stays clean.
- No new screenshots or rath previews were added: rath geometry is byte-identical, so they look the same.

## Assumptions, defects and blockers

- Removing the speed surge after the rope vault (bug 7) is a small gameplay change; the owner should judge it in the phone playtest.
- D-025 wording corrected: Pulu charges stay on the street (from 100 m), not "outside the street area" as the audit said.
- Timing suites are sensitive to other programs running; run them on a quiet machine.
- Known edge cases → T075 (see table).

## Director approvals requested

- Accept T073 after a phone playtest: does the Domain feel too harsh (D-024)? Do the rope vault and "VAULT → DODGE" feel fair?
- Authorize T074 (Swayambhu/Sagarmatha research) and T075 (edge cases).

## Suggested next ticket

- Phone playtest of staging, then T074 (research). T075 when convenient. Do not start automatically.
