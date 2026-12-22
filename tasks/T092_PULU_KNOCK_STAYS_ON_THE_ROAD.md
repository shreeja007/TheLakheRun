# T092 — A Pulu Kisi hit must not throw Tuku into the buildings (LIVE since 2026-12-22 via T093; D-050)

**Authorized by:** owner, 2026-12-22: "when the pulukisi hits tuku when tuku is in the most left side then the tuku flys inside the house, lets think first plan and fix that. consult on codex and cluade(worker) on what to do and how to fix on this".
**Branch:** `staging`. No commit, push or release.

## Root cause (reproduced, `reports/evidence/T092/before_sheet.jpg`)
`GameManager.catchRunner` throws Tuku AWAY from the road centre and `PlayerController.updateFlyAway` moves him 4.6 m with no limit. From lane -1 (x = -2) he ends at x = -6.6; Durbar house fronts start near x = -3.7. The other three hit styles (`updatePuluClash`) keep Tuku on the road but push the camera to |x| 5.2-6.9, behind the walls.

## Plan (supervisor, after independent consults with Codex and the Claude worker)
1. `catchRunner`: throw toward the road centre when |x| > 0.5 (x > 0.5 gives -1, x < -0.5 gives +1); near the centre keep today's target-lane rule.
2. `updateFlyAway`: interpolate sideways from the start to a landing x of `dir * 2.6` (outer lanes still fly 4.6 m); camera end x = landing x - dir * 3.6. Height, spin and backward distance unchanged.
3. `updatePuluClash`: clamp the camera x of the three knock styles to |x| <= 3.0.
4. `src/main.ts`: "Pulu Kisi bumped you off the road." becomes "Pulu Kisi bumped you across the street."
5. Tests: `scripts/test-characters.mjs` required |x| > 3.5 after landing, which is the bug itself; replace it with 2.4 <= |x| <= 2.9. Add `scripts/test-pulu-knock.mjs` (browser, real game): lanes -1, 0, +1 and mid-change x = +/-0.4, all four styles: every frame |Tuku x| <= 2.9, camera x >= -3.1 for the whole sequence, |camera x| <= 3.05 during the knock.

## Out of scope
River sweep, normal Lakhey catch camera (checked: fine on the street), obstacle-free landing spot (visual only), Pulu movement, difficulty, art.

## Acceptance
`tsc`, `npm run build`, the new check and the existing checks pass; before/after pictures; the owner confirms in play.
