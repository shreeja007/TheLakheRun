# Idea check: a UI/UX design system for Lakhey Run (2026-12-10, claude + codex)

**Owner idea:** before building T079, make a UI/UX design system as a record of how we design, and use components if they make the UI more polished. Research other games and the internet, discuss with Codex, then decide.

## Already in the brain / repo (OBSERVED)
- No design system, style guide, tokens or CSS variables. `docs/07_AUDIO_UI_AND_ACCESSIBILITY.md` has only a few UI lines.
- No UI library (dependencies: playcanvas, ws). Menus are HTML in `index.html` (~1,100 lines, big inline style block) + `src/ui/mobile.css` + `src/multiplayer/race.css`. TypeScript binds markup by id.
- Informal "components" already exist but differ in look: `.retry-btn` (main button), `.sub-btn`, `.audio-btn`, `.mobile-dialog`. Codex found three different dark panel styles (cards, dialogs, Friend Race dialog) and inline CSS that `mobile.css` overrides.
- Tests find menus by role/name and by id (e.g. `scripts/test-settings.mjs:140` uses `document.getElementById`), so ids and roles must stay.

## What others do (research)
- Game teams keep a **UI style guide**: colours, fonts, icons, buttons, panels, often with named "tokens" (one place that defines each colour and size) and a short list of reusable components with their states. Examples: the Kosmograd/Project Moon guide (foundations, components, panel examples), Riot's shared League client UI, a Unity UI Toolkit design system.
- PlayCanvas documents plain HTML/CSS overlays for menus, which is what this game already does.
- Menu patterns: one dominant main button (Play / Run again), quick restart from game over, pause overlays reuse the main menu's button style.
- Components in plain web projects: tokens as CSS custom properties + CSS classes work without any framework. Web Components or a library (Lit ~5 KB, Preact ~3 KB) add code, build/test changes and Shadow DOM rules. They're worth it for complex, stateful UI, not for ~7 mostly static screens.

## Claude vs Codex
| Topic | Claude | Codex | Result |
|---|---|---|---|
| Framework / Web Components | No | No | **Agree: no** |
| Components | Yes, as named HTML+CSS patterns with tokens | Yes, shared classes + CSS custom properties in one `src/ui/menu.css` | **Agree** |
| Size of the "system" | Small | "Two-page guide; a full design system is overkill" | **Agree: small** |
| Where the record lives | Separate doc + dev-only style page | Inside `docs/07`, T079 mockup as visual reference | **Separate short doc `docs/14_UI_DESIGN_SYSTEM.md`, linked from docs/07** (easy to find, one file per UI ticket). Style page parked; the canvas + build screenshots are the visual record |
| Body font | Baloo 2 (fits the theme) | System font (easier to scan dense rows, one font file fewer) | **Owner decides.** Measured: Baloo 2 latin, all weights = 33 KB; Rozha One = 18 KB |
| Game Over main number | Score | Distance (score includes skill bonus; ranks, missions and HUD use distance) | **Codex is right: distance big, score small** |
| Bought item name | "start shield" | "Sel Roti charm" (item) + "start shield" (what it does) | **Take Codex's** |
| Colours | wood, cream, marigold, gold | keep them; never gold on marigold (1.37:1); hazard red always with a word/icon | **Agree, add the rules** |
| Bazaar | | Close always visible in short landscape; price next to the buy button | **Add** |

## Verdict
- **Verdict:** BUILD NOW as part of T079 (part 1b, before the build), small: a 2-page guide + one CSS file of tokens and shared components.
- **Why:** the owner wants one record of how the UI is designed, and workers need one file to follow. Polish comes from using the same few building blocks everywhere, not from a framework.
- **Best path:**
  1. `docs/14_UI_DESIGN_SYSTEM.md` (2 pages): principles, word list, colours with allowed pairs, 2 fonts and a type scale, spacing/radius/touch size, icons, components with states (main/secondary/icon button, panel/dialog, stat, chip, setting row with switch/slider, mission row), action order per screen, accessibility + test rules, font provenance.
  2. During the T079 build: `src/ui/menu.css` with the tokens and shared classes, screen by screen (Home and Game Over first), keeping ids, roles and TypeScript handlers.
  3. Visual record: the proposal canvas now; screenshots at 390x844, 667x375 and 1280x800 after the build.
- **Cost:** guide ~1 h (Claude); no extra build time beyond T079; 0 KB library code; fonts ~51 KB (or ~18 KB with a system body font).
- **Parked:** a dev-only style page (`viewer_ui.html`) showing every component; a claude.ai Design System page. Only worth it if the UI grows.

## Sources
- Kosmograd UI style guide: https://mfgoes.github.io/redshiftlabs/moon/UI_STYLE_GUIDE.html
- Unity UI Toolkit design system: https://github.com/sinanata/unity-ui-toolkit-design-system
- Game UX style guide (Game Developer): https://www.gamedeveloper.com/game-platforms/game-ux-style-guide-why-do-you-need-one-
- Riot, League client UI: https://www.riotgames.com/en/news/under-hood-league-client%E2%80%99s-hextech-ui
- PlayCanvas HTML/CSS UI: https://developer.playcanvas.com/user-manual/user-interface/html-and-css/
- Design tokens + web components (U-M): https://design-system.lib.umich.edu/design-and-development/design-tokens-and-web-components/
- Martin Fowler, design-token UI architecture: https://martinfowler.com/articles/design-token-based-ui-architecture.html
- Apple, designing for games: https://developer.apple.com/design/human-interface-guidelines/designing-for-games/
- GameAnalytics, game UI that converts: https://www.gameanalytics.com/blog/how-to-make-your-game-ui-shine-and-increase-conversions
- Game UI Database (reference screens): https://www.gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots
- Font licences (OFL 1.1): https://github.com/google/fonts/blob/main/ofl/rozhaone/OFL.txt , https://github.com/google/fonts/blob/main/ofl/baloo2/OFL.txt
