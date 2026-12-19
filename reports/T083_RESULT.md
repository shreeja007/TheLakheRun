# T083 — Pulu Kisi size and dodge cues

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-19  
**Ticket:** `tasks/T083_PULU_KISI_BIGGER.md`

## Summary

Pulu Kisi is uniformly 1.3× larger in both encounters, including the procedural fallback. The visual scale uses the existing road-level pivot. The charge warns “Dodge! Pulu Kisi charges” and the crossing sign reads **DODGE**.

Charge collision remains 1.8 × 3.2 × 2.0 m and crossing collision remains 2.1 × 1.85 × 1.3 m. Encounter spawning, timing, frequency, joint animation and the fly-away ending retain their existing behavior. T082’s shield timer work was preserved.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/world/ObstacleManager.ts` | Applies one scale constant to the shared visual root for both modes. |
| `src/world/ObstacleArt.ts` | Uses the existing DODGE sign artwork and shifts the sign 0.45 m inward on the post so the building facade clears the lettering. |
| `src/game/GameManager.ts` | Changes the charge warning to the requested action-first copy and removes the redundant subtitle. |
| `scripts/test-characters.mjs` | Verifies model bounds, ground contact, leg motion, original collider dimensions, jump-apex hits and adjacent-lane escapes. Captures both encounters. |
| `scripts/test-hazard-clarity.mjs` | Checks the crossing cue and the exact charge warning. |
| `reports/evidence/T083/` | Stores the 390 × 844 screenshots and suite results. |

## Verification commands and results

- `npx tsc --noEmit` passed with npm offline mode enabled.
- `npm run build` passed on retry after Vite’s config loader hit a sandbox directory access error. The successful build had the existing chunk-size warning. The offline snapshot was 37 files and 6,346,185 bytes.
- `npm run serve:race -- --host 127.0.0.1 --port 4194` served the production bundle locally for both suites, with `UI_TEST_URL=http://127.0.0.1:4194` and evidence directories under `reports/evidence/T083/`.
- `npm run test:characters` passed all 13 checks. Both colliders caught Tuku with his feet at 1.599 m, and lateral dodges cleared both encounters. The seeded sample produced 80 charges in 1,672 rows and 4.2% crossings on street rows. The original fly-away and timing assertions passed.
- `npm run test:hazard-clarity` passed all 12 cases against the final build. The first run measured 137 draw calls against the existing 136.53 limit. The retry measured 128, and the final build measured 130. The limit was preserved.
- `node --check scripts/test-characters.mjs`, `node --check scripts/test-hazard-clarity.mjs` and `git diff --check` passed.
- A SHA-256 comparison confirmed that reversing the two Pulu warning lines in memory reproduces the pre-ticket `GameManager.ts` byte for byte.

### Supervisor verification (Claude, 2026-12-19)
- Reviewed the diff: one `PULU_VISUAL_SCALE = 1.3` on the Pulu entity pivot; colliders are world-space boxes from `slideX`/`z` and did not change; warning title "Dodge! Pulu Kisi charges"; crossing sign `DODGE`.
- Screenshots checked (390 x 844): the charging Pulu now stands clearly taller than Tuku; the crossing shows the DODGE sign on the roadside post.
- Combined T082 (rounds 1+2) + T083 build: `npx tsc --noEmit` + `npm run build` PASS (offline snapshot 37 files, 6,346,185 B).
- Full run against `vite preview` with `RACE_TEST_HOOKS=1` (port 4175): 22/24 in the batch; `test:hazard-clarity` (draw-call mean 149 > 136.53 in the batch) and `test:escape` failed, both PASS alone (draw calls 124) = **24/24**.
- `test:escape` flake: right after the teleport to 1,005 m, a blessing pickup at that slot replaces the "FINAL STRETCH!" callout. This run it was a Samay Baji (unchanged by T082/T083), so the flake predates these tickets.
- Old evidence folders overwritten by the test runs were restored with git.
- Not tested: real phone, iPhone/Safari, real players.

## Browser and device tests

Headless Chrome 159 on Windows, through Playwright with SwiftShader and a 390 × 844 mobile viewport. Physical phones, Safari, Firefox and real-GPU performance remain unverified.

## Evidence

- [Charge beside Tuku](evidence/T083/characters/T083-charge-390x844.png)
- [Crossing beside Tuku with the DODGE sign](evidence/T083/characters/T083-crossing-390x844.png)
- [Charge warning in the running HUD](evidence/T083/characters/01-charge-windup.png)
- [Character measurements](evidence/T083/characters/summary.json) and [hazard-clarity results](evidence/T083/hazard-clarity/results.json)

## Assumptions, defects and blockers

- The measured charge pose was 1.66 m wide and 2.21 m tall. The sampled crossing pose was 1.75 m across the body and 2.16 m tall. Animated bounds vary by pose. Feet used the existing ground pivot and measured within 1.5 cm of road level in the sampled poses.
- The existing scene has no separate Pulu Kisi shadow entity. Ground contact uses the shared scaled pivot, and the project’s lighting settings were preserved.
- The crossing still uses a pulled-back test camera to show the roadside sign and both characters in one portrait frame. The running camera was verified separately in the encounter tests.

## Director approvals requested

- On a phone, approach a charge and a crossing, check that the warning and sign communicate the dodge, and try the adjacent lane. Whether the cues change fresh-player behavior awaits playtesting.

## Suggested next ticket

- Finish director review of T083 before assigning another implementation ticket.
