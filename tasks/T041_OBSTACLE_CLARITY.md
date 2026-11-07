# T041 — Obstacle clarity and believable placement

**Status:** REVIEW — implementation complete; director/device acceptance pending

**Authorization:** Direct owner instruction in this conversation on 2026-11-07: work on a new branch; improve low barriers, tall blocks, pot hazard recognition, sliding gates, misleading overhead opening, forgiving break-through flags and Pulu Kisi crossings.

**Branch:** `feat/t041-obstacle-clarity`

**Read:** `docs/02_GAMEPLAY.md`, `docs/06_WORLD_AND_ASSET_PIPELINE.md`, `docs/03_STORY_AND_CULTURE.md`.

## Scope

- Make low barriers temporary roadwork barricades and tall blocks ordinary stacked shipping crates using code-native geometry.
- Distinguish rolling pots from pickups using matte clay, hazard markings and a readable jump cue.
- Give sliding gates fixed supports, a rail, visible side-entry context and an open/hold/close movement cycle.
- Close the misleading upper opening on overhead beams, with matching collision bounds and a slide cue.
- Flag contact breaks the cord and lets Tuku through, bringing Lakhey closer without a catch, including repeated flag contacts. Existing edge-bump rules remain separate.
- Give Pulu Kisi a visible crossing context and speed-aware approach timing; retain the current character model.
- Identify ghat steps with a labeled evidence image; leave that obstacle and bridge ropes unchanged.
- Verify collisions, resets, dynamic timing, existing regressions and desktop/mobile layouts. Supply screenshots and a result report.

## Boundaries

No deployment, remote push, new downloaded assets, cultural authenticity claims, character redesign, speed/row-spacing retuning or new obstacle categories. Street-only gate/crossing placement changes the biome hazard mix. Do not change the director's decision log. Visual/gameplay tuning remains pending director acceptance.
