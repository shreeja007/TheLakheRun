# T067 — Particle colours: stop shared materials being recoloured per spawn

**Status:** AUTHORIZED (owner 2026-11-20: overnight autonomous improvement on branch `feat/t065-anime-look`)
**Source:** review finding R2-02 in `reports/QA_REVIEW_2026-11-20_part2.md` (listed there as "QA-09")
**Read:** `AGENTS.md`, this ticket, `src/fx/ParticleFxManager.ts`

## Problem

`ParticleFxManager` pools particles per category, and every particle in a category shares one material (`goldSparkleMat`, `moteMat`, `shardMat`, …). Several emitters recolour a particle with `p.material.diffuse.set(...)` / `emissive.set(...)` + `update()`. Because the material is shared, this recolours **every** particle of that category, including ones already on screen, and the colour sticks for later emitters that do not set it (e.g. coin sparkles turn water-cyan after a water splash; all motes snap to the last colour of a loop).

## In scope

1. Give each pooled particle its own material: at pool creation, use a clone of the category's base material for that particle (`entity.render.material` and the pool record's `material` must be the same clone).
2. Every emitter that relies on a particle's colour sets it explicitly when it spawns the particle (diffuse + emissive), so no emitter inherits a colour left behind by another emitter. Emitters that currently do not set colour (e.g. `emitCoinSparkle`) must set the category's original colour (the base material colour).
3. Keep blend type, cull mode, lighting and opacity behaviour exactly as now. Do not add per-frame `update()` calls that did not exist.
4. No visual change other than correct colours; same pool sizes; no new draw calls.

## Out of scope

Any other file, new effects, tuning colours, anime mode. No docs/tests/scripts edits.

## Acceptance

- [ ] `npm run build` passes; existing suites pass (supervisor runs them).
- [ ] After a water splash, the next coin sparkles are gold; motes in one burst keep their own colours.
- [ ] No console errors.
