# T049 — Polish audit: find what makes the game feel unfinished

**State:** AUTHORIZED 2026-11-16 by the Game Director (direct instruction: "audit and find out what area needs improvement … it's feature rich but not polished").
**Base:** current branch (staging + T048). Do not switch branches, commit or push.
**Type:** AUDIT ONLY. Do **not** change anything in `src/`, `public/`, `server/`, `index.html` or existing scripts. Fix tickets come later, one at a time, after the director picks them.

## Goal

The game has many features (solo runner, three biomes, nine hazards, Tease, blessings/power-ups, friend race, ghost, escape race). The director's view: feature-rich, not polished. Find the specific things that make it feel rough to a **first-time player who knows nothing about Kathmandu**, rank them, and propose small fixes. Assume the next step is a free CrazyGames test, where strangers decide within a minute whether to keep playing.

## Read first

`AGENTS.md`, `audit.md` (T034), `reports/T044_RESULT.md` and `reports/evidence/T044/AUDIT_AND_DECISIONS.md`, `reports/T048_RESULT.md`. Do not re-report items those already fixed; do re-report anything they claimed fixed that is still broken (with evidence).

## How to look

Run the production build in a real browser with Playwright (preview on 127.0.0.1:4190, or Vite's preview API if the sandbox blocks the CLI, as in T048). Throwaway scripts go in `reports/evidence/T049/scripts/`. Look at the game, don't just read code.

Capture screenshots (keep total evidence under **5 MB**, JPEG quality ~70 is fine) at **390×844 portrait**, **844×390 landscape** and **1280×800**:
home, controls tutorial, first seconds of a run, each biome, each hazard type close to the player, a blessing/power-up moment, Tease, game over / results, settings, race/lobby screen (with no race server running), pause.

## Areas to cover

1. **First minute:** load-to-playable time, what the home screen asks of a new player, tutorial length, how quickly the first run starts, whether the first death is understandable, how fast retry is.
2. **Feature overload:** how many buttons, modes, badges, popups and words a new player sees in the first 3 runs. Which features compete for attention or are unexplained.
3. **Readability at speed:** can each hazard be identified and the correct action chosen in time at top speed (21 m/s)? Hazards that look alike, blend into the background, or appear too late. Deaths that feel unfair.
4. **HUD / UI consistency:** overlaps, clipped text, tiny tap targets (< 44 px), mixed fonts/colours/styles, inconsistent wording, safe-area/notch handling.
5. **Visual consistency:** art-style clashes between models, lighting/fog, z-fighting, pop-in, clipping (Tuku/Lakhey through scenery), flicker, empty or repetitive stretches.
6. **Audio:** levels and mix, too many simultaneous sounds, repetition fatigue, mute/volume correctness.
7. **Performance:** total download (compressed, as served), JS bundle size, draw calls and triangles per biome, frame time avg/p95 at desktop and with Chrome CPU throttling 4×, any hitches when biomes, blessings or races start.
8. **Robustness:** console errors/warnings during a 3-minute run, resize and orientation change mid-run, tab hidden/visible, storage blocked, race server missing.
9. **Code health — only where it causes bugs or blocks polish:** dead code paths, features wired twice, unused files in `public/` that get downloaded.
10. **Release readiness (list only):** root-absolute asset paths, iframe behaviour, service worker under a subpath, any asset in `public/` without a provenance record, `art-source/comparison_downloaded_*` origin.

## Required numbers (must appear in the report)

Load-to-playable ms (median of 3, cold cache) · bytes transferred on first load · JS bundle bytes (gzip) · draw calls per biome · frame time avg and p95 for a 60 s run at 1× and 4× CPU throttle · console errors and warnings count over a 3-minute run · count of UI elements visible on the home screen and during a run.

## Deliverables

- `reports/T049_POLISH_AUDIT.md`: a ranked findings table, **25 findings max**, columns: ID (P-01…), area, severity (**P0** broken/blocks release · **P1** hurts first impression · **P2** polish), what the player experiences, evidence (screenshot path, metric, or `file:line`), proposed fix, size (S < 1 h, M, L), needs director decision (yes/no). Then a short "Top 5 to fix first" list and suggested grouping of findings into 3–5 fix tickets.
- `reports/T049_RESULT.md` from `reports/REPORT_TEMPLATE.md`.
- Evidence in `reports/evidence/T049/` (≤ 5 MB).
- T049 row in `tasks/00_TASK_INDEX.md` set to REVIEW.

Every finding needs evidence. If you could not check something (real phone, Safari, feel), say so instead of guessing. Do not invent cultural claims.

## Done means

`npm run build` passes; `git status` shows changes only under `reports/`, `tasks/00_TASK_INDEX.md`. Final message under 150 words: number of findings by severity, the top 5 in one line each, anything not checked. No code.
