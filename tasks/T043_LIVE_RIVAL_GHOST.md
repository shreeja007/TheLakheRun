# T043 — Visible live rival ghost

**Status:** REVIEW — locally implemented and verified; director/two-phone acceptance pending
**Date:** 2026-11-07
**Branch:** `feat/t043-live-rival-ghost`, based on T042
**Authorization:** Owner reports that the local race worked on their two-phone test but lacks multiplayer intensity, and directly requests seeing the live challenger's ghost. This authorizes a visible rival increment; it does not formally accept T042 or authorize deployment.
**Read:** `AGENTS.md`, `docs/00_PROJECT_STATUS.md`, `docs/02_GAMEPLAY.md`, `docs/06_WORLD_AND_ASSET_PIPELINE.md`, `docs/07_AUDIO_UI_AND_ACCESSIBILITY.md`, `docs/08_TECHNICAL_ARCHITECTURE.md`, `docs/09_QA_AND_RELEASE.md`, `docs/MULTIPLAYER_LOCAL.md`.

## Objective

Make the connected opponent visibly present on the course as a clearly identified, non-colliding live ghost. Reflect actual remote lane/height/animation changes smoothly and retain honest distance, cancellation and rematch rules.

## Scope

- Reuse the existing runner or an original code-native fallback; no new downloaded assets or costume design.
- Relay bounded live pose snapshots within private rooms; interpolate visuals and bound prediction/stale updates.
- Identify overlapping/behind/off-screen opponents without fabricating a competitive distance or obscuring hazards.
- Show a useful relative-distance cue; cleanly remove/reset the ghost on results, rematch, disconnect, leave and solo.
- Verify two-browser movement, visual states, invalid pose handling, cleanup and local/mobile layouts. Document packet/render cost and untested physical devices.

## Boundaries

No player-to-player collisions, physics/scoring/speed retuning, accounts, matchmaking, rankings, chat, monetization, new cultural assets, remote push, deployment, server/firewall changes or director decision-log edits. The visual layer must not affect solo or race outcomes.

## Deliverables

One reviewable branch/commit, local retest instructions, screenshots and `reports/T043_RESULT.md` using the report template. Pending director acceptance; do not start follow-up work automatically.

## Result

Implemented and locally verified: visible existing-model ghost, live articulated poses, overlap/off-screen labels, race-only wider framing, interpolation/fade, terminal/room cleanup and missing-model fallback. Build, 15 ghost scenarios, 13 server tests, 3 hosting checks, 18 UI/PWA checks, 13 original race scenarios and movement regressions passed. See `../reports/T043_RESULT.md`. No deployment or follow-up ticket was started.
