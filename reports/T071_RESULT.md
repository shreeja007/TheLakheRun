# T071 — Phase 3 implementation result (UI, HUD, UX & `F01–F05` Remediation)

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-12-04  
**Ticket:** `tasks/T071_UI_HUD_AND_UX_POLISH.md`

## Summary

Completed Phase 3 UI/HUD/UX polish on branch `feat/intensive-polish`, resolving UX audit findings `F01–F05`:

- **`F01` (Static-host Multiplayer Availability Note):** Added `#race-static-note` inside Settings (`index.html`, `src/multiplayer/FriendRace.ts`), automatically revealed when `/race/health` is unavailable while keeping `#btn-friend-race` hidden on the static Home card so the primary CTA remains focused and clean.
- **`F02` (Tease Risk/Reward Clarity):** Updated Tease action button label to `😜 Tease · Dare` with descriptive `title`/`aria-label`, cached state changes in `src/main.ts` while preserving `.keyboard-hint` `(T)` as a desktop-only child span, and sharpened the Step 5 warning in `src/ui/ControlsTutorial.ts`.
- **`F03` (`320x568` & `667x375` Compact HUD Layout):** Consolidated running header/feedback sizing under `@media (max-width: 380px)` in `src/ui/mobile.css`, hid `.keyboard-hint` across coarse/compact/short-landscape viewports, and prevented `#btn-tease` wrapping in short landscape (`667x375`).
- **`F04` (Kathmandu Festival Terminology):** Refined obstacle labels in the Game Over modal (`Festival Timber Barricade`, `Rolling Earthenware Matka`, `Sliding Temple Gate`, `Bazaar Supply Crates`).
- **`F05` (Live Uppercase Room Code Input):** Added cursor-preserving uppercase normalization and `text-transform: uppercase` on `#race-code-input` in `src/multiplayer/FriendRace.ts`.

## Changed files / assets

| Path | Why changed |
|---|---|
| `index.html` | Added `#race-static-note` inside Settings and `😜 Tease · Dare` accessible attributes/markup |
| `src/ui/mobile.css` | Compact `<380px` running HUD consolidation, short-landscape single-row action bar, `.keyboard-hint` responsive hiding |
| `src/ui/ControlsTutorial.ts` | Clearer risk warning for Step 5 Tease explanation |
| `src/multiplayer/FriendRace.ts` | Show `#race-static-note` when `/race/health` fails; live uppercase normalization on `#race-code-input` |
| `src/main.ts` | DOM-cached `#btn-tease` update preserving `.keyboard-hint` child span; Kathmandu festival obstacle copy |
| `tasks/T071_UI_HUD_AND_UX_POLISH.md`, `tasks/00_TASK_INDEX.md`, `reports/evidence/T071/` | Ticket spec, index update, and curated verification screenshots |

## Verification commands and results

- `cmd /c "npm run build"` -> exit `0`; `Offline game snapshot: 34 files, 5953710 bytes, version abbf43c953c4fd31`.
- Against `http://127.0.0.1:4380` (`RACE_TEST_HOOKS=1`, Chromium headless SwiftShader):
  - `node scripts/test-polish.mjs` -> PASS (`320x568`, `390x844`, `667x375`, `844x390`, `1280x800` visibility, road clearHeight, controls, pause/retry).
  - `node scripts/test-hud.mjs` -> PASS (`57/57` checks across `390x844`, `844x390`, `667x375`, `1280x800`, 0 overlaps).
  - `node scripts/test-ui-mobile.mjs` -> PASS (`18 checks passed`, offline SW, blocked storage, denied WebGL).
  - `node scripts/test-first-minute.mjs` -> PASS (`390x844`, `844x390`, `1280x800`, persistent Tease, food/multiplier, storage fallback).
  - `node scripts/test-settings.mjs` -> PASS (`Settings, vibration and best-marker checks passed`; `dialog320x568` `scrollable: false`, `doneVisible: true`).
  - `node scripts/test-friend-race.mjs` -> PASS (13/13 scenarios, 0 page errors).
  - `node scripts/test-escape-race.mjs` -> PASS (10/10 scenarios).
- Standalone hosting test (`node --test scripts/test-race-hosting.mjs`):
  - PASS (`3/3` subtests: `built`, `dev`, `preview`).

## Browser and device tests

- Tested: Chromium headless (Windows 11, SwiftShader WebGL) across `320x568`, `390x844`, `667x375`, `844x390`, and `1280x800`.
- Not tested: Physical Android / iPhone hardware touch playtest.

## Evidence

- `reports/evidence/T071/`: `milestone-320x568.png`, `milestone-667x375.png`, `P-01-after-390.jpg`, `settings-320x568.png`

## Assumptions, defects and blockers

- No UI regressions detected across all 8 UI/UX/Race verification suites.

## Director approvals requested

- Visual and wording acceptance for `😜 Tease · Dare`, static Settings multiplayer availability note, and harmonized Kathmandu obstacle labels.

## Suggested next ticket

- `T072` (Phase 4): VFX, Anime Distance Outlines, Audio Mix & Repository/Asset Hygiene.
