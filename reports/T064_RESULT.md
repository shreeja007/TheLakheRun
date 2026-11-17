# T064 — implementation result

**Implementation state:** PARTIAL (audit complete; 5 of the top-6 fixes built; E-02 investigated and rejected; rest proposed)
**Director review state:** PENDING
**Date:** 2026-11-18
**Ticket:** `tasks/T064_ENVIRONMENT_AUDIT_AND_POLISH.md`
**Workers:** audit and build by Antigravity (Gemini 3.8 Flash High, effort high); supervisor (Claude) fixes: sky material API, batching revert, road texture scale, sandstone tint, test thresholds. Codex was not used.

## Summary

Audit: `reports/T064_ENVIRONMENT_AUDIT.md` (12 findings: 2 P0, 5 P1, 5 P2, with supervisor corrections at the top).

| ID | Change the player sees |
|---|---|
| E-01 lanes (P0) | Three lanes now read at a glance: light stone gutter strips (0.14 m) along both lane seams; the 3 m cross bars that dominated the road are toned down. |
| E-05 textures (P1) | New procedural textures from `npm run textures` (`scripts/generate-street-textures.mjs`, seeded, no third-party art): Newar-style running-bond brick with real mortar (two variants), warm grey-beige sandstone flags for the side terraces, slate road setts, mossy stone. UV repeats now follow surface size, so the "wooden plank" look is gone. |
| E-03 sky (P1) | A dusk sky dome (indigo zenith → rose/amber horizon, unlit, no fog, follows the camera, tinted per biome) replaces the black void; fog fades to the horizon colour; ambient fill slightly up. |
| E-04 palette (P1) | Slate road, beige terraces, brick/ochre walls, darker roofs: Lakhey's reds now stand out against the ground. |
| E-09 paths (P2) | Every texture URL goes through `assetUrl('models/textures/…')` (no leading slash), consistent with T054's subpath hosting. |
| E-02 batching (P1) | **Not changed.** The worker's per-biome batch groups raised draw calls ~40 % (Ghat 181, Pine 199); measured and reverted to the single group. The later-biome rise (≈106–156 vs 33–41 in the first street) varies with random content (raths, hazards, Lakhey up close) and is not caused by missing batching. |

Download: offline snapshot 7.58 MB → 7.66 MB (+80 KB of textures). Draw calls stay at the pre-T064 level (first street 33–41; later biomes 106–156 depending on content; before: 39 / 129–153).

## Changed files

| Path | Why |
|---|---|
| `src/world/RoadView.ts` | Lane gutters, toned bars, palette, UV repeats, relative texture URLs; batching kept as one group with a comment on why |
| `src/main.ts` | Sky dome, fog/clear colours, ambient fill |
| `src/world/ObstacleManager.ts` | Relative texture URLs only |
| `public/models/textures/tex_brick_dachi/aged, tex_road_sandstone/flagstone, tex_stone_mossy.webp` | Regenerated (7–28 KB each) |
| `scripts/generate-street-textures.mjs` | Texture generator (`npm run textures`) |
| `scripts/test-environment.mjs`, `package.json` | `npm run test:environment` |
| `reports/T064_*`, `reports/evidence/T064/` | Audit, result, evidence |

## Verification

`npm run build` passes. Full sequential regression on the race-enabled preview (`RACE_TEST_HOOKS=1`): see `reports/evidence/T064/regression-summary.txt`.

`test:environment`: A no absolute `'/models/` texture paths in `src/`; B draw calls per biome ≤ 170 at 390×844 (regression guard: catches the rejected 181–199 version); C sky dome enabled with `useFog = false`; D regenerated textures 4–45 KB; E no page errors, evidence frames saved.

## Browser and device tests

- Tested: headless Chrome (SwiftShader) on Windows 11, 390×844 and 1280×800.
- Not tested: physical phones, Safari/Firefox, real GPU frame times, colour on real displays.

## Evidence

`reports/evidence/T064/before/` and `after/`: per-biome phone and desktop sheets, `before-vs-after-phone.jpg`, texture sheets, draw-call JSON.

## Not done / proposed

- E-07 desktop side emptiness (wide 16:10 view shows open terraces): needs more facade/props or a desktop FOV decision.
- E-08 flat river water, E-10 hurdle contrast on the slate road (check in play: the road is now lighter grey), E-11 procession draw calls.
- E-06: nine unused files (~7.5 MB) in `public/models` inflate deploy size only (not player downloads); `lakhey_blockout_v01.glb` is a live fallback. Removing the rest is a hygiene choice for you.
- The road now reads smoother and more "paved"; if you want a rougher old-stone street, the sett texture contrast can go up.

## Director approvals requested

1. The dusk sky and the new palette (beige terraces, slate road): does it still feel like your festival night?
2. Lane gutter strips: readable but not too "highway-like"?
3. Whether to remove the unused `public/models` files (E-06).

## Suggested next ticket

Phone playtest of T063 + T064 together (feel of the close-chase camera, sky/palette on a real screen), then a small follow-up for E-07/E-10 if needed.
