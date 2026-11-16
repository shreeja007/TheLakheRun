# T051 — First-minute clarity (T049 P-02, P-04, P-08, P-11, P-14, S-1, S-3)

**State:** AUTHORIZED 2026-11-16. The Game Director delegated the overnight fix of all T049 findings to the supervisor ("you are on your own for this night … fix all of the audit problems"). The choices below are the supervisor's defaults and remain **pending director acceptance**; record them as proposals in the report, not in `docs/10_DECISIONS.md`.
**Base:** current branch (includes T050). Do not switch branches, commit or push.
**Source:** `reports/T049_POLISH_AUDIT.md` and the "Supervisor review" section of `reports/T049_RESULT.md`.

## Rules

- Read `AGENTS.md` first. Touch only UI/presentation code: `index.html`, `src/ui/*`, `src/main.ts`, `src/game/GameManager.ts`, `src/game/Settings.ts`, `src/ui/SettingsPanel.ts`, `src/runner/PlayerController.ts` (P-14 intro length only), tests in `scripts/`, `package.json` (test entry only), `reports/T051_RESULT.md`, `reports/evidence/T051/`, the T051 row in `tasks/00_TASK_INDEX.md`.
- Do **not** change Tease timing/balance, scoring, power-up effects, hazards, speeds, race rules, art or audio. Explain what exists; don't add mechanics.
- Keep the existing visual style. Keep keyboard, swipe and button controls all working. Wording: short, plain English, no cultural claims beyond names already in the game.
- Any new "seen once" flag uses the existing safe storage wrapper and must work when storage is blocked (then just show the hint each session).

## Changes

1. **P-04 One clear start.** Home screen shows one primary Play action (the card's). The bottom control bar (LEFT/JUMP/SLIDE/RIGHT, Tease, second Play) is **hidden on the home screen** and appears when a run starts. Settings, sound, How to play stay reachable. Replace the five hint pills with one short line that matches the device: touch "Swipe to dodge, jump and slide", otherwise "Arrow keys or WASD · Space to jump".
2. **S-1 Movement buttons on touch.** During runs on touch devices the four movement buttons are **hidden by default**; Tease and Pause stay. Add a settings toggle "Show on-screen buttons" (default off on touch, on for non-touch), persisted like other settings. Swipes keep working either way.
3. **P-02 Teach Tease.** First time a player presses Tease (per storage, or per session if storage is blocked), show the real rule in one short line, taken from the code constants, e.g. "Lakhey comes closer — clear the next hazard within 4.5 s for a speed burst". During every dare, the action line ("Clear the next hazard!") shows with priority over routine location/record messages. Add one Tease page to How to play. Do not add it to the first-run tutorial flow.
4. **P-08 Food pickups say what they do.** Samay Baji shows its effect in plain words (from the code: Lakhey stops for ~2.8 s to eat, giving you a lead). Sel Roti shield shows "Blocks one crash". Keep the names.
5. **S-3 Explain `2x`.** Read how the multiplier works. The first time it appears in a session, show one short line saying what it is and how to keep it (truthful to the code). Optionally a tiny progress ring if one already exists in telemetry (`multiplierProgress`); no new rules.
6. **P-11 Rename.** "Home screen" button → "Add to home screen". Dialog content unchanged.
7. **P-14 Shorter retry intro.** First run of a page session keeps the full 1.45 s intro swoop; retries use a short intro (≈0.4 s) or skip straight to the run camera. No change to when hazards spawn relative to the player's start.

## Tests (new `scripts/test-first-minute.mjs`, `test:first-minute` in package.json; must pass)

| Case | Expected |
|---|---|
| A | Home at 390×844 touch, 844×390 touch, 1280×800: exactly one visible Play button; bottom control bar hidden; settings, sound and How to play visible; hint line matches device type |
| B | Run started on touch: LEFT/JUMP/SLIDE/RIGHT hidden, Tease and Pause visible; swipe left still changes lane |
| C | Toggle "Show on-screen buttons" on → buttons visible in run; reload → still on; storage blocked → toggle works for the session |
| D | Run started at 1280×800 without touch: movement buttons visible |
| E | First Tease press shows the rule text containing "4.5"; second press in same storage does not; during a dare the action line is visible even when a location banner fires at the same time |
| F | Samay Baji pickup text mentions Lakhey stopping; shield pickup text says it blocks a crash |
| G | First `2x` shows the explanation once per session |
| H | "Add to home screen" visible in the menu; "Home screen" exact label gone |
| I | First run intro ≈1.45 s; retry intro ≤ 0.5 s (measure time from retry to normal run camera) |

Evidence: before/after JPEGs (quality ~70) of home, a run, the Tease hint, the pickup text at 390×844; total ≤ 3 MB.

## Done means

1. `npm run build` passes.
2. Against a preview on 127.0.0.1:4190 (or the Vite preview API fallback): `test:first-minute`, `test:hud`, `test:ui`, `test:movement`, `test:obstacles`, `test:settings`, `test:sensory`, `test:blessings`, `test:race`, `test:escape`, and `node scripts/test-polish.mjs` run from inside `reports/evidence/T051/`. If an existing test asserted old behaviour this ticket intentionally changes (e.g. visible home buttons), update that assertion and list each one in the report. Say exactly what you could not run.
3. `reports/T051_RESULT.md` from the template, listing every default choice made here as "pending director acceptance"; T051 row in the index set to REVIEW.
4. Final message under 150 words, no code.
