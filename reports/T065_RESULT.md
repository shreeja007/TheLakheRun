# T065 — implementation result

**Implementation state:** COMPLETE (spike)
**Director review state:** PENDING
**Date:** 2026-11-20
**Ticket:** `tasks/T065_ANIME_LOOK_SPIKE.md`
**Branch:** `feat/t065-anime-look` (not pushed)

## Summary

The game can now be viewed in a cel-shaded anime style by adding `?anime=1` to the URL. Without the flag, nothing changes. It uses the existing models only:

- **Toon lighting:** every lit street, prop, obstacle, collectible and character material uses two hard light bands (lit / shade) instead of smooth shading. Engine chunk `lightDiffuseLambertPS` is overridden per material (GLSL and WGSL). Tuned to threshold 0.4, edge 0.02, shade 0.35 after comparing three variants.
- **Ink outlines:** Tuku, Lakhey and Pulu Kisi get an inverted-hull outline that follows their animation (engine chunk `transformCoreVS` pushes vertices along normals; front-face culling). Lakhey's outline fades with him.
- Sky, particles, UI and transparent materials are not toon-shaded.
- `?anime=dark` (added after review R3-02): same look, but faces turned away from a light get no light from it, so shade sides are darker and contrast is higher.

Not built (later tickets): rim light, face shadow maps, anime re-modelled characters, painted textures.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/fx/AnimeLook.ts` | New: `ANIME_LOOK` flag, `applyToon`, `addInkOutline`, asset hook |
| `src/main.ts` | Init anime look after `app.start()` (flag only) |
| `src/runner/PlayerController.ts`, `src/runner/GuardianController.ts` | Toon + outline on Tuku / Lakhey; Lakhey outline joins the fade list |
| `src/world/RoadView.ts`, `StreetArt.ts`, `ObstacleArt.ts`, `ObstacleManager.ts`, `CollectibleManager.ts`, `BlessingManager.ts` | Toon on their materials; outline on Pulu Kisi |
| `scripts/capture-anime-look.mjs` | New: before/after capture with draw calls |
| `docs/ART_STYLE_ANIME_RESEARCH.md` | Research behind the spike (sources, techniques, plan) |

## Verification commands and results

- `npm run build`: passes.
- The full suite (24 suites, including the new `test:qa-fixes`) was run on Windows / headless Chrome with SwiftShader, preview on port 4380 with `RACE_TEST_HOOKS=1`. All pass in normal mode. The exception is `test:delivery`'s 2.5 s start-up guard, which fails intermittently. A/B runs show the same spread before and after these changes (2.3–3.5 s), so it's machine noise.
- `node scripts/capture-anime-look.mjs`: 0 page or console errors in either mode.

Draw calls (390×844 phone / 1280×800 desktop):

| Shot | Normal | Anime |
|---|---|---|
| Home | 39 / 37 | 41 / 39 |
| Ghat 210 m | 145 / 147 | 139 / 147 |
| Pine 350 m | 103 / 105 | 108 / 106 |
| Pulu Kisi | 127 / 123 | 119 / 126 |

All stay under the 170 budget. Outlines add only about 2 draws, because the characters are batched.

## Browser and device tests

- Tested: headless Chrome (SwiftShader) on Windows 11, phone and desktop viewports.
- **Not tested:** a real phone or GPU, Safari/iOS, WebGPU. The WGSL chunk copies compile only on WebGPU, which the game doesn't use today.

## Evidence

`reports/evidence/T065/`: `normal_*`, `anime_*` and `dark_*` for home, durbar, ghat, pine and pulu, plus `anime_*_speedlines.jpg` (T066) and `anime-look.json` (draw calls, effect states, errors).

## Assumptions, defects and blockers

- Outline width is in world units (0.02–0.025). Lines look thicker when the camera is very close to Lakhey.
- The toon bands show most on large flat walls. The low-poly characters change less; the outline does most of the "anime" work there.
- The GLB models already contain a `Mat_InkOutline` material, so Lakhey has some baked outline parts in both modes.

## Director approvals requested

1. Approve exploring the anime direction (proposed **D-020**) and say which mood you want: warm festival (current) or dark JJK-like.
2. Should the anime look become the default, an option in Settings, or stay a test flag?

## Suggested next ticket

Rim light on characters (anime-mode only), then a test on your Android phone. See `docs/ART_STYLE_ANIME_RESEARCH.md` §7.
