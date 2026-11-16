# T052 — Themed hazard clarity and Lakhey occlusion (T049 P-03, S-2)

**State:** AUTHORIZED 2026-11-16 under the director's overnight delegation to fix all T049 findings. Visual choices are pending director acceptance.
**Base:** current branch (includes T050, T051). Do not switch branches, commit or push.
**Source:** `reports/T049_POLISH_AUDIT.md` P-03 and evidence screenshots `reports/evidence/T049/hazard-*.jpg`; `reports/T049_RESULT.md` S-2.

## Rules

- Read `AGENTS.md` first. Touch `src/world/ObstacleManager.ts`, `src/runner/GuardianController.ts` (visual placement/fade only), `src/game/GameManager.ts` / `src/ui/*` (flag hint text only), tests in `scripts/`, `package.json` (test entry), `reports/T052_RESULT.md`, `reports/evidence/T052/`, the T052 row in the index.
- Do **not** change hitboxes, collision rules, spawn spacing, speeds, chase distance/catch logic, or difficulty. Visual cues and text only.
- Reuse the existing street-hazard sign style (the JUMP / DODGE / SLIDE signs). Build cues from existing primitives/materials; no new downloaded assets. Keep draw calls per biome within +10 of T049's numbers (Durbar 108.6, River 95.8, Temple 126.5 mean) — reuse/instancing as the existing signs do.
- No religious or ceremonial symbols as cues; plain arrows/words only.

## Changes

1. **P-03 Every hazard says what to do.** River steps, bridge rope, prayer-flag gale and any other themed hazard without a cue get the same action sign language as street hazards, matching their real required action from the collision code (read it; don't guess). The bridge rope must read differently from the slide beam (e.g. sign colour/word and a clearer silhouette at the clearance height), consistent with what the player actually has to do.
2. **Flags.** The first time a flag hazard appears in a session, show one short line explaining the real rule from the code (e.g. brushing a flag slows you / costs X instead of ending the run — use the actual behaviour).
3. **S-2 Lakhey doesn't hide the road.** In the normal chase camera, Lakhey's mask must not cover the road just behind/below Tuku or sit under the Tease/Pause buttons as a large shape. Options: lower him / push him slightly back in view only, fade him when he is within the camera's near region, or reduce his visible size in that region. His gameplay distance and the guardian meter must not change. When he is actually closing in (danger), he should still be clearly visible — the threat must stay readable.

## Tests (new `scripts/test-hazard-clarity.mjs`, `test:hazard-clarity`; must pass)

| Case | Expected |
|---|---|
| A | For each of the nine hazard types, a sign/cue entity exists and its word/arrow matches the action required by the collision code (assert against a table you derive from the code, printed in the report) |
| B | Bridge rope cue differs from slide beam cue (different label or colour) |
| C | First flag in a session shows the rule line once |
| D | At 390×844 normal running, Lakhey's projected screen box covers ≤ 15 % of the bottom-centre region (x 30–70 %, y 75–100 %) — report before/after % |
| E | When the guardian is in CLOSING state, Lakhey is visible (opacity > 0.8, on screen) |
| F | Collision outcomes unchanged: run the existing `test:obstacles` suite |
| G | Mean draw calls per biome within +10 of the T049 numbers (same 60 s method as T049 `reports/evidence/T049/scripts`) |

Evidence: before/after JPEGs for each themed hazard at 390×844 and the Lakhey view; ≤ 3 MB.

## Done means

1. `npm run build` passes.
2. Against a preview (or fallback): `test:hazard-clarity`, `test:obstacles`, `test:first-minute`, `test:hud`, `test:ui`, `test:movement`, `test:settings`, `test:sensory`, `test:blessings`, `test:race`, `test:escape`, `test:street`, and `node scripts/test-polish.mjs` from inside `reports/evidence/T052/`. Say exactly what you could not run.
3. `reports/T052_RESULT.md`; index row → REVIEW.
4. Final message under 150 words, no code.

## Worker note (Gemini)

You have **no shell access**: do not run any command; any attempt ends your run. Use only file read/search/edit tools. First read `src/world/ObstacleManager.ts` fully: find how the existing street hazard signs (JUMP / DODGE / SLIDE) are built, pooled and batched, and copy that approach exactly for the themed hazards. Read the collision code to derive each hazard's real required action and put that table in the report. For Lakhey, read `src/runner/GuardianController.ts` and the camera code in `src/runner/PlayerController.ts` before choosing the smallest visual-only change. Keep edits small. Write `scripts/test-hazard-clarity.mjs` (follow `scripts/test-obstacles.mjs` patterns; for case G you may reuse `reports/evidence/T049/scripts/audit.mjs` performance code), add `test:hazard-clarity` to `package.json`, write `reports/T052_RESULT.md`, set the T052 index row to REVIEW, and list tests as "not run by worker". The supervisor runs the build and tests.
