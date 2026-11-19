# T067 — implementation result

**Implementation state:** COMPLETE
**Director review state:** PENDING
**Date:** 2026-11-20
**Ticket:** `tasks/T067_PARTICLE_MATERIAL_ISOLATION.md`

## Summary

Every pooled particle now has its own copy of its category's material, and every emitter that recolours particles sets the colour when it spawns them. Before this, a water splash turned the shared sparkle material cyan for the rest of the session (so coin sparkles stayed cyan), and multi-colour bursts all snapped to the last colour. Dust, shard and ring particles were never recoloured and keep their base colours.

## Changed files

| Path | Why |
|---|---|
| `src/fx/ParticleFxManager.ts` | Per-particle material clones; explicit gold colour in 6 sparkle emitters |
| `scripts/test-qa-fixes.mjs` | R2-02 check: after a splash, coin sparkles are gold and the splash stays cyan |

## Verification

- Build passes; 24 suites pass. The `test:delivery` start-up guard fails intermittently on this machine both with and without T067: A/B gave 2.5/3.5/2.7 s before and 2.4/2.5/3.0 s after.
- `npm run test:qa-fixes`: R2-02 passes.

## Not tested

The visual colour check on a real device.
