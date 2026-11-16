# T053 — Audio headroom (T049 P-05)

**State:** AUTHORIZED 2026-11-16 under the director's overnight delegation to fix all T049 findings. Listening acceptance is the director's.
**Base:** current branch. Do not switch branches, commit or push.
**Source:** `reports/T049_POLISH_AUDIT.md` P-05; measurement method in `reports/evidence/T049/scripts/supplement.mjs` and results in `reports/evidence/T049/supplement.json`.

## Rules

- Read `AGENTS.md` first. Touch `src/audio/SoundManager.ts`, tests in `scripts/`, `package.json` (test entry), `reports/T053_RESULT.md`, `reports/evidence/T053/`, the T053 row in the index.
- Keep all sounds procedural; no audio files, no new music. Keep the relative balance between music and effects buses and the existing volume sliders/mute behaviour.

## Change

Give the master output headroom so the summed signal stays below full scale: lower master gain as needed and add a limiter/compressor stage (Web Audio `DynamicsCompressorNode` or equivalent) just before the destination; where specific overlapping effects (Tease + reward + bells) stack, reduce their individual peaks rather than squashing everything. Sound should stay lively, not quiet.

## Tests (new `scripts/test-audio-headroom.mjs`, `test:audio`; must pass)

Reuse T049's analyser method (tap after the final stage that feeds the destination).

| Case | T049 value | Required |
|---|---|---|
| Normal 20 s run: peak abs | 1.685 | ≤ 0.95 |
| Normal run: samples above 1.0 | 1,542 | 0 |
| Overlapping Tease + reward + pickup: peak abs | 1.946 | ≤ 0.95 |
| Normal run RMS | 0.244 | ≥ 0.12 (not made much quieter) |
| Mute | 0 | still 0 within 500 ms |
| Music slider 0 / effects slider 0 | 0 on that bus | unchanged behaviour |

## Done means

1. `npm run build` passes.
2. Against a preview (or fallback): `test:audio`, `test:settings`, `test:sensory`, `test:blessings`, `test:ui`, `test:movement`, `test:hud`, `test:first-minute`, `test:hazard-clarity`, `test:race`, `test:escape`. Say exactly what you could not run.
3. `reports/T053_RESULT.md` with a before/after table; note that real listening on phone speakers/headphones is untested. Index row → REVIEW.
4. Final message under 150 words, no code.

## Worker note (Gemini)

You have **no shell access** in this run: do not try to run any command (npm, node, git, etc.); any attempt ends your run. Use only your file read/search/edit tools. Do the code change, write `scripts/test-audio-headroom.mjs` following the patterns of `scripts/test-sensory-juice.mjs` and `reports/evidence/T049/scripts/supplement.mjs`, add the `test:audio` script to `package.json`, write `reports/T053_RESULT.md` and set the T053 index row to REVIEW. The supervisor runs the build and all tests and will send you any failures. In the report, list the tests as "not run by worker".
