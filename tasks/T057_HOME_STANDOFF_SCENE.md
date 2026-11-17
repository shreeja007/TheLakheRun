# T057 — Home screen standoff: Lakhey's playful idle, Tuku teasing, chase starts on Play

**State:** AUTHORIZED 2026-11-17 by the Game Director ("on the play screen Lakhey should dance or something and the character teases Lakhey; when the user clicks Play the chase begins"). Motion design is pending director and cultural review.
**Base:** current branch `claude/staging-work` (includes T056). Do not switch branches, commit or push.

## What exists (read first)

A ready-screen standoff already exists but players don't notice it: see `reports/SUBWAY_SURFERS_TEASING_INTRO_RESULT.md`, `PlayerController.ts` (`isReadyStandoff`, standoff camera, 3-phase intro on Play) and `GuardianController.ts` (ready pose). Since T051 the home card sits over the middle of the screen, and in `reports/evidence/T049/home-390.jpg` / `reports/evidence/T051/` Tuku is a large close-up at the bottom and Lakhey is not visible at all.

## Rules

- Read `AGENTS.md` first. **Cultural rule:** Lakhey's motion must be a playful, energetic but **non-ritual** idle (bouncing on his feet, stomping, swaying, shaking his mane, pointing at Tuku, a "come here" gesture). Do **not** imitate or claim to reproduce the real Lakhey festival dance, sacred choreography or ritual objects' use. Write this in the report as needing cultural review.
- Touch `src/runner/PlayerController.ts`, `src/runner/GuardianController.ts`, home-screen layout in `index.html` / `src/ui/mobile.css` / `src/ui/HomeScreen.ts` / `src/main.ts` only as needed, a new `scripts/test-home-standoff.mjs`, `test:home` in `package.json`, `reports/T057_RESULT.md`, `reports/evidence/T057/`, T057 row in the index.
- Keep the T051 rules (one Play button, no bottom control bar on home). Keep the existing 3-phase Play transition timing (≈1.45 s first run, short intro on retries from T051). No new assets; animate existing rigs/parts procedurally. Framerate independent (use dt). No gameplay rule changes.

## Build

1. **Frame both characters.** On the READY/home screen, the camera shows Tuku and Lakhey facing each other, both fully visible and not covered by the home card, at 390×844, 844×390 and 1280×800. Move/shrink the home card (e.g. to the lower part of the screen in portrait, to one side in landscape) as needed; title and Play stay obvious.
2. **Lakhey playful idle loop** (2–4 s loop with some variation), reading clearly at phone size.
3. **Tuku tease loop** answering Lakhey (existing taunt wave/nod, plus e.g. a cheeky hop or "can't catch me" gesture), timed so they look like they react to each other.
4. **Play starts the chase:** on Play/tap/Space the existing transition runs (Tuku's dare leap → spin → sprint), Lakhey reacts (stomp/lunge) and starts chasing. Retry after a catch can skip the standoff (T051 short intro).
5. Respect `prefers-reduced-motion` (gentler loops) and pause the loops when the tab is hidden.

## Tests: `scripts/test-home-standoff.mjs` (must pass)

| Case | Expected |
|---|---|
| A | READY at each of the 3 viewports: projected screen boxes of Tuku and Lakhey both inside the viewport and not overlapped by the home card's box |
| B | Lakhey and Tuku key joints/positions change over 3 s (animation running), and loop (not drifting away) over 20 s |
| C | Play → state RUNNING; Tuku faces forward and Lakhey follows at normal distance within 2 s |
| D | Retry after a catch uses the short intro (≤ 0.5 s, T051 check) |
| E | Exactly one visible Play button; bottom control bar hidden on home (T051 rules still hold) |
| F | Frame-rate independence: idle pose at t = 2 s matches within tolerance when stepped at 30 fps vs 60 fps |

Evidence: home screenshots at the 3 viewports, 3 frames of the idle loop, and 3 frames of the Play transition (JPEG ~70, under 3 MB).

## Done means

1. `npm run build` passes.
2. Against a preview with race plugin and `RACE_TEST_HOOKS=1`: `test:home`, `test:first-minute`, `test:ui`, `test:hud`, `test:movement`, `test:hazard-clarity`, `test:shield`, `test:escape`, `node scripts/test-polish.mjs` (run from inside `reports/evidence/T057/`). Update any existing assertion this intentionally changes (e.g. home card position) and list it. Say exactly what you could not run.
3. `reports/T057_RESULT.md` with the motion description and the cultural-review note.
4. Final message under 150 words, no code.
