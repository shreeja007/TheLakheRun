# T064 — Environment audit and refinement

**Status:** AUTHORIZED 2026-11-18 by the Game Director, in the same request as T063 ("after character quality and integration meet the agreed standards, perform a detailed environment audit and refinement cycle"). Starts only after T063's fixes pass review.
**Branch:** `feat/character-environment-polish`. No push, merge or deployment.
**Read:** `AGENTS.md`, `docs/00_PROJECT_STATUS.md`, `docs/06_WORLD_AND_ASSET_PIPELINE.md`, `reports/T040_RESULT.md`, `reports/T054_RESULT.md`, `tasks/T063_CHARACTER_ANIMATION_AUDIT_AND_POLISH.md`.

## In scope

1. **Audit:** `reports/T064_ENVIRONMENT_AUDIT.md` — street, facades, road, props, street art, raths, biomes, lighting, fog, sky, color grading, scale against Tuku/Lakhey, readability of lanes and hazards against the background, landmarks, draw calls, triangle counts, texture memory, unused shipped assets, path robustness (subpath hosting). Every finding has file:line or screenshot evidence and a P0/P1/P2 rank.
2. **Build the top-ranked fixes** the supervisor selects: visual coherence and hazard readability first, then performance and asset hygiene.
3. Re-check the characters inside the improved environment (lighting, scale, contrast).

## Out of scope

New biomes, new gameplay, new hazards, online services, new third-party assets without a license and provenance record.

## Acceptance criteria

- [ ] Audit with evidence; before/after screenshots at 390×844 and 1280×800 for every visual change.
- [ ] Hazards stay at least as readable as before (T041/T052 checks still pass).
- [ ] No frame-time or draw-call regression without a written reason; first-visit download not larger than the T054 figure.
- [ ] `npm run build`, every `test:*` suite and `scripts/test-polish.mjs` exit 0.

## Deliverables

`reports/T064_ENVIRONMENT_AUDIT.md`, `reports/T064_RESULT.md`, `reports/evidence/T064/` (JPEG, under 5 MB).
