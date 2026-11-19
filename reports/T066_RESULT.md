# T066 — implementation result

**Implementation state:** COMPLETE
**Director review state:** PENDING
**Date:** 2026-11-20
**Ticket:** `tasks/T066_ANIME_SCREEN_EFFECTS.md`

## Summary

Two anime screen effects, active only with `?anime=1`:

- **Speed lines:** a 2D canvas overlay with 40–60 thin radial lines that keeps the centre clear. Triggers: a speed-tier increase (0.8 s), a near-miss or clean vault/slide/gate/gust (0.4 s, faint), and Pulu Kisi lock-on (0.7 s). The canvas is hidden and draws nothing when idle; it stops on pause, game over, the catch and tab hide.
- **Impact frame on the catch:** about 90 ms total (white flash, then an inverted ink look via `backdrop-filter`, or a dark flash where unsupported). A 150 ms safety timer always clears it, even when frames are slow. It is limited to at most 3 flashes per second.
- **Reduced motion** (OS setting or the in-game reduce-shake option): no speed lines, and a single soft 60 ms fade instead of the flash.

## Changed files

| Path | Why |
|---|---|
| `src/fx/AnimeScreenFx.ts` | New overlay module |
| `src/main.ts` | Creates it only in anime mode; hooks speed tier, skill callouts and catch state; `window.__animeFx` debug handle |

## Verification

- Build passes; the full suite passes (anime off by default).
- Capture script (anime mode): speed-line canvas `block` while active and `none` after stop; impact overlay `block` and then `none` 250 ms later; no errors; no draw-call change (the overlay is DOM, not 3D).
- Screenshot: `reports/evidence/T065/anime_*_speedlines.jpg`.

## Not tested

Real phones, Safari (whether `backdrop-filter` invert works there), and how the flash feels at full speed on a real screen.

## Approvals requested

Do the speed lines and the catch flash feel right on a small phone screen, or are they too much?

## Suggested next ticket

Rim light (anime mode) and a real-phone pass.
