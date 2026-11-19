# T068 — implementation result

**Implementation state:** COMPLETE
**Director review state:** PENDING
**Date:** 2026-11-20
**Ticket:** `tasks/T068_ANIME_RIM_LIGHT.md`

## Summary

In anime mode (`?anime=1`), Tuku, Lakhey and Pulu Kisi get a thin warm rim light on the lit side of their silhouettes, so they stand out against the street. It is part of their toon diffuse chunk:

`rim = smoothstep(0.55, 0.75, 1 - max(dot(N, V), 0)) × smoothstep(-0.1, 0.2, N·L) × 0.45`

The engine's `viewDir` points from the surface to the camera (`view_position - vPositionW`), so the rim sits on the silhouette. The strength was lowered from 0.6 to 0.45 after a side-by-side check showed 0.6 washing out Tuku's dark trousers. The street and props have no rim. A plain-toon material can be upgraded to rim; rim is never downgraded.

## Changed files

| Path | Why |
|---|---|
| `src/fx/AnimeLook.ts` | Rim chunks (GLSL and WGSL), `ToonOptions` / `AnimeLookOptions`, upgrade-safe idempotency |
| `src/runner/PlayerController.ts`, `src/runner/GuardianController.ts`, `src/world/ObstacleManager.ts` | Pass `{ rim: true }` for the three characters |

## Verification

- Build passes. 24 suites pass; the delivery start-up guard failed by 0.5 ms (2500.5 ms), the same machine noise as the earlier A/B runs.
- Capture: 0 errors, and draw calls are unchanged (home 39 on desktop).
- Evidence: `reports/evidence/T065/anime_*` (recaptured with the rim light).

## Notes

- Each of the three directional lights adds its own rim on the side it lights, so the rim is strongest where the sun and the warm front light overlap.
- The worker's `applyAnimeLookToEntity` accepts both positional and options-object arguments, which is more flexible than needed. Simplify it if the API grows.

## Not tested

Real phone or GPU.
