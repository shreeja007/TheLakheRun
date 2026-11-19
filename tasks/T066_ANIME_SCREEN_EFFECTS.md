# T066 — Anime screen effects (speed lines + impact flash), anime mode only

**Status:** AUTHORIZED (owner 2026-11-20: overnight autonomous improvement on branch `feat/t065-anime-look`)
**Dependencies:** T065 (`src/fx/AnimeLook.ts`, `ANIME_LOOK` flag); research `docs/ART_STYLE_ANIME_RESEARCH.md` §3.6 and §6
**Read:** `AGENTS.md`, this ticket, `src/fx/AnimeLook.ts`

## Objective

Add two anime-style screen effects that only appear with `?anime=1`: radial speed lines on key speed moments and a very short ink "impact frame" when Lakhey catches Tuku. Zero cost when idle and zero change without the flag.

## In scope

1. New module `src/fx/AnimeScreenFx.ts`, created once from `main.ts` only when `ANIME_LOOK` is true:
   - **Speed lines:** a full-screen `<canvas>` overlay (`pointer-events: none`, above the 3D canvas, below all HUD/menus) that draws ~40–60 thin tapered radial lines from the screen edges towards a clear centre (centre radius ≈ 35% of the short screen side, so Tuku and the lane ahead stay visible). Lines are white/cream with low alpha (≤ 0.35), randomised per frame for a flicker, and fade in/out. Canvas sized with `devicePixelRatio` (cap DPR at 2) and resized on window resize. When not active: canvas hidden (`display:none`) and no per-frame drawing.
   - `burstSpeedLines(seconds, intensity)` API. Trigger it from existing game events: speed-tier increase (~0.8 s), near-miss / skill callouts (~0.4 s, low intensity), Pulu Kisi charge lock-on (~0.7 s). Find the existing hooks in `src/game/GameManager.ts` / `src/main.ts` (search for near-miss, skill callout, speed tier, `onPuluKisiCharge`); add at most a small callback, do not change gameplay logic.
   - **Impact frame on the catch:** when the run ends by Lakhey's catch (and the Pulu Kisi hit), show an overlay for about 90 ms total: frame 1 white flash, frame 2 inverted ink look (`backdrop-filter: invert(1) grayscale(1) contrast(2.5)` where supported, otherwise a dark semi-transparent flash), then remove. It must not delay or block the existing catch sequence, game-over UI or input.
   - Drive timing from real time (`performance.now()` / dt), not frame counts, so it is frame-rate independent.
2. Accessibility: if `prefers-reduced-motion: reduce` matches or the existing reduce-shake setting (`src/game/Settings.ts`) is on, skip speed lines and replace the impact frame with a single soft 60 ms fade (no strobe). Never flash more than 3 times per second.
3. Pause / game-over / restart / tab hidden: speed lines stop and the canvas hides immediately; nothing keeps running in the background.

## Out of scope

Rim light, character or texture changes, new sounds, gameplay/score/collision changes, settings-menu UI, any change when `?anime=1` is absent. No edits to docs/, tests, scripts/, public/.

## Acceptance criteria

- [ ] `npm run build` passes; all existing suites still pass (anime off by default).
- [ ] With `?anime=1`: speed lines appear on a speed-tier change, near-miss and Pulu Kisi lock-on, keep the centre clear, and disappear completely afterwards (canvas hidden).
- [ ] The catch shows a ≤ 100 ms impact flash and the existing game-over flow is unchanged.
- [ ] Reduced motion: no speed lines, no strobe.
- [ ] No console errors; no measurable draw-call change (overlay is DOM, not 3D).

## Deliverables

`src/fx/AnimeScreenFx.ts`, minimal hooks in `src/main.ts` (and `GameManager.ts` only if an event hook is missing), short note in the final reply about which events trigger which effect.
