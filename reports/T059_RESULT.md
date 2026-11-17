# T059 — Tuku personality and locked look (character phases 0–2)

**Implementation state:** COMPLETE  
**Director review state:** PENDING (phone feel check)  
**Date:** 2026-11-12  
**Ticket:** `tasks/T059_TUKU_PERSONALITY_AND_LOOK.md` · **Branch:** `staging` (uncommitted at time of writing)

## Summary

### Phase 0: rules
- The owner removed the cultural-review gate. Designs now follow cited public research (`docs/CHARACTER_RESEARCH.md`).
- Updated `AGENTS.md`, docs 00/03/04/05/11, and the decision log: D-017 (research-led design), D-018 (Tuku outfit locked) and D-019 (Pulu Kisi charge decisions), each quoting the owner's words.
- Kept: the nonviolent framing, asset licensing, and never claiming authenticity or endorsement.

### Phase 1: Tuku reactions
| Reaction | When | How it looks from the chase camera |
|---|---|---|
| Look back | Every first edge bump; now and then (every 2.4 s at most) while Lakhey is within 3 m | Head turns 78° over alternating shoulders, shoulders twist 20°, 0.75 s |
| Fist pump | Close call, razor vault, Pulu Kisi dodge | Right fist pumps up with chin raised, 0.55 s |
| Stumble | Edge bump | Arms flail out, head snaps away from the wall |

These replace the old fixed 28° head turn when Lakhey was close.

### Phase 2: locked look
- The v0.2 outfit is locked (D-018).
- Studio turnaround (front, ¾, side, back, other side) and a back view at 120 px and 70 px: Tuku stays recognizable (teal jacket, cream hem, maroon scarf, dark legs).
- No geometry change.

## Changed files
- `src/runner/PlayerController.ts`: look-back, cheer and stumble overlays; `triggerLookBack()`, `triggerCheer()`.
- `src/game/GameManager.ts`: reaction triggers.
- `scripts/capture-characters.mjs`: new evidence capture (in-game, action poses, studio turnarounds).
- Docs: `AGENTS.md`, `docs/CHARACTER_RESEARCH.md` (new), docs 00/03/04/05/10/11.

## Verification
See `reports/T062_RESULT.md` for the full suite run shared by T059–T062. `node scripts/test-characters.mjs`, check 1 (reactions): PASS.

## Evidence
`reports/evidence/T059/`:
- `03-look-back.png`, `04-cheer.png`, `05-edge-stumble.png`
- `tuku-*.png` (turnaround)
- `tuku-back-readability.png`

## Known limitations
- The face is a painted texture, so there is no facial grin; the fist pump carries the "cheeky" reaction instead.
- In the right or left lane the camera keeps Tuku near the screen edge (existing behavior), so the stumble is partly cut off there.

## Director approvals requested
1. Do the look-back and fist pump feel right, and not too frequent?
2. Confirm D-017/D-018 as recorded, or correct them.

## Suggested next ticket
Phone check of all character phases. Not started.
