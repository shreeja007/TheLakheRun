# 14 — UI design system (menus)

**Status:** v1.0, approved by the owner 2026-12-10 (shape and fonts D-032; words, colours and layouts D-033).
**Visual reference:** T079 proposal canvas https://claude.ai/artifact/F3xZjwo7YnFxRV1qjxSUEs (private to the owner). After the build: screenshots in `reports/evidence/T079/`.
**Scope:** screens outside play: startup, Home, How to play, Settings, Bazaar, Pause, Game Over, Add to home screen. The running HUD and in-run warnings are not covered yet.
**Code:** tokens and shared classes live in `src/ui/menu.css` (created in T079 part 2). Never hard-code a colour or size that has a token.

## 1. Principles

1. **One main action per screen.** It's marigold and it's the biggest thing on the screen. Everything else is quieter.
2. **Plain words.** Short sentences, one name per thing (section 2). No ALL-CAPS sentences, no developer or debug text, no emoji on buttons.
3. **Festival, not app.** Warm carved-wood panels, marigold, cream. The game scene stays visible behind panels.
4. **Same building blocks everywhere** (section 7). Never style a one-off button or panel.
5. **Friendly and respectful.** Nonviolent words (D-005, D-024). Never claim the game is authentic or endorsed (D-017).

## 2. Words

| Thing | Say | Don't say |
|---|---|---|
| One attempt | run | challenge, dare |
| Main buttons | Play · Resume · Run again · Done · Next | CHALLENGE AGAIN, Resume run, ▶ Resume, retry |
| The chaser | Lakhey | the guardian (*Lakhey Dai* only in Tuku's line) |
| The player | you, Tuku | the runner |
| Money | coins | Brass Coins, a coin emoji alone |
| Shop | Bazaar | Festival Bazaar, Bazaar & Missions |
| Bought head start | Sel Roti charm (it gives a *start shield*) | Sel Roti Head-Start Charm, Head-Start |
| Moves | move left / move right · jump over · slide under | dodge lane, steer, vault |
| Tease reward | speed boost | speed burst, BOOST! |
| Record | Best (distance) | NEW PERSONAL BEST!, two different "best" numbers |
| Install | Add to home screen | Keep a shortcut, Install app |

- Talk to the player ("you"). Playful but short: one idea per sentence.
- Sentence case for titles and buttons ("Run again", not "Run Again").
- Units: "51.5 m", "20 coins", "3 seconds". No lane numbers like "CENTER (0)".
- Game Over gives the cause plus one tip: "You ran into a sliding gate." / "Tip: the sign shows the open lane. Go there early."

## 3. Colour tokens

| Token | Value | Use |
|---|---|---|
| `--wood` | `#1c120f` (93–96% opacity) | Panels and dialogs |
| `--wood-line` | `rgba(246,166,35,.35)` | Panel border |
| `--wood-soft` | `#5b4a40` | Switch off, dividers, inactive dots |
| `--cream` | `#fdf3e1` | Titles, main text |
| `--cream-2` | `#e9dcc6` | Body text |
| `--muted` | `#d6c3a5` | Hints, captions, labels |
| `--marigold` | `#f6a623` | Main button, section labels, selected item |
| `--marigold-edge` | `#b9730d` | 3D edge under the main button |
| `--ink` | `#2a1605` | Text on marigold |
| `--gold` | `#ffcf4a` | Coins, records (dark backgrounds only) |
| `--hazard` | `#ff8a73` on `rgba(226,74,51,.18)` | Things to avoid, always with a word or icon |
| `--scrim` | `rgba(20,12,10,.55–.6)` | Darkens the scene behind dialogs |

- **Allowed pairs:** cream on wood (16.7:1), ink on marigold (9.1:1), muted on wood (about 10:1).
- **Never:** gold on marigold (1.37:1); colour alone to carry a meaning.

## 4. Type

- **Fonts:**
  - **Rozha One** for titles only, 28 px and up.
  - **Baloo 2** (weights 500–800) for everything else, numbers included (`font-variant-numeric: tabular-nums`).
  - Both are self-hosted Latin WOFF2 files: Rozha One 18 KB, Baloo 2 33 KB (measured 2026-12-10). Load them with `font-display: swap` and cache them for offline play.
  - Licence: SIL OFL 1.1. Keep the licence text and a provenance note next to the files.
- **Scale** (size/line height, in px):

  | Style | Size/line | Font, weight |
  |---|---|---|
  | Home logo | 46/54 | Rozha One |
  | Screen title | 32/40 | Rozha One |
  | Big number | 56–60 | Baloo 2, 800 |
  | Main button | 22, 800 | Baloo 2 |
  | Secondary button | 17, 600 | Baloo 2 |
  | Body | 17/24 | Baloo 2 |
  | Small | 15/21 | Baloo 2 |
  | Section label | 14/20, 700 | Baloo 2, marigold |
  | Caption | 13/18 | Baloo 2 |

  Nothing is smaller than 13 px.

## 5. Space, shape, size

- **Spacing:** 4 · 8 · 12 · 16 · 20 · 24.
- **Panels:** padding 20, radius 22. On phones, 16 px from the screen edges; about 420 px wide at most on desktop. Respect safe areas (`env(safe-area-inset-*)`).
- **Touch targets:** at least 44 px.
  - Main button: 56–58 px tall, radius 16.
  - Secondary button: 48 px tall, radius 14.
  - Chips: fully round.

## 6. Icons

Simple stroke icons on a 24 px grid: 2–2.2 stroke width, round caps, `currentColor`. No emoji in the UI. Icon-only buttons need an `aria-label` (for example "Sound is on. Tap to mute").

## 7. Components (classes in `src/ui/menu.css`)

| Component | Class | Look and states |
|---|---|---|
| Main button | `.btn .btn--main` | Marigold, ink text, 3D edge. Hover: lighter. Pressed: moves down 2 px. `:focus-visible`: 3 px cream ring. Disabled: wood-soft with muted text. **One per screen.** |
| Secondary button | `.btn .btn--quiet` | Cream 6% fill, 1.5 px cream 35% border, cream text. Same states. |
| Icon button | `.btn-icon` | 44 px circle, wood 78%, cream icon. |
| Panel / dialog | `.panel` | Wood, wood-line border, radius 22, soft shadow. The Home card and every dialog use it (native `<dialog>` stays). |
| Title / section label | `.title` / `.label` | Rozha One / Baloo 2 14 px marigold. |
| Stat | `.stat` | Number (Baloo 2 700–800) above a muted caption. |
| Chip | `.chip` | Small, fully round label; gold for "New best!" and the wallet. |
| Setting row | `.row` + `.switch` or `input[type=range]` | Label (+ optional hint line) left, control right; switch is a checkbox with `role="switch"`; sliders use marigold. |
| Mission row | `.mission` | Text left, "0 / 3" right in muted tabular numbers. |
| Step dots | `.steps` | Current step a marigold bar, others wood-soft dots. |

## 8. Screens: what's on each one

| Screen | Main action | Everything else |
|---|---|---|
| Home | Play | How to play + Bazaar in the card. Sound + Settings icons top right. "Add to home screen" link (phones only). Best run. The running HUD is hidden. |
| How to play | Next (last step: Done) | Skip / Back. Step 6 = street guide. |
| Settings | Done | Grouped: Sound, Controls, Comfort. "Saved on this device." |
| Bazaar | (buy buttons sit next to their price) | Close is always visible, short landscape too. |
| Pause | Resume | Missions. Sound + Settings icons stay top-right (D-034: players can't reach Home mid-session). |
| Game Over | Run again | Bazaar. Distance is the big number; score, coins, best below. Top-right buttons hidden. |

## 9. Accessibility and test rules

- Keep existing element ids, roles and native elements (`<button>`, `<dialog>`, `<input>`), because the 25 test suites rely on them. When a visible text changes, update its exact-text test in the same change.
- Text contrast at least 4.5:1. Focus visible on everything. Enter/Space press buttons, Esc closes dialogs.
- Check every screen at 390x844, 667x375 (short landscape), 320x568 and 1280x800: nothing cut off or overlapping.
- UI motion respects `prefers-reduced-motion` and the "Less screen shake" setting.

## 10. Changing this system

- New tokens, fonts or word-list changes need the owner's OK and a line in `docs/10_DECISIONS.md`.
- A new screen uses existing components first. A new component is added here before it's built.
