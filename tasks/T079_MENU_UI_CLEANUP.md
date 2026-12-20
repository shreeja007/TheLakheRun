# T079 — Menu cleanup: clear, minimal wording, theme fonts, clear buttons

**Status:** DONE: built 2026-12-11, accepted by the owner and released (D-035, T080). Report: `reports/T079_RESULT.md`.
**Milestone:** Polish
**Branch:** `staging`
**Dependencies:** D-031, D-032; T050, T071 (earlier HUD/UX polish)
**Design system:** `docs/14_UI_DESIGN_SYSTEM.md` (D-032): follow it for every change in this ticket
**Read:** `AGENTS.md`, `inbox/done/2026-12-10_claude_idea-menu-ui-cleanup.md` (what is wrong today, with evidence), `inbox/done/2026-12-10_codex_t079-menu-text-inventory.md` (every menu text with file:line, fonts, exact-text tests)
**Proposal (part 1):** design canvas https://claude.ai/artifact/F3xZjwo7YnFxRV1qjxSUEs (private to the owner): 7 phone screens over real game pictures + a word list / before-after page. Made 2026-12-10, waiting for owner approval

## Authorization

Owner, 2026-12-10: "a clean minimal UI where users easily understand what the buttons and text are for, and that matches the theme of the game", about the screens outside play only ("not the gameplay or when the game is in playing condition"). Owner chose "make it next" (D-031).

## Screens in scope

Home (incl. the top-right buttons), How to play (controls tutorial), Settings, Bazaar, Pause, Game Over (incl. the cause sentences in `src/main.ts`), the loading/startup panel.

## Out of scope

Gameplay, the running HUD and in-run warnings/banners, 3D scene and characters, new features, new screens, changing what the Bazaar sells (D-021 keeps coins, missions, charms, colour variants).

## Part 1 — Proposal (owner approves before any build)

1. Inventory of every player-facing text on these screens (file:line, current text).
2. Word list: one name per thing (game, Lakhey, coins, charm, rank, retry).
3. Before/after text for every screen: short, plain words, no ALL-CAPS sentences, no debug text, no developer words.
4. Fonts: at most 2 (one display face for titles only, one clean face for everything else incl. numbers). Free license (OFL) checked per font; self-hosted subset WOFF2.
5. Button order per screen: one main action, everything else quieter.
6. Mockup page with the proposal for the owner to look at, on desktop and phone.
7. (Part 1b, D-032) Write the 2-page design system guide `docs/14_UI_DESIGN_SYSTEM.md`. Done 2026-12-10 as a draft; its words, colours and layouts are approved together with the mockup.

## Part 2 — Build (only after approval)

- Create `src/ui/menu.css` (tokens + shared classes from `docs/14_UI_DESIGN_SYSTEM.md`) and move the menus onto it screen by screen: Home and Game Over first, then the others. Keep ids, roles, native elements and TypeScript handlers.
- Apply the approved text, fonts and layout. Update tests that check exact text (e.g. `scripts/test-first-minute.mjs`).
- Font files: license text + provenance record (AGENTS.md); cached for offline play.

## Rules

- D-005/D-024: friendly, nonviolent words. D-017: never claim authenticity or endorsement.
- Do not use a decorative font for small text, lists or numbers.

## Acceptance criteria (part 2)

- [x] `npm run build` passes; all 25 suites pass (timing suites re-run alone if the laptop is busy).
- [x] Screenshots of each screen at 390x844, 667x375 and 1280x800 in `reports/evidence/T079/`; nothing overlaps or is cut off.
- [x] No debug text (e.g. "CENTER (0)") and no developer words on any screen.
- [x] Offline download grows by no more than ~100 KB.
- [x] `reports/T079_RESULT.md` written; owner acceptance pending until the owner plays it.
