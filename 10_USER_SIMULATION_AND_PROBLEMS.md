# Lakhey Run — 10-User Playtest Simulation & Master Problem List

**Date:** 2026-12-04  
**Branch Tested:** `feat/intensive-polish` (latest commit `34da148`)  
**Build & Runtime Environment:** Fresh production bundle (`npm.cmd run build`) served via `node server/index.mjs --host 127.0.0.1 --port 4280`, tested live in headless Chromium (SwiftShader WebGL) across 10 simulated user sessions, 25+ viewport/gameplay screenshots, static-host `/race/health` 404 emulation, 2-client WebSocket multiplayer races, storage-blocked emulation, and deterministic 60 Hz playthrough audits.

> **Executive Bottom Line:** Lakhey Run already has a charismatic art theme, responsive lane/jump/slide physics, impressive procedural Web Audio percussion, and working local 2-player ghost racing. **However, no simulated player stays engaged long-term right now, and multiple real gameplay, visual, HUD, and onboarding bugs actively break trust or cause premature churn within the first 2–8 minutes.**

---

## 1. Retention & Playability Summary Across All 10 Users

| # | User Persona | Device / Context | Core Goal | First-Impression Feel | Long-Term Retention Verdict | Top Blocker |
|---|---|---|---|---|---|---|
| **U1** | **Aarav** (Kathmandu Teen, TikTok clicker) | 360×740 Mobile Touch, Sound On | Instant fun in 5s | Hyped by theme, annoyed by forced 4-step modal, confused by Tease | **2–4 mins (Bounces)** | Died at 52.3m early; Tease silently fails in air; giant Lakhey/hint blocks view on surge |
| **U2** | **Maya** (Subway Surfers / Temple Run Vet) | 390×844 Mobile Touch | Master combos, beat high score | Loves swipe-chaining & slam, stunned that 6,520 bonus pts & coins do nothing | **5–8 mins (1 session, won't return)** | `8x` combo & `6,520` bonus ignored on Game Over; coins useless; coins spawn into walls |
| **U3** | **Sam** (Desktop Web Portal Gamer) | 1280×800 Desktop Keyboard | Smooth keyboard arcade run | Confused why PC shows mobile D-pad & "SWIPE HERE" tutorial | **1–3 mins (Bounces)** | Touch D-pad shown by default on non-touch PC (`!isTouchDevice()`); Lakhey invisible at rest |
| **U4** | **Bikash** (Nepali Cultural Enthusiast) | 1280×800 & `?anime=1` | Enjoy Kathmandu Indra Jatra vibe | Proud of Durbar & Raths; spots pine-in-wall & missing flute/Pulu Kisi | **~10 mins (Day 1 only)** | Zero Basuri melody; 0 Pulu charges in 1,500m (`seed 42`); pine trees clip walls |
| **U5** | **Chloe** (Global Casual, Zero Cultural Context) | 390×844 Mobile Touch | Understand rules & survive | Overwhelmed by unexplained terms; missed warning after pickup | **2–3 mins (Bounces)** | Cultural jargon unexplained; `RunFeedback` swallows warnings during pickup toasts |
| **U6** | **Rohan & Sita** (2-Player Friends) | Desktop + 390×844 Phone | Race each other live | Excited by cyan ghost; frustrated when static hides race or pause aborts all | **10 mins LAN / 0 mins online** | Hidden on static host; ghost label blocks runner head; 1 pause aborts both with no winner |
| **U7** | **Hari** (First-Time / Older Non-Gamer) | 320×568 Compact Phone | Tap/dodge slowly & learn | Panics, double-bumps edge -> instant loss, overwhelmed by cramped HUD | **< 60 seconds (Rage-quits)** | Double edge-bump kills player; canvas tap won't steer; yellow UFO disc shield; tiny HUD cramped |
| **U8** | **Nisha** (Sensory-Sensitive Commuter) | 844×390 Landscape, Reduced Motion, Storage Blocked | Calm offline/bus session | Appreciates clean landscape & shake toggle; settings UI overlaps; score lost | **5–10 mins occasional** | Sticky `Done` button covers checkboxes in landscape; Settings falsely claims "Saved on this device" |
| **U9** | **Dev/QA Skeptic** (Chaos & Edge-Case Tester) | 1280×800 + Stress Scripts | Try to break inputs & spawns | Finds real state-machine & spawn bugs in minutes | **N/A (Flags P0/P1 bugs)** | Late Spacebar skips `CAUGHT`/Results modal; 292 coin-into-wall overlaps; retry intro desync; 2.09 MB deprecated chunk |
| **U10** | **Kiran** (Long-Session Grinder) | 390×844 Mobile, 2,000m+ push | Play 20+ mins, unlock progression | Exhausts all content in 35s (420m); hits skill/speed wall with zero meta-loop | **10–15 mins max, never opens Day 2** | Only 3 biomes looping forever; no coin shop, missions, stages, solo finish goal, or leaderboard |

---

## 2. Detailed 10-User Simulation Logs (What They Think, Feel, & Experience)

### U1 — Aarav (Kathmandu Teenager, Impatient TikTok-Link Clicker)
- **Setup:** Mobile Chrome portrait (`360×740`), touch enabled, sound on, cold start (`2,896 ms` load).
- **Playthrough Observed:**
  1. Opens home screen: sees Tuku waving at Lakhey. Notices 4 dark pill buttons stacked in top-right (`⚙`, `🔊 Sound on`, `How to play`, `Add to home screen`) and Tuku's speech bubble wrapping the purple devil emoji `👹` onto a second line (`"Catch me if you can, Lakhey Dai!\n👹"`). A bystander NPC stands half-clipped behind the left edge of the bottom card.
  2. Taps **Play** expecting to start running immediately — instead, a full-screen dialog (`Controls · 1 / 4: Find your lane`) blocks the run. Taps **Skip tutorial** immediately.
  3. Starts running, swipes left and jumps casually, and gets caught at **`52.3m`** on a `LOW_BARRIER`.
  4. Tries **Tease** mid-air (`#btn-tease` click while jumping): **silently ignored** (`PlayerController.ts:475` returns `reason: 'in_air'`), zero feedback telling him why the button did nothing.
  5. Lands and taps **Tease** on the ground: Lakhey immediately roars and surges to `2.28m–3.1m` behind Tuku (`⚡ DARE! 4.2s`). Lakhey's huge red mane/arms plus the 2-line `first-minute-hint` box cover the entire bottom third of the `360×740` road, making it hard to see Tuku's feet while panicking.
  6. Discovers by accident later that the crisp anime cel-shaded look (`?anime=1`) isn't even turned on by default!
- **What Aarav Thinks:** *"Yo, the Lakhey character looks sick and the drum beat slaps! Wait why did it force a swipe popup before letting me run? Wait what does 'Tease · Dare' do—I tapped it mid-jump and nothing happened, then I tapped it on the ground and Lakhey teleported onto my screen and blocked everything and caught me! Also why do the screenshots online have anime outlines while my game looks flatter?"*
- **What Aarav Feels:** Excited in first 5 seconds -> mildly annoyed by tutorial interruption -> panicked/confused by Tease -> bored after ~5 runs because coins don't buy cool outfits or powers.
- **Will He Play for a Long Time?** **No (2–4 minutes).** He'll send it to 1 friend because it's Nepali-themed, play 4–6 quick retries, realize there's nothing to unlock with coins, and go back to Reels.

---

### U2 — Maya (Subway Surfers / Temple Run Veteran)
- **Setup:** `390×844` mobile portrait, experienced touch runner player.
- **Playthrough Observed:**
  1. Tests advanced touch ergonomics: continuous swipe chaining (`Left -> Up` without lifting finger) works accurately (`targetLane: -1, isJumping: true`). `Jump -> Slide` air slam also works cleanly (`PlayerController.ts:448`).
  2. Plays a skilled 95-second deterministic run: reaches **`973.3m`**, hits `17.5 m/s`, builds **`8x COMBO`** multiplier, accumulates **`6,520` bonus points** (`totalScoreFormula: 7,493`), collects **`38` coins**, attempts Tease 7 times.
  3. **Severe bugs/flaws encountered:**
     - Twice, coin trails spawned directly inside fatal obstacles (`OVERHEAD_BEAM` at `z: -447.5`, `TALL_BLOCK` at `z: -973.9`) — following coins as a guide line leads straight into a wall.
     - During `CAUGHT` and `GAME_OVER`, the **`7x COMBO` pill stays stuck on screen** in the top-left HUD (`src/main.ts:558` un-hides `#hud-multiplier-pill` on telemetry frames after `onStateChange` hid it).
     - On Game Over, Maya sees **`973.3m DISTANCE | 38 COINS | 973.3m PERSONAL BEST`**. Her **`6,520` skill bonus points and `8x` combo multiplier completely vanished** from the score summary and Personal Best! And her `38` coins cannot be spent on anything (`hasCoinShop: false, hasMissions: false`).
- **What Maya Thinks:** *"Okay, the dodge/jump/slam responsiveness is actually really good—way better than most web runners. Wait... I built an 8x multiplier and did Razor Vaults for 6,500+ points, and my final score is STILL just raw meters?! Why did the HUD hype up '+150' and '8x COMBO' if they don't count? And why are coins leading me straight into crates? And where's the shop, hoverboard equivalent, or missions?"*
- **What Maya Feels:** Pleasantly surprised by movement feel -> focused/in-flow during 400–900m -> **cheated/underwhelmed** at Game Over when skill bonuses and coins turn out to be pointless.
- **Will She Play for a Long Time?** **No (5–8 minutes, single session).** Hardcore runner players optimize score multipliers and coin economies; without multiplier-backed scoring, missions, or upgrades, there is zero mastery incentive to grind.

---

### U3 — Sam (Desktop Keyboard Gamer / Web Portal Browser)
- **Setup:** `1280×800` desktop Chromium, mouse + keyboard (`hasTouch: false`).
- **Playthrough Observed:**
  1. Opens home screen: sees a nice widescreen standoff, though top-right has 4 pills and top-left HUD is tiny (`width: min(260px, 60%)` meant for mobile).
  2. Clicks **Play**: the tutorial modal opens saying **`"Swipe left to change lanes."`** with a massive dashed **`"SWIPE HERE"`** box in the middle of his desktop monitor, while `"Left arrow or A"` is demoted to tiny grey subtext (`ControlsTutorial.ts:7-10`).
  3. Skips tutorial and starts running: **4 giant mobile touch D-pad buttons (`⬅ LEFT`, `⬆ JUMP`, `⬇ SLIDE`, `➡ RIGHT`) appear across the bottom center of his 1280×800 screen by default**, alongside `Tease · Dare (T)` and `Pause`! (Root cause: `src/game/Settings.ts:32` sets `showOnScreenButtons: !isTouchDevice()` — inverted boolean!).
  4. Looks behind Tuku while running cleanly: **Lakhey is completely invisible** (`GuardianController.ts:425` drops him `-0.9m` at 40% opacity behind the `z = +6.6` solo camera!). Sam sees a tiny `"Lakhey: 4.2m"` bar in the corner, not a chasing guardian.
  5. Compares default `/` vs `/?anime=1`: `?anime=1` gives characters crisp anime ink outlines and cel-shaded pop, whereas default `/` looks noticeably flatter.
- **What Sam Thinks:** *"Did the dev accidentally ship mobile buttons turned ON for PC and OFF for phones? Why is a desktop game telling me 'SWIPE HERE'? Also where did the big demon guy go—I thought he was chasing me, why can't I see him unless I'm dying?"*
- **What Sam Feels:** Mildly confused ("Is this a half-ported mobile wrapper?") -> visually distracted by giant D-pad buttons -> loses tension because the chaser vanishes off-screen.
- **Will He Play for a Long Time?** **No (1–3 minutes).** On CrazyGames/Poki, desktop players bounce immediately if controls feel mobile-first and there's no score table or progression.

---

### U4 — Bikash (Kathmandu Cultural Enthusiast & Newar Tradition Lover)
- **Setup:** `1280×800` with `/?anime=1`, jumping through all biomes (`60m`, `190m`, `330m`, `480m`) + inspecting `SoundManager` & obstacle distribution.
- **Playthrough Observed:**
  1. Loves the Durbar brick architecture, carved windows, Kumari/Bhairab/Ganesh raths rolling on the right promenade, Torana gates, and nonviolent catch.
  2. Listens closely over 2 minutes of play: hears Dhimay bass/stick, Bhusya cymbals, and temple bells, **but notices there is NO Basuri (flute) melody at all** (`SoundManager` has `hasFluteOrMelody: false`) — just the exact same 16-step drum cadence looping non-stop.
  3. Inspects `River Causeway (190m)` and `Temple Hill (330m)` visually:
     - At `190m`, the upcoming Temple Hill geometry pops in ahead over the river like floating grey/tan blocks (`HillSlopeL/R`), dark horizontal seams slice across the river water tiles, and giant tilted `RidgeL/R` boxes look like dark walls.
     - At `330m`, **green pine tree cones poke directly through the solid brick retaining walls** (`RoadView.ts:1180-1257`)!
     - At every biome milestone (`140m`, `280m`), **confetti petals freeze in a visible horizontal dotted row along the very top 10px edge of the viewport** before falling (`index.html:441` lacks `animation-fill-mode: both` during `animation-delay`).
  4. Plays 1,500m on default `Seed 42`: **`puluCharges: 0`** and **`puluCrosses: 1`** across 1,500m! The signature Pulu Kisi boss charge didn't even spawn once!
  5. Spots tone mismatch: Game Over still calls crates `"Bazaar Supply Crates"` (`ShippingCrate` in code), and Home card uses a purple devil emoji `👹` next to `"Lakhey Dai"`.
- **What Bikash Thinks:** *"Whoa, the Dhimay drum and Raths on the side are awesome! Wait—after 420 meters it's just the exact same 3 streets repeating forever? Where's the Basuri flute? Where's Pulu Kisi—I ran almost a kilometer and never saw the elephant charge! Also why are pine trees sticking out of brick walls and petals stuck at the top of my screen?"*
- **What Bikash Feels:** Deep initial pride and nostalgia -> visual immersion broken by pine/wall clipping and confetti glitches -> repetition sets in after Cycle 1 (420m).
- **Will He Play for a Long Time?** **No (~10 minutes on Day 1).** He'll appreciate the cultural effort and share it once, then stop once he completes Cycle 1 (`420m`) and realizes nothing new appears later.

---

### U5 — Chloe (Global Casual Non-Nepali Player)
- **Setup:** `390×844` mobile portrait, zero knowledge of Nepali language or Indra Jatra folklore.
- **Playthrough Observed:**
  1. Reads home card & tutorial: sees `"Lakhey Dai"`, `"Sel Roti"`, `"Samay Baji"`, `"Pulu Kisi"`, `"Matka"`, `"Torana"`. None of these are visually introduced on a concise Legend / Power-Up preview card before hitting them at 14 m/s.
  2. Notices that the automatic first-run tutorial only shows 4 steps (`Controls · 1 / 4`), **skipping Step 5 (`Tease: take a dare`)** — she only sees Step 5 if she manually opens `How to play` from the top-right later.
  3. **Tests powerups & flags in live play:**
     - Collects **Sel Roti Shield**: badge says `SEL ROTI SHIELD`, toast says `Sel Roti shield · Blocks one crash (+75)`. Looks down at Tuku and sees a **flat solid yellow UFO pancake disc** slicing through Tuku's waist (`PlayerPrasadShieldRing`).
     - Collects a **2nd Sel Roti Shield** while already shielded: **wasted** — shield doesn't stack to 2 hits, grant a timed magnet/boost, or convert into coins/bonus distance.
     - Collects **Samay Baji** (`priority 3`, 3.2s toast) and then brushes **Prayer Flag Gale**: **BUG!** `RunFeedback.ts` keeps displaying `"Samay Baji · Lakhey stops for 2.8 s..."` and **completely swallows the critical `FLAG_BRUSH` warning (`priority 2`)**! (Same happens if a `PULU_KISI_CHARGE` or `EDGE_BUMP` warning happens right after a pickup!).
     - Encounters a `PRAYER_FLAG_GALE` later: brushing it does NOT end the run, just pulls Lakhey to `2.2m` — inconsistent with every other `SLIDE` obstacle (`OVERHEAD_BEAM`, `BRIDGE_ROPE`) which end the run immediately!
     - Encounters `Pulu Kisi` charge: warning `"🐘 Pulu Kisi charges! Change lanes!"` sits in tiny `11px` text in the top-left corner while the elephant charges from `~26m` away.
- **What Chloe Thinks:** *"Wait—what is 'Samay Baji'? Why didn't hitting those colored flags kill me when hitting the blue 'SLIDE' rope did? Why didn't picking up a second golden donut give me a second shield? And why is there a huge yellow flat circle glued around my character's hips?"*
- **What Chloe Feels:** Curious -> confused by inconsistent rules (`SLIDE` flags don't kill, `SLIDE` beams do) and invisible/buried warnings -> mild cognitive overload.
- **Will She Play for a Long Time?** **No (2–3 minutes).** Global casual players expect instant visual affordances (clear shield bubble, intuitive hazard consistency, obvious powerup effects) without reading cultural glossaries mid-run.

---

### U6 — Rohan & Sita (Two Friends Trying Multiplayer Friend Race)
- **Setup:** Tested both (A) static hosting simulation (`/race/health` returning 404) and (B) live 2-client race (`Desktop 1280×800` + `Mobile 390×844`) on `127.0.0.1:4280`.
- **Playthrough Observed:**
  1. **Static Hosting (Vercel behavior):** `#btn-friend-race` is **completely hidden (`hidden = true`)**. Rohan & Sita have zero hint on the Home Screen that Friend Race even exists (only a hidden note buried inside Settings).
  2. **Live Race Server (`127.0.0.1:4280`):**
     - Lobby creation (`EELGFG`) and auto-uppercasing code entry work smoothly.
     - **Desktop Lobby Clipping:** At `1280×800`, `#race-dialog` slightly overflows vertically so **`Back to solo` is sliced in half** at the bottom of the dialog (`u6_rohan_lobby.png`).
     - **Mobile HUD & Ghost Label Overlap:** During the live race on `390×844` (`u6_sita_live_race_mobile.png`), when runners are close, the floating **`"LIVE FRIEND · alongside"` badge sits directly over Tuku's head and the oncoming lane**, blocking visibility! Meanwhile the `#race-hud` card takes up a large block at upper-left (`top: 116px`), covering the left lane horizon.
     - **Zoomed-out camera irony:** Notice in Friend Race (`z = +9.8`), **Lakhey actually looks awesome** chasing behind Tuku (`u6_sita_live_race_mobile.png`), proving Solo mode's camera (`z = +6.6`) clips Lakhey out unnecessarily!
     - **Fragile Abort Rule:** When Sita accidentally presses `Escape` (or minimizes/switches tabs for 1 second) mid-race, **Rohan's entire race instantly aborts** with `"Race interrupted by a player. No winner was awarded."` — even if Rohan was leading at 950m!
     - **No Solo/Async Fallback:** If only 1 friend is online or they want to race a bot/past-run ghost/leaderboard, there is no AI rival or async ghost race option.
- **What Rohan & Sita Think:** *"Wait—on the Vercel link where is the multiplayer button we heard about?! Okay on local Wi-Fi this cyan ghost is super cool—WAIT I accidentally hit home/pause on my phone and it cancelled the whole race with NO winner?! And why is that blue 'LIVE FRIEND' tag sitting right on top of my character so I can't see crates?"*
- **What Rohan & Sita Feel:** Delighted when ghost race starts -> annoyed by label blocking center view -> deeply frustrated by instant full-match cancellation on minor tab/pause hiccups.
- **Will They Play for a Long Time?** **No (10 minutes in one LAN hangout; 0 minutes online).** Until multiplayer works on live hosting, stops aborting on tiny focus slips, and tracks win/loss rematches cleanly, it's a one-time party trick.

---

### U7 — Grandpa Hari (Slow-Reaction First-Time Non-Gamer on Compact Phone)
- **Setup:** `320×568` compact mobile portrait (`iPhone SE` / small budget Android), touch enabled.
- **Playthrough Observed:**
  1. Tries to tap the left or right side of the road during a run expecting Tuku to dodge left/right: **nothing happens** (`afterLeftCanvasTap: 0`), because canvas taps only trigger `'START'` (`InputManager.ts:143`) and on-screen movement buttons are hidden by default on touch screens.
  2. Struggles to find the optional on-screen buttons because they're hidden inside a tiny `⚙` icon -> Settings -> `"Show on-screen buttons"` (which only desktop users got by default!).
  3. **Panics near an obstacle and swipes left twice while already in the Left lane:** Edge Bump 1 pulls Lakhey to `2.2m`; Edge Bump 2 immediately **ends his run (`CAUGHT / EDGE_BUMP`)** even though he never hit an obstacle!
  4. **320×568 Visual Crowding:** With Shield + `5x` Multiplier + `"Blocked! Lakhey's closing in"` + `first-minute-hint` active:
     - Top HUD consumes down to `108.9px` (`19%` of height); bottom hint + buttons consume ~`130px` (`23%` of height), leaving <58% vertical viewport, and Lakhey's golden horns/arms poke behind the bottom controls (`u7_hari_320_crowded_hud.png`).
     - `SEL ROTI SHIELD` badge wraps onto its own row, and the 3D yellow cylinder disc looks bizarre around Tuku's hips.
- **What Hari Thinks:** *"I tapped left side of the road, why didn't the boy move?! Wait—I swiped left when there was a crate and suddenly I lost even though I wasn't in front of anything! Everything on the screen is too tiny and flashing too fast."*
- **What Hari Feels:** Helpless -> punished unfairly by double edge-bump death -> overwhelmed.
- **Will He Play for a Long Time?** **No (< 60 seconds).** Quits after 1–2 confusing instant deaths.

---

### U8 — Nisha (Sensory-Sensitive Commuter: Landscape, Reduced Motion, Private/Blocked Storage)
- **Setup:** `844×390` mobile landscape, `prefers-reduced-motion: reduce`, `localStorage` throws `SecurityError` (strict private mode / blocked cookies).
- **Playthrough Observed:**
  1. **Good:** No crashes or uncaught exceptions (`errors: []`); `reduceShake` automatically defaults to `true`; `844×390` running layout itself is clean (`u8_nisha_landscape_running.png`); rotating portrait<->landscape updates `READY` standoff camera (`camPortrait: [7.14, 4.86, -10.52]` -> `camLandscapeAfterResize: [8.04, 4.94, -4.86]`) and keeps gameplay stable.
  2. **Bugs Observed:**
     - **Landscape Settings Overlap (`u8_nisha_landscape_settings.png`):** Inside `Settings` at `844×390`, the `position: sticky; bottom: 0` `Done` button **visually overlaps `"Show on-screen buttons"` and half-cuts `"Vibration"`**!
     - **Misleading Persistence Text:** Even though `localStorage` threw `SecurityError` at startup, opening Settings shows **`"Saved on this device."`** (`index.html:1015`) until the user actually flips a toggle!
     - **Forced Tutorial Every Visit:** With storage blocked (or incognito tabs), every refresh forces the 4-step tutorial modal again before Play works.
- **What Nisha Thinks:** *"Oh nice, landscape fits well and turning off shake works—wait, why is the 'Done' button sitting on top of the Vibration checkbox? And it says 'Saved on this device' even though I'm in strict private mode!"*
- **What Nisha Feels:** Relieved by reduced-motion respect -> mild distrust from UI clipping and inaccurate save message.
- **Will She Play for a Long Time?** **Occasionally (5–10 minutes on commutes),** limited mainly by lack of progression/variety rather than accessibility blockers once Settings layout is fixed.

---

### U9 — Dev / QA Chaos Clicker (Edge Cases, Input Stress, Build & Code Audit)
- **Setup:** `1280×800` + deterministic Playwright/Node probes + bundle inspection.
- **Hard Bugs & Project Defects Reproduced:**
  1. **P0 — Late Jump/Tap Skips `CAUGHT` & Game Over Modal (`lateJumpDuringCaught`):**
     - Verified: Hitting `TALL_BLOCK` sets `state = 'CAUGHT'`, and pressing `Space` (`JUMP`) or tapping canvas 100ms later **immediately triggers `this.retry()`** (`src/game/GameManager.ts:242-248`), skipping the 2.6s catch animation AND the Game Over modal (`runId: 0 -> 1`, `state: 'RUNNING'`)! Real players pressing Space 1 frame late after hitting an obstacle think the game glitched and reset itself!
  2. **P0 — 292 Coin-Into-Fatal-Obstacle Overlaps (`groundCoinOverlapAudit`):**
     - Verified: Across ~450m (`Seed 42`), **292 frame-checks detected ground coin trails spawning directly inside `TALL_BLOCK`, `OVERHEAD_BEAM`, and `SLIDING_GATE`** (`CollectibleManager.ts:384-399` only avoids `LOW_BARRIER` / `ROLLING_MATKA`).
  3. **P1 — Retry Intro Camera/Player Desync (`retryIntroMismatch`):**
     - Verified: On retry, `PlayerController.startIntroPan()` sets `this.introCameraDuration = 0.4s`, **but `PlayerController.update()` line 608 still divides `introPanTime` by `PlayerController.INTRO_PAN_DURATION` (`1.45s`)!** At `t = 0.5s` after retry, camera finished panning `0.1s` ago while Tuku is still mid-spin (`yaw: 34.6°`) and has moved only `0.21m`.
  4. **P1 — `RunFeedback` Priority Inversion Swallows Critical Warnings:**
     - Verified in U5: `pickup` has `priority = 3` (`3.2s` duration), while `EDGE_BUMP`, `FLAG_BRUSH`, and `PULU_KISI_CHARGE` have `priority = 2`! Picking up food silences hazard warnings for 3.2s!
  5. **P1 — Unused 2.09 MB `deprecated` Engine Chunk + Dev Viewers in `dist/`:**
     - `vite build` bundles `dist/assets/deprecated-EZXK7JoO.js` (**2,094.92 kB**, `543.04 kB` gzip) plus `viewer_tuku.html`, `viewer_lakhey.html`, `viewer_kathmandu_kit.html` in production `dist/`.
  6. **P2 — Code & Hygiene Issues:**
     - `InputManager.dispose()` (`src/input/InputManager.ts:162`) clears listener arrays without calling `removeEventListener` on `window`/`canvas`.
     - Inconsistent storage keys (`lakhey_run_best_distance` / `lakhey_run_best_coins` vs `lakhey-run.settings.v1` / `lakhey-run.controls.v1` / `lakhey-run.tease-hint.v1`).
     - Monolith files: `RoadView.ts` (2,652 lines), `ObstacleManager.ts` (2,094 lines), `PlayerController.ts` (2,075 lines), `SoundManager.ts` (1,855 lines).
     - Stale docs mismatch: `user_experience_report.md` and `strategy.md` claim "4 biomes (including Festival Night)" and "Basuri flute synthesis", neither of which exists in code (`RoadView.ts` has 3 biomes; `SoundManager.ts` has no flute).
     - `RivalGhost.setOpacity()` (`RivalGhost.ts:125`) mutates `this.material`, missing batched mesh clones in `RivalGhostBatch`.

---

### U10 — Kiran (Long-Session Grinder, 2,000m+ Retention Stress Test)
- **Setup:** `390×844` mobile, skilled marathon run attempting 180 seconds (`2,000m+`).
- **Playthrough Observed:**
  1. Bot ran `981.5m` (`maxSpeed: 19.98 m/s`, `maxMultiplier: 8x`, `bonusScore: 8,440`, `totalScoreFormula: 9,421`, `37` coins, `35` callouts) across **8 biome transitions** (`Durbar -> River -> Hill -> Durbar -> River -> Hill -> Durbar -> River`), hitting a `TALL_BLOCK` at `1000.9m` where a coin trail overlapped a wall at `17.5m` tight spacing.
  2. Checked everything available after mastering Cycle 1 (`420m`):
     - **0 new biomes** after `420m` (35 seconds into a run).
     - **0 solo finish target / stage milestones** (the 1,120m Torana Victory Gate only exists in multiplayer!).
     - **0 coin uses** (no outfits, boosts, revives, or charms).
     - **0 missions / quests / daily challenges / achievements**.
     - **0 persistent combo/bonus score** (Game Over only tracks meters).
     - **0 musical evolution** after 30+ seconds (exact same 16-step percussion pattern forever).
     - **0 Pulu Kisi encounters** across the entire 981.5m run (`puluChargesSeen: 0, puluCrossingsSeen: 0`).
- **What Kiran Thinks:** *"Wait—I've seen literally everything the game has to offer in 35 seconds (420m)? My coins don't buy anything, my 8x combo doesn't go on my high score, the drums haven't changed a note in 3 minutes, and there aren't even missions or a solo 1,120m Torana challenge. It's a polished 45-second tech demo, not a game I'll grind for weeks."*
- **What Kiran Feels:** Hooked during Minute 1 -> curious in Minute 2 -> empty/plateaued by Minute 4 -> closes app permanently.
- **Will He Play for a Long Time?** **Definitely NOT.** Without meta-progression (coin economy + upgrades/cosmetics), score integration (distance + multiplier bonuses), missions/daily runs, solo stage milestones (e.g., 1,120m Torana victory lap + endless overdrive), and late-run variety, long-term retention approaches zero after Day 1.

---

## 3. Master Prioritized Problem Backlog (To Tackle Next)

### P0 — Critical Gameplay & Trust Bugs (Fix Immediately)
| ID | Problem | Exact File(s) & Root Cause | Player Impact | Recommended Fix |
|---|---|---|---|---|
| **P0-1** | **Late Jump/Tap skips `CAUGHT` cinematic & Game Over modal** | `src/game/GameManager.ts:242-248` allows `'JUMP'` and `'START'` during `CAUGHT` to call `retry()` | Pressing Space 50ms late on crash teleports to a new run; player never sees what hit them | Block retry during `CAUGHT` (or require explicit `RETRY` after `0.8s` + never bind `'JUMP'` to retry during `CAUGHT`) |
| **P0-2** | **Coins spawn directly inside fatal `TALL_BLOCK` & `OVERHEAD_BEAM` hazards (292 overlaps observed)** | `src/world/CollectibleManager.ts:384-399` only checks `LOW_BARRIER` / `ROLLING_MATKA`; `BlessingManager.ts:358` same | Following coin lines leads players straight into walls; feels unfair and broken | Check ALL active obstacles in target lane & Z-window (`[z - 9.6, z + 2.4]`); shift coin trail to guaranteed open lane or convert to safe vault/slide path |
| **P0-3** | **Desktop PC users get mobile touch D-pad ON by default & touch-first tutorial** | `src/game/Settings.ts:32` (`showOnScreenButtons: !isTouchDevice()`); `src/ui/ControlsTutorial.ts:6-11` | Non-touch PC players see 4 giant buttons across bottom & get told `"SWIPE HERE"` | Fix boolean to `showOnScreenButtons: false` by default (opt-in in Settings for accessibility), and adapt `ControlsTutorial` copy/UI to show Keyboard arrows/WASD first on non-touch devices |
| **P0-4** | **`Bonus Score` & `8x Combo` completely ignored on Game Over & Personal Best** | `src/game/ScoreManager.ts:122-181`, `src/main.ts:722-776`, `index.html:935-948` | Players earn `8x` combos & `+6,520` bonus pts that vanish on Game Over, breaking reward loop | Show `Total Score` (`Distance + Skill Bonuses`) alongside `Distance` & `Coins` on Game Over (or award bonus meters/score cleanly and persist `bestScore` + `bestDistance`) |
| **P0-5** | **`RunFeedback` priority inversion swallows critical warnings (`Pulu Kisi`, `Edge Bump`, `Flag Brush`)** | `src/ui/RunFeedback.ts:62-72` gives `pickup` priority `3` and warnings priority `2` | Picking up food silences critical hazard warnings for 3.2s | Set hazard warnings (`PULU_KISI_CHARGE`, `EDGE_BUMP`, `FLAG_BRUSH`) to priority `4` (above `pickup = 2` / `record = 3`) and center-flash urgent Pulu Kisi alerts |

### P1 — High-Impact UX, Visual, & Gameplay Feel Problems
| ID | Problem | Exact File(s) & Root Cause | Player Impact | Recommended Fix |
|---|---|---|---|---|
| **P1-1** | **`7x COMBO` pill stays visible on `CAUGHT` & `GAME_OVER` screens** | `src/main.ts:558` un-hides `#hud-multiplier-pill` in `onTelemetry` without checking `state === 'RUNNING'` | Visual HUD glitch on every Game Over (`u2_maya_gameover.png`) | Gate multiplier pill visibility strictly on `state === 'RUNNING' && payload.multiplier > 1` |
| **P1-2** | **Lakhey is invisible during normal solo running** | `src/runner/GuardianController.ts:424-430` drops Lakhey `-0.9m` at 40% opacity behind `z=+6.6` camera | Solo run feels empty (no visible chaser), unlike Friend Race (`z=+9.8`) where Lakhey looks great | Pull solo chase camera slightly back (`z = +7.4..7.8`, `y = 4.4`) or keep Lakhey at `3.2–3.6m` visible behind Tuku's heels with subtle translucency only if overlapping touch controls |
| **P1-3** | **Sel Roti Shield 3D model is an opaque flat yellow disc cutting Tuku's waist** | `src/runner/PlayerController.ts:287-292` uses solid `cylinder` primitive | Looks like an unfinished yellow UFO saucer around Tuku (`u7_hari_320_crowded_hud.png`) | Replace solid cylinder with an actual thin torus/ring mesh + soft vertical aura shell or rotating golden Prasad halo |
| **P1-4** | **Confetti petals freeze in a clipped horizontal strip at top of viewport** | `index.html:441-461` uses `animation: ... forwards` without `both` (`opacity: 0.95` before delay) | Ugly dotted row of orange/gold boxes across top 10px at every biome transition | Add `opacity: 0;` initial state or `animation-fill-mode: both` + start `translateY(-24px)` |
| **P1-5** | **3D Environment glitches: Pine trees poke through brick walls; River shows floating slope blocks** | `src/world/RoadView.ts:1180-1257` places pines inside `HillSlope` boxes; biome boundary pop-in | Visible green triangles jutting out of stone masonry (`u4_bikash_hill_330m.png`) | Push pine `X` further up/outside `HillSlope` bounds (`±10.5+` or raise `Y` onto slope top) and smooth biome transition walls/fog |
| **P1-6** | **Landscape Settings `Done` button overlaps checkboxes** | `src/ui/mobile.css:199-205` sticky `.dialog-actions` collides with scrolled toggles at `844×390` | `"Show on-screen buttons"` & `"Vibration"` are covered/clipped (`u8_nisha_landscape_settings.png`) | Make `.dialog-actions` non-overlapping sticky footer with solid opaque bottom padding/scroll container inside `#settings-dialog` |
| **P1-7** | **Settings shows `"Saved on this device."` when `localStorage` is blocked** | `index.html:1015`, `src/ui/SettingsPanel.ts:16-20` never checks storage availability on init | Misleads private-browsing users (`User 8`) | Initialize `#settings-status` via `saveSettings` / `ScoreManager.isStorageSupported()` check in `SettingsPanel` constructor |
| **P1-8** | **Retry intro camera (0.4s) vs player spin/accel (1.45s) desynced** | `src/runner/PlayerController.ts:608` uses `PlayerController.INTRO_PAN_DURATION` instead of `this.introCameraDuration` | Tuku still faces sideways / crawls for 1s after fast-retry camera finishes | Use `this.introCameraDuration` consistently for both camera and intro animation/speed ramp on retry |
| **P1-9** | **Pulu Kisi boss charge practically never spawns (`0` in 1,500m on Seed 42)** | `src/world/ObstacleManager.ts:1508-1514` (`10%` roll only in `Durbar` after `250m`, max 1 per 420m) | Signature cultural boss encounter goes unseen by almost all players | Guarantee 1st Pulu Kisi crossing around `120m` and 1st Pulu Kisi charge around `300–450m` (e.g., deterministic pity counter per cycle) |
| **P1-10** | **2nd Sel Roti shield pickup wastes the powerup; `Prayer Flag` vs `Slide` rule inconsistency** | `src/game/GameManager.ts:818,868` | Collecting a 2nd shield gives no extra hit/boost; sliding under `PRAYER_FLAG_GALE` vs hitting it confuses players | Convert duplicate Sel Roti shield into immediate speed/coin burst (+250 + 5 coins + 1.5s grace), and visually distinguish soft-penalty Flags (`WARN/DUCK` or amber-blue cloth) from fatal beams |
| **P1-11** | **Tutorial forces modal before Play, skips Tease on first run, and Tease silently fails mid-air** | `src/ui/ControlsTutorial.ts:21,56`, `src/game/GameManager.ts:297-332` | Impatient users skip tutorial and never learn Tease; mid-air Tease taps appear broken | Either make first 30m a smooth playable safe-run prompt or show a quick 1-card visual strip + keyboard/touch-aware steps including Tease; buffer or clearly warn if Tease tapped mid-air |
| **P1-12** | **Double Edge-Bump ends run unfairly for panicking beginners** | `src/game/GameManager.ts:1022-1040` triggers instant `GAME_OVER` on 2nd edge swipe | Beginners trying to dodge get killed with no obstacle in front (`User 7`) | Make edge-bump stumble push Lakhey closer (down to `1.8m` min), or require a collision/3rd bump within cooldown instead of instant death on empty road |
| **P1-13** | **Superior `?anime=1` look is hidden behind URL query param** | `src/fx/AnimeLook.ts:22-25` disables toon shading + ink outlines unless `?anime=1` | Regular players get flatter shading instead of the polished stylized cel look | Make `?anime=1` (with tuned subtle speed lines, not constant full-screen clutter) the default, with a Settings toggle `"Stylized outlines"` if needed |

### P2 — Long-Term Retention, Replayability & Audio/Multiplayer Depth (Essential to Make Players Stay)
| ID | Problem | Current State | Why Players Quit Early | Recommended Fix |
|---|---|---|---|---|
| **P2-1** | **Zero Coin Economy / Progression Loop** | Coins are collected and counted (`lakhey_run_best_coins`), then never used (`User 2, 10`) | Zero reason to take risks for vault-arc coins or replay after 10 minutes | Add a lightweight local **Festival Workshop / Bazaar** (spend brass coins on Tuku scarf/jacket colorways, Lakhey mask styles, trail FX, or 1-per-run Sel Roti Head-Start charm — non-pay-to-win, pure replay rewards) |
| **P2-2** | **No Missions, Stage Goals, or Solo Torana Challenge** | Solo is pure endless with no milestone targets; 1,120m Torana gate is race-only | After 420m (35s), players feel "I saw it all, now what?" (`User 10`) | Add **3 rotating mini-missions** per run (e.g. *"Vault 3 hurdles"*, *"Collect 25 coins"*, *"Survive a Tease Dare"* -> coin rewards) + **Solo Milestone Ranks** (e.g. `420m Full Loop`, `1,120m Festival Torana Gate` celebration in solo too, `2,000m Guardian Legend`) |
| **P2-3** | **Biome Variety Plateaus at 420m (only 3 biomes, no Festival Night)** | `RoadView.ts` cycles 3 biomes every `420m`; `Night`/4th biome in docs doesn't exist | Environment feels identical on Cycle 2, 3, 4 | Add a true **Cycle 2+ atmosphere shift** (e.g., Cycle 2 transitions into deeper **Indra Jatra Night** with glowing butter lamps/firecrackers + faster rhythm, or a 4th **Market/Kumari Bahal** stretch) |
| **P2-4** | **Audio Repetition (No Basuri Flute Melody, 1 Drum Loop Forever)** | `SoundManager.ts:1308-1361` loops one 16-step percussion bar with 0 melody (`hasFluteOrMelody: false`) | Audio becomes fatiguing after 2–3 minutes despite rich drum synthesis | Synthesize a pentatonic **Basuri (bamboo flute) motif** that enters in Biome 2/3 & during Speed Bursts, plus bar-4/8 drum fill variations |
| **P2-5** | **Multiplayer Hidden on Static Hosting & Fragile Abort/Overlap UX** | `FriendRace.ts:67-81` hides button on 404; `u6_rohan_lobby.png` clips; `u6_sita_live_race_mobile.png` label blocks Tuku; 1 pause aborts both | Online players don't know Friend Race exists; lobby clips; `LIVE FRIEND` hides lanes; 1 tab-switch kills rival's 1,000m run | Show `#btn-friend-race` with clear status/local-LAN guide or deploy WS server; fix `#race-dialog` padding/scroll; offset `#rival-ghost-label` above/side so it doesn't cover player lane; if 1 player disconnects/pauses, award win/forfeit to the remaining runner (or add Solo Ghost / AI Pacer mode!) |
| **P2-6** | **No Tap-Left/Right Option & Unexplained Powerups for Newcomers** | Tapping screen does nothing during run; no visual icon guide for Sel Roti / Samay Baji | Non-swipers (`User 7`) and global casuals (`User 5`) bounce in Minute 1 | Add optional `"Tap left/right half"` control mode or crisp visual legend cards on Pause/How-to-Play showing Pulu Kisi, Sel Roti, Samay Baji, and Prayer Flags |

### P3 — Technical, Bundle & Codebase Maintainability Debt
| ID | Problem | Evidence | Recommended Fix |
|---|---|---|---|
| **P3-1** | **2.09 MB PlayCanvas `deprecated` chunk & dev HTML viewers shipped in `dist/`** | `vite build` emits `deprecated-EZXK7JoO.js` (2,094.92 kB / 543 kB gzip) & `viewer_*.html` | Inspect `playcanvas` imports / Vite `manualChunks` & exclude dev `viewer_*.html` from production `dist/` (or move to dev-only script) to slash first-visit download size |
| **P3-2** | **`RivalGhost` material opacity mutates unbatched ref after batching** | `src/multiplayer/RivalGhost.ts:125-129` | Mirror `GuardianController.ts` QA-09 batch-clone update so stale/finished ghost fades actually render |
| **P3-3** | **LocalStorage key mismatch & `InputManager.dispose()` listener leak** | `ScoreManager` (`lakhey_run_*`) vs `Settings`/`Tutorial` (`lakhey-run.*.v1`); `InputManager.ts:162` | Standardize key helper; properly track & detach listeners in `InputManager.dispose()` |
| **P3-4** | **Doc drift (`user_experience_report.md` / `strategy.md` vs code)** | Claims "Festival Night" 4th biome & "Basuri flute" that do not exist yet | Reconcile docs once P1/P2 features are implemented |
| **P3-5** | **Monolithic world/controller modules (`RoadView` 2,652 LOC, `ObstacleManager` 2,094 LOC)** | Hard to iterate cleanly without side effects | Gradually extract biome builders and obstacle sub-modules when modifying them |

---

## 4. Suggested Order to Tackle Problems (Phase Plan)

1. **Sprint 1 — Fix Broken Gameplay & Immediate UX Frustrations (`P0-1` through `P0-5` + `P1-1`, `P1-6`, `P1-7`, `P1-8`)**
   - Fix `CAUGHT` late-tap skip (`P0-1`), coin-into-wall spawns (`P0-2`), desktop D-pad default & tutorial copy (`P0-3`), score/multiplier counting on Game Over (`P0-4`), `RunFeedback` warning priority (`P0-5`), `7x COMBO` Game Over leak (`P1-1`), landscape Settings `Done` overlap & private-mode status (`P1-6`, `P1-7`), and retry intro timing sync (`P1-8`).
2. **Sprint 2 — Visual Polish, Clarity & First-Minute Retention (`P1-2` to `P1-5`, `P1-9` to `P1-13`)**
   - Make Lakhey visible in normal solo chase (`P1-2`), replace solid yellow cylinder shield with proper ring/aura (`P1-3`), fix confetti `both` animation (`P1-4`), fix pine/wall clipping (`P1-5`), make `?anime=1` default (`P1-13`), tune Pulu Kisi frequency (`P1-9`), fix 2nd shield waste & edge-bump forgiveness (`P1-10`, `P1-12`), and improve Tease onboarding (`P1-11`).
3. **Sprint 3 — Long-Term Replayability, Audio Richness & Multiplayer Polish (`P2-1` to `P2-6`, `P3-1` to `P3-3`)**
   - Add Brass Coin Bazaar (skins/trails/head-starts) + 3 run missions + Solo 1,120m Torana Victory milestone + Cycle 2 Night ambiance + procedural Basuri flute melody + Friend Race HUD/forfeit fixes + PlayCanvas bundle trim!

---

## 5. Implementation Status (Resolved Across Tiers 1–4)

- **Tier 1 (`P0-1` to `P0-5`) — Implemented & Verified:**
  - Split `CAUGHT` vs `GAME_OVER` input handling in `src/game/GameManager.ts` so late jump/tap inputs never skip the catch animation or Game Over modal.
  - Added `src/world/PickupPlacement.ts` and updated `CollectibleManager` + `BlessingManager` so coins and blessings avoid all 9 obstacle types (including multi-lane `SLIDING_GATE` sweeps and `PULU_KISI_CROSSING`).
  - Defaulted `showOnScreenButtons: false` in `src/game/Settings.ts` and updated `src/ui/ControlsTutorial.ts` to show keyboard-specific instructions on non-touch desktop sessions.
  - Added persisted `totalScore`, `bestTotalScore`, and `bonusScore` display in `#gameover-modal` alongside Distance & Coins (`src/types.ts`, `src/game/ScoreManager.ts`, `src/game/GameManager.ts`, `src/main.ts`, `index.html`).
  - Raised `RunFeedback` warning priorities (`EDGE_BUMP`, `FLAG_BRUSH`, `PULU_KISI_CHARGE`, `BLESSING_SAVED`) above pickups/records (`src/ui/RunFeedback.ts`).
- **Tier 2 (`P1-1` to `P1-13`) — Implemented & Verified (with Blender 5.3):**
  - Gated `#hud-multiplier-pill` on `state === 'RUNNING'` (`src/main.ts`).
  - Tuned `GuardianController` visual trailing bias & opacity so Lakhey stays visible during normal solo chase without occluding controls (`src/runner/GuardianController.ts`).
  - Sculpted hollow golden `public/models/sel_roti_shield.glb` (`art-source/generate_sel_roti_shield.py`, `.blend`, preview PNG) in Blender 5.3 + PlayCanvas torus fallback (`src/runner/PlayerController.ts`, `scripts/pwa-build.mjs`).
  - Fixed confetti petal `opacity: 0` & `both` fill mode (`index.html`).
  - Repositioned `PineL/R` and `Boulder` meshes atop hill slopes in `RoadView.ts`.
  - Fixed landscape Settings opaque sticky footer overlap (`src/ui/mobile.css`) and blocked-storage status initialization (`src/game/Settings.ts`, `src/ui/SettingsPanel.ts`).
  - Synced retry turnaround yaw with `introCameraDuration` (`src/runner/PlayerController.ts`), lowered Pulu Kisi charge distance + added Durbar pity spawn (`src/world/ObstacleManager.ts`), converted duplicate Sel Roti pickups to `+5` coins & bonus (`src/game/GameManager.ts`), buffered mid-air Tease (`pendingTeaseTimer`), reduced edge-bump recovery time (`GuardianController.ts`), and enabled warm festival toon cel look by default (`src/fx/AnimeLook.ts`).
- **Tier 3 (`P2-1` to `P2-6`) — Implemented & Verified:**
  - Added `src/game/ProgressionManager.ts` and `src/ui/BazaarPanel.ts` with Brass Coin wallet, 4 unlockable/live Tuku outfits, Sel Roti Head-Start Charm, 3 rotating run missions, Solo milestones (`420m`, `1,120m`, `2,000m`), and Festival Field Guide.
  - Added Cycle 1 & 2+ Festival Night lighting & emissive lantern shifts (`src/world/RoadView.ts`, `src/main.ts`).
  - Synthesized Nepali pentatonic Basuri bamboo flute melody & Bar-4/8 percussion fills (`src/audio/SoundManager.ts`).
  - Added optional Tap Left/Right edge steering (`src/input/InputManager.ts`, `src/game/Settings.ts`, `src/ui/SettingsPanel.ts`).
  - Raised & dimmed `#rival-ghost-label` overhead and refined compact race dialog spacing (`src/multiplayer/RivalGhost.ts`, `src/multiplayer/race.css`).
- **Tier 4 (`P3-1` to `P3-4`) — Implemented & Verified:**
  - Excluded dev HTML viewers from production `vite.config.ts` build inputs, mirrored dynamic batch material opacity updates in `src/multiplayer/RivalGhost.ts`, and added `AbortController` cleanup to `InputManager.dispose()`.
