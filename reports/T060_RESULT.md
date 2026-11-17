# T060 — Lakhey redesign from research (character phase 3)

**Implementation state:** COMPLETE  
**Director review state:** PENDING (art review in game)  
**Date:** 2026-11-12  
**Ticket:** `tasks/T060_LAKHEY_RESEARCH_REDESIGN.md` · **Branch:** `staging` (uncommitted)

## Summary

Web research (sources in `docs/CHARACTER_RESEARCH.md`: Wikipedia, Google Arts & Culture, Himalayan Times, Kathmandu Post, Shanker Hotel blog, The Wonder Nepal, Nepal Traveller, Republica) led to these changes. The game remains a stylized interpretation; no authenticity is claimed.

| Research finding | Change |
|---|---|
| Mane of red, white or black yak-tail hair | The big textured ball is replaced by 27 long hanging locks (red, with black and white streaks) and a few spiky crown locks. Players mostly see Lakhey from behind, so this is the biggest visible change. |
| Ferocious mask with bulging eyes and protruding fangs | 3D bulging eyes over the painted ones; fangs about 45% larger |
| Colorful batik cloth attached to the arms | Five-stripe cloth panels on both upper arms; they spread like wings when the arms rise |
| Wild, crouching, unpredictable dance | Crouched stride with a side-to-side sway that never quite repeats (two unrelated rhythms); head swings and the mane follows |
| Jumps three times at major crossroads; the teasing boy makes him dance harder | Three hops, each landing with a stomp, at every torana milestone and when Tuku teases |

Unchanged:
- The friendly scoop catch
- The chāmara, crown and robe
- Follow distance and difficulty

## Changed files
- `scratch/build_lakhey_cartoon_v05.cjs` (new, from v04):
  - writes `art-source/lakhey_blockout_v02.glb`
  - runtime copy via `python scripts/optimize-runtime-assets.py` → `public/models/lakhey_blockout_v02.glb`
  - file name kept, so no code path changes
- `src/runner/GuardianController.ts`: sway, crouch, `triggerTripleHop()`.
- `src/game/GameManager.ts`: hops at milestones and on tease.

## Size and performance
- Runtime model 1.68 MB → 1.84 MB (offline snapshot 7.39 MB → 7.57 MB).
- GPU probe on this PC (Intel, D3D11, 1,500 m, `reports/evidence/T060/perf/`):
  - median frame 2.2 ms, p99 4.3 ms, max 14.9 ms
  - 0 frames over 16 ms; 0 batch rebuilds
  - draw calls 98–136
- The T047 probe saw draw calls of 84–144 and one 22–34 ms frame at the first power-up. That frame did not appear in this run.

## Evidence
`reports/evidence/T060/`:
- `lakhey-180/135/90/0/270.png` (after) vs `reports/evidence/T059/lakhey-*.png` (before)
- `06b-lakhey-hop.png`, `lakhey-hop-135.png`
- `02-running.png`, `08-catch-b.png`

Test: `test-characters` check 2 (three hops, three stomps) PASS.

## Known limitations
- The mane locks are rigid lofts that swing as one piece (no hair simulation).
- The hops play during gameplay and don't change follow distance or catch rules.

## Director approvals requested
1. Art review of the new mane, eyes and arm cloth in game.
2. Are three hops at every milestone and every tease too frequent?

## Suggested next ticket
Phone check; optional mane color tuning after owner review.
