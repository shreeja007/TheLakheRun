# T079 — implementation result

**Implementation state:** COMPLETE (part 2 build, on `staging`, uncommitted)
**Director review state:** ACCEPTED 2026-12-11: the owner played the local preview and asked to release it (D-035, T080). Phone check still recommended
**Date:** 2026-12-11
**Ticket:** `tasks/T079_MENU_UI_CLEANUP.md` · decisions D-031, D-032, D-033, D-034 · design rules `docs/14_UI_DESIGN_SYSTEM.md` v1.0 · approved mockups `docs/ui-mockups/T079/`

## Summary

Every screen outside play now follows the approved proposal and the design system:
- **One look:**
  - shared tokens + classes in `src/ui/menu.css`
  - Rozha One titles, Baloo 2 text
  - wood/cream panels, one marigold main button per screen
  - drawn stroke icons, no emoji
- **Plain words** everywhere. No lane debug text, no ALL-CAPS sentences.

Screens:
- **Home:**
  - one card: Tuku line, title, one-line goal, Play, then How to play + Bazaar (+ Race a friend when a race server exists), controls hint, Best run, and a phone-only "Add to home screen" link
  - top right: only sound + Settings icons
  - running HUD hidden until play starts
- **Game Over:**
  - plain titles ("Lakhey caught you!"), one cause sentence + one "Tip:"
  - distance is the big number; Score / Coins / Best under it
  - missions as rows; "Run again" + "Bazaar"
- **How to play:**
  - "How to play · N of 6" with dots; short swipe/key hints
  - new last step "On the street": Sel Roti, Samay Baji, Prayer flags, Rolling pots, Pulu Kisi
  - the Bazaar field guide moved here
- **Settings:**
  - Sound / Controls / Comfort groups, toggle switches
  - the Friend Race note is hidden while races are unavailable
- **Bazaar:**
  - wallet chip, rank + next rank, missions with reward
  - 2x2 outfit cards
  - "Sel Roti charm" with the price on the buy button
  - Close always visible (short landscape too)
- **Pause:**
  - "Paused", missions, one Resume
  - sound + Settings icons stay (D-034)
- **Add to home screen, offline status, loading / error / no-JS:** rewritten in plain words.
- **Dialogs opened over Home:** solid panels on a dimmed scene. The Home card hides behind them.

**Not changed:**
- the running HUD and in-run warnings/banners, except the shared tease hint wording "speed boost"
- the Friend Race dialog
- gameplay, models and audio
- master / live site

## Who did what

| Step | Worker | Model / level |
|---|---|---|
| Spec, briefs, fonts download + provenance, review, all test runs, Best-format fix, this report | Claude | Opus 5.5 |
| Round A: menu.css, fonts wiring, Home, Game Over | Codex | gpt-6.2-sol, high, workspace-write |
| Round B: How to play, Settings, Bazaar, Pause, install, startup, Race-a-friend fit | Codex | gpt-6.2-sol, high |
| Round C: solid dialogs, Pause icons (D-034), single Resume, "crash" wording | Codex | gpt-6.2-sol, medium |

agy was not used: its quota runs out until about 2026-12-14.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/ui/menu.css` (new) | `@font-face`, colour/space/type tokens, shared classes (`.btn`, `.panel`, `.stat`, `.chip`, `.mission`, `.switch`, `.steps`, …), all menu screen layouts |
| `src/ui/fonts/` (new) | Rozha One + Baloo 2 Latin WOFF2, both OFL licence texts, `README.md` provenance (source URLs, sizes, SHA-256) |
| `index.html` | Menu markup for every screen; old menu CSS removed from the inline style block |
| `src/main.ts` | Game Over copy (cause + tip per ending), distance-first stats, Home best, state-based visibility of the top-right tools, dialog focus return |
| `src/ui/mobile.css` | Old menu rules removed (replaced by menu.css) |
| `src/ui/ControlsTutorial.ts`, `src/ui/FirstMinuteHints.ts` | Tutorial wording and the new "On the street" step. The tease hint shares the "speed boost" wording |
| `src/ui/BazaarPanel.ts`, `src/game/ProgressionManager.ts` | Bazaar layout and texts, rank names without "(420m+)", plain mission labels |
| `src/ui/SettingsPanel.ts` | Switch roles, focus return when opened from Pause |
| `src/ui/HomeScreen.ts` | Install and offline-status wording, phone-only install link |
| `src/multiplayer/FriendRace.ts`, `src/multiplayer/race.css` | "Race a friend" as a third quiet Home button. Settings race note hidden when unavailable |
| `scripts/pwa-build.mjs` | Puts the built `.woff2` files in the offline snapshot |
| `scripts/test-first-minute.mjs`, `scripts/test-ui-mobile.mjs` | Only assertions changed on purpose. See below |
| `docs/14_UI_DESIGN_SYSTEM.md`, `docs/ui-mockups/T079/`, `docs/10_DECISIONS.md`, `DECISIONS.md`, `tasks/*`, `docs/07_…` | Design record and decisions D-031..D-034 |

### Test edits (on purpose)

- **`test-first-minute`:**
  - exact "Play" name
  - new swipe hint
  - install link visible on touch only
  - tease hint says "4.5 seconds … speed boost"
  - checks the new 6th tutorial step
- **`test-ui-mobile`:**
  - **HUD:** checks that it is hidden on Home.
  - **Help:** How to play is only reachable from Home, so the paused-dialog check now opens Settings from Pause.
  - **Pause:** real clicks on the sound and Settings icons, with visibility, focus and state checks. Resume uses `#btn-resume`.
  - **Install and offline:** these steps now start from Home on a touch device, and the dialog texts are checked exactly.
  - **Update-waiting:** the message is read from `#offline-status` without opening the dialog, because the dialog is Home-only now. The test still checks the text, but its screenshot no longer shows the dialog.
- **`test-polish`:** unchanged in the end. Round B changed it, and round C restored it.

## Verification commands and results

All commands were run by Claude after round C, on the final source:

1. `npx tsc --noEmit` → PASS.
2. `npm run build` → PASS (normal loader).
   - CSS `37.20 kB` (gzip 8.39 kB)
   - `Offline game snapshot: 37 files, 6344219 bytes`
   - both `.woff2` files are in `offline-build.json`
3. Full 25-suite headless run against `vite preview` (port 4380, race plugin on, evidence sent to a scratch folder) → **`SUMMARY: 25 passed, 0 failed`**.
   - Suites: ui-mobile, hud, first-minute, home-standoff, movement, obstacles, hazard-clarity, settings, street-art, friend-race, escape-race, sensory-juice, blessings, shield-hit, characters, character-polish, rival-ghost, audio-headroom, environment, qa-fixes, polish, capture-anime-look, race-server, race-hosting, delivery.
   - `test-delivery`: median ready 1292.6 ms (≤ 2500), max cold visit 4,406,961 B (≤ 7,000,000), duplicate URLs 0.
   - `test-hazard-clarity` case G: 134 draw calls (limit 136.53).
4. Earlier runs:
   - Round A: 24/25. `test-home-standoff` failed because the Home card covered Tuku when Race a friend showed. Fixed in round B.
   - Round B: 24/25. `test-hazard-clarity` draw calls spiked once to 148. It passed on 2 re-runs (123).
5. No tracked evidence outside `reports/evidence/T079/` changed (checked with `git status`).

## Browser and device tests

- **Tested (automated):** Windows 11, Playwright 1.64.0 Chromium headless (SwiftShader).
  - desktop and emulated phone/landscape viewports: 320x568, 390x844, 667x375, 844x390, 1280x800
  - touch emulation where the suites set it
- **Not tested:** real Android/iOS phones, iOS Safari, a real Lakhey-vs-player feel test by a person. The owner's playtest is the acceptance step.

## Evidence

- `reports/evidence/T079/`: every screen at 390x844, 667x375, 320x568 and 1280x800.
  - Home: with and without Race a friend
  - Game Over
  - How to play: step 1, tease step, "On the street"
  - Settings: from Home and from Pause
  - Bazaar, Pause, Add to home screen
  - startup: loading, error, no-JS
- The round C fixes were captured again at 390x844 and 667x375. Their 1280x800 shots are from round B (before the solid-panel fix).
- **Offline download:** 6,277,178 → 6,344,219 bytes (+67,041 B, under the ~100 KB limit). Fonts are 18,176 + 33,188 B. The CSS bundle grew to 37.2 kB (8.4 kB gzip).

## Assumptions, defects and blockers

- **Update-waiting message:** the "Update ready" offline message lives in the Add to home screen dialog, which is now reachable only from Home on touch devices. Desktop players no longer see it. Installed players didn't see it before either.
- **Flaky check:** `test-hazard-clarity` case G (3D draw calls) failed once in the round B run: 148 vs a 136.53 limit, all three areas equal. It passed on both re-runs (123) and in the final run (134, limit 136.53). It's unrelated to menus (HTML only). The margin is thin, so this check can be flaky on a busy laptop.
- **Small phones:** at 320x568 the Home card still overlaps Tuku's lower legs a little, as in round A. The home-standoff test only checks 390x844, 844x390 and 1280x800.
- **Codex's build:** in its sandbox, Codex ran the build with Vite's runner loader. Claude ran the normal `npm run build` outside the sandbox: PASS.

## Director approvals requested

1. Play it and accept or ask for changes: desktop, then phone after a release.
2. Commit on `staging`: nothing is committed yet.
3. Later, a separate decision to release it to master / the live site.

## Suggested next ticket

- Return to the brain's next step: T075 item 6 (rath stutter on slow load) and the owner phone check.
- Optional later: the in-run HUD and warnings, which the design system doesn't cover yet.
