# Idea check: clean, minimal menu UI (2026-12-10, claude)

**Owner idea:** "a clean, minimal UI where players easily understand what the buttons and text are for, and that matches the game's theme". Scope = the menus only (Home, How to play, Settings, Bazaar, Pause, Game Over). **Not** gameplay or the running HUD.

## Already in the brain
- T050 HUD quick wins, T071 UI/HUD/UX polish (F01-F05): race note in Settings, Tease copy, compact HUD, festival words in Game Over causes, room code uppercase. Built, not owner-accepted.
- Nothing about menus has been parked or rejected.
- Rules that apply: D-017 (never claim authenticity), D-021 (keep coins, Bazaar, missions, charms, colour variants), D-024 (tone down combat words), AGENTS.md (license + provenance for any font).

## What the live site shows (OBSERVED, built-in browser 1024x768, 2026-12-10)
1. **Fonts:** three families mixed. Titles use Georgia (serif), body text uses the system sans, and many labels and all numbers use monospace (`index.html`, 10+ places). The monospace makes it look like a developer tool, not a festival.
2. **Home:** five top-right buttons of similar weight (Settings, Sound on, Bazaar, How to play, Add to home screen). "Add to home screen" shows on desktop too. "Sound on" doesn't say whether it's a state or a button. The running HUD (Distance 0m, Best, coins, Lakhey 4.2 m bar) is already on the Home screen. The Play card is small, in the bottom-left corner.
3. **Wording:** several names for one thing: "The Guardian's Challenge", "Challenge concluded", "CHALLENGE AGAIN", "Guardian caught up"; "Brass Coins" vs "Coins"; "Sel Roti Head-Start Charm" vs "Sel Roti - Absorbs 1 crash". "Alley Challenger" (the rank) is never explained. There is a lot of ALL CAPS.
4. **Game Over:** debug text "Caught on Sliding Temple Gate in CENTER (0)" (`src/main.ts:450`). Score (51) repeats distance (51.5 m), and both Best distance and Best score appear. Cause sentences run up to ~25 words.
5. **Settings:** technical text meant for developers, not players: "unlocks automatically when hosted with a race server (local Wi-Fi or LAN)".
6. **Bazaar:** dense. One panel holds missions, 4 outfits, the charm, a field guide and a slogan. Locked outfits have low contrast, and there's a filler line: "Pure skill & festival style!".

## Verdict
- **Verdict:** BUILD NOW as one small ticket (T079): wording + fonts + menu layout, no gameplay change.
- **Why:** the menus are the first thing every live player sees, and the job fits the phase ("Polish and owner review"). Risk is low: mostly text and CSS, no game logic.
- **Best path:**
  1. Proposal first, for owner approval before any build: a word list (one name per thing), before/after text for each screen, 2 fonts, button order per screen and one colour set, shown as a mockup page.
  2. After approval, Codex builds it. Update the tests that check exact text (e.g. `scripts/test-first-minute.mjs:99` 'Add to home screen'), run 25 suites, take screenshots at 390x844, 667x375 and 1280x800.
- **Fonts:** use 2 at most, one display face for titles only and one clean face for everything else, numbers included. Self-host subset WOFF2 files (~20-40 KB each), with `font-display: swap`, cached for offline. Add a provenance record (AGENTS.md).
  - Title candidates (Latin letters inspired by Devanagari): Rozha One, Vesper Libre (OFL), Gajraj One.
  - Text candidates: Baloo 2 (rounded, friendly), or keep the system sans (0 KB).
  - Check each font's license before use. Only Vesper Libre's OFL licence was confirmed in this search.
- **Cost:** proposal ~1 h of AI work; build ~1-2 h Codex + test suites; download grows by ~50-80 KB.
- **Risks:** text changes break exact-text tests (update them). A decorative font hurts readability if used beyond titles.

## Sources
- web.dev, Optimize web fonts: https://web.dev/learn/performance/optimize-web-fonts
- Game Developer, Selecting and optimizing type in games: https://www.gamedeveloper.com/game-platforms/sponsored-selecting-and-optimizing-type-in-games
- Xbox Accessibility Guideline 101 (text size): https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/101
- Fonts: https://fonts.google.com/specimen/Rozha%2BOne/about , https://fontsource.org/fonts/vesper-libre/about , https://fonts.google.com/specimen/Baloo+2/about
