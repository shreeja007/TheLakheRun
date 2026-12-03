# Lakhey Run — Project Description

## 1. Scope, Evidence, and Confidence

This document is the factual technical and operational repository description for **Lakhey Run** (local directory `c:/Users/ShreejaManandhar/Desktop/TheGame/lakhey-run-planning_antigravity_original`), inspected on **November 17, 2026**.

Evidence labels used throughout:
- **Confirmed from repository:** Supported directly by inspected source code, configuration files, manifests, test scripts, or commit history.
- **Inferred from repository:** A reasonable deduction based on repository evidence; not independently certified.
- **Missing or unclear:** Information absent, contradictory, unverified, or explicitly left pending in repository documentation.

Repository inspection was read-only with non-mutating test verification (`node --test scripts/test-race-server.mjs`, `node --test scripts/test-race-hosting.mjs`). No application code, assets, configurations, or Git branches were altered.

---

## 2. What the Project Is

**Confirmed from repository:** Lakhey Run is a code-first, stylized 3D endless runner and local two-player escape race browser game inspired by the atmosphere of Kathmandu's Indra Jatra (Yenya) festival. The player controls "Tuku", an original agile trickster character, in a playful, nonviolent guardian challenge with Lakhey, an imposing masked deity figure pursuing from behind. [Sources: `README.md`, `docs/00_PROJECT_STATUS.md`, `docs/01_GAME_VISION.md`, `src/main.ts`, `src/game/GameManager.ts`]

**Confirmed from repository:** The project is written in TypeScript using the standalone PlayCanvas Engine (`playcanvas` ^2.23.2), Vite 6.4.5, and Node.js with native ES modules and the `ws` WebSocket library (8.22.1). It runs client-side in standard desktop and mobile web browsers without plugins or app store installations. [Sources: `package.json`, `vite.config.ts`, `src/main.ts`]

**Inferred from repository:** The core loop combines standard 3-lane runner mechanics (Temple Run / Subway Surfers lineage: lane switching, jumping, sliding) with culturally distinct pacing: dynamic obstacle generation through ancient Kathmandu Durbar streetscapes, nonviolent catch/lift animations, procedural festival percussion (Dhimay, Bhusyah, Ghungroo), festival power-ups (Sel Roti Prasad shield, Samay Baji offering), and a risk/reward "Tease" mechanic where provoking the guardian yields a speed burst if hazards are cleared cleanly. [Sources: `src/game/GameManager.ts`, `src/runner/PlayerController.ts`, `src/runner/GuardianController.ts`, `src/audio/SoundManager.ts`]

**Missing or unclear:** The production hosting status is divided between documentation claims and live URLs. Documentation (`docs/00_PROJECT_STATUS.md`, `README.md`) notes an unverified owner server (16 CPU cores, 8 GB RAM) and an active external Vercel deployment (<https://thelakherun.vercel.app/>), but tickets T035–T057 remain pending formal Game Director acceptance (`docs/10_DECISIONS.md`).

---

## 3. Target Audience and Problem Statement

**Confirmed from repository:**
- **Primary audience target:** Casual web players on mobile phones (Android Chrome, iOS Safari) and desktop browsers (Chrome, Edge, Firefox). [Sources: `docs/00_PROJECT_STATUS.md`, `README.md`, `index.html`]
- **Audience split evaluated:** Dual audience model researched in T028 comparing (1) a Nepal domestic and diaspora community launch (leveraging festival recognition, cultural pride, and local sharing) versus (2) a global casual web portal audience (CrazyGames, Poki) prioritizing instant playability, quick retry loops, and readable action without requiring cultural background knowledge. [Sources: `tasks/T028_INCOME_AND_GROWTH_RESEARCH.md`, `reports/evidence/T028/INCOME_AND_GROWTH_PROPOSAL.md`]

**Inferred from repository:** The project solves the problem of culturally authentic, non-exploitative representation of South Asian / Himalayan folklore in casual digital games. Rather than framing Lakhey as a demonic horror monster or reducing sacred rituals to cheap game hazards, it frames the chase as a festive guardian standoff where defeat is peaceful (Lakhey hoists Tuku aloft with guardian pride). [Sources: `docs/03_STORY_AND_CULTURE.md`, `docs/05_CHARACTER_LAKHEY.md`]

**Missing or unclear:**
- No live user metrics, Google Analytics, PostHog, or external telemetry exist in the codebase.
- No player demographic data or willingness-to-pay validation exists.
- Formal cultural consultation with Newar cultural authorities (e.g., Majipa Lakhey guthi representatives) is documented as an open requirement (`docs/03_STORY_AND_CULTURE.md`, `docs/13_OPEN_QUESTIONS.md` Q09) but has not yet taken place.

---

## 4. Current Codebase Map and Technical Architecture

```text
lakhey-run-planning_antigravity_original/
├── index.html                   # Entry HTML: canvas, overlays, HUD, modals, tutorial, settings
├── vite.config.ts               # Vite configuration (port 4280, race build metadata plugin)
├── package.json                 # Dependencies (playcanvas, ws, playwright, vite, typescript)
├── tsconfig.json                # TypeScript compiler config (ESNext target, strict mode)
├── vercel.json                  # Deployment configuration and immutable asset caching headers
├── manifest.webmanifest         # PWA Web App Manifest
├── sw.js                        # Service worker (versioned offline cache snapshot)
├── src/
│   ├── main.ts                  # Engine bootstrap, render loop, camera, lighting, UI wiring
│   ├── types.ts                 # Core type contracts (GameState, ObstacleType, Telemetry, etc.)
│   ├── audio/
│   │   └── SoundManager.ts      # Web Audio API procedural synthesis (Dhimay, Flute, Bells)
│   ├── fx/
│   │   └── ParticleFxManager.ts # Reusable particle pools (confetti, dust, sparks, auras)
│   ├── game/
│   │   ├── Batching.ts          # Static/dynamic batch group identifiers
│   │   ├── Difficulty.ts        # Progression curves (speed, spawn density, race distances)
│   │   ├── GameManager.ts       # Central game coordinator, physics clock, state transitions
│   │   ├── Haptics.ts           # Navigator.vibrate device haptic triggers
│   │   ├── ScoreManager.ts      # Distance, coins, combos, localStorage best persistence
│   │   └── Settings.ts          # User preferences (volumes, screen shake, vibration, buttons)
│   ├── input/
│   │   └── InputManager.ts      # Keyboard, swipe gestures, touch chaining, on-screen D-pad
│   ├── multiplayer/
│   │   ├── FriendRace.ts        # 2-player lobby dialog, HUD, countdown, state coordinator
│   │   ├── RaceClient.ts        # WebSocket client (binary/JSON protocol, heartbeat, reconnect)
│   │   ├── RivalGhost.ts        # Visual ghost runner interpolation, cyan shader, pose updates
│   │   ├── RivalPose.ts         # Compact pose serialization contract (98 floats + flags)
│   │   └── race.css             # Lobby and race HUD styling
│   ├── runner/
│   │   ├── GuardianController.ts# Lakhey chase AI, stride pacing, surge mechanics, catch sequence
│   │   └── PlayerController.ts  # Tuku physics, lane interpolation, jump arc, slide, tease dare
│   ├── ui/
│   │   ├── ControlsTutorial.ts  # Nonblocking step-by-step interactive controls walkthrough
│   │   ├── FirstMinuteHints.ts  # Contextual prompt callouts (multiplier, food, tease)
│   │   ├── HomeScreen.ts        # Start screen standoff scene coordinator
│   │   ├── mobile.css           # Responsive mobile UI, safe-area insets, HUD layouts
│   │   ├── RunFeedback.ts       # In-run banner presentation, callouts, milestone toasts
│   │   └── SettingsPanel.ts     # Audio, haptics, vibration, and button visibility dialog
│   ├── utils/
│   │   └── assetUrl.ts          # Base URL normalization for relative subpath deployments
│   └── world/
│       ├── BestMarker.ts        # 3D personal best ribbon marker on the roadway
│       ├── BlessingManager.ts   # Power-ups: Sel Roti Shield and Samay Baji offering
│       ├── CollectibleManager.ts# Brass coin ribbons, pickup arcs, and magnet mechanics
│       ├── ObstacleArt.ts       # Procedural 3D obstacle geometries and materials
│       ├── ObstacleManager.ts   # Hazard pooling, pseudo-random spawn lanes, fairness rules
│       ├── ObstacleMotion.ts    # Dynamic obstacle behaviors (rolling matka, sliding gate)
│       ├── RoadView.ts          # Modular road tile pooling, biome transitions, city facades
│       └── StreetArt.ts         # Kathmandu Durbar architecture, torana gates, rath procession
├── server/
│   ├── index.mjs                # Production static server with embedded WebSocket race engine
│   └── race-server.mjs          # Authoritative WebSocket room coordinator, rooms, validation
├── public/
│   ├── icons/                   # PWA icons (192x192, 512x512, maskable, SVG)
│   └── models/                  # Production GLB meshes, atlas textures, modular street kits
├── scripts/                     # Automated Playwright and Node test runner test suites
├── docs/                        # Complete project specifications, decisions, and cultural notes
├── tasks/                       # Bounded task tickets (T001 through T057)
└── reports/                     # Formal ticket result reports, metrics, and evidence captures
```

---

## 5. What Currently Exists in the Codebase

### 5.1 Solo Endless Runner Loop
- **Physics and Movement:** Fixed time-step simulation (120 Hz) with delta clamping; 3 lanes (-1 left, 0 center, +1 right) with 1.8m lane width; predictable spring-damper lateral transition (0.16s); variable-height jump arc (up to 1.75m apex); low-profile slide with hitbox contraction (0.75s); and edge-bump stumble mechanics. [Sources: `src/runner/PlayerController.ts`, `src/game/GameManager.ts`]
- **Difficulty Scaling:** Speed scales gradually from 10.5 m/s to 21.0 m/s over ~1,840 m (~120 seconds). Hazard row spacing compresses from 28m to 16m while maintaining an absolute minimum 1.0s player reaction window. [Sources: `src/game/Difficulty.ts`]
- **Obstacle Variety (9 distinct types):**
  1. `LOW_BARRIER`: Wooden roadwork barricade (jumpable or dodgeable).
  2. `HIGH_CRATE`: Stacked shipping/market crates (dodge only).
  3. `OVERHEAD_BEAM`: Low timber temple lintel/passage (slide or dodge).
  4. `PULU_KISI_CROSSING`: Running festival elephant hazard crossing lanes diagonally.
  5. `ROLLING_MATKA`: Earthen clay pot rolling down a lane (jump or dodge).
  6. `SLIDING_GATE`: Lattice wooden barrier sliding between lanes.
  7. `GHAT_STEPS`: Two-tier timber steps across the road.
  8. `BRIDGE_ROPE`: Low suspension bridge cable hurdle.
  9. `PRAYER_FLAG_GALE`: Windblown fluttering prayer flag line (slide or dodge).
  [Sources: `src/world/ObstacleArt.ts`, `src/world/ObstacleManager.ts`]
- **Guardian AI & Catch Sequence:** Lakhey trails behind (normal distance 4.5m). Stumbles, obstacle scrapes, or edge bumps trigger `surgeCloser()`, moving Lakhey into close proximity (<=2.5m). When caught (distance <= 1.2m), a cinematic nonviolent sequence hoists Tuku upward, displaying friendly guardian pride before transitioning to Game Over. [Sources: `src/runner/GuardianController.ts`, `src/game/GameManager.ts`]
- **Tease Risk/Reward Mechanic:** Pressing Tease (T/E or HUD button) initiates a 4-second dare: Lakhey surges 2.6m closer. If the player cleanly vaults or evades an obstacle during the dare, they trigger a 3.5-second Speed Burst (25.0 m/s), gaining distance and pushing Lakhey back by 4.0m. Failure to clear an obstacle during the surge risks an instant catch. [Sources: `src/game/GameManager.ts`, `src/runner/PlayerController.ts`]
- **Blessings & Power-Ups:**
  - *Sel Roti Prasad Shield:* Collectible round bread blessing granting 1-hit crash absorption, marigold petal burst, and a 1.2-second post-hit invulnerability grace period.
  - *Samay Baji Feasting Offering:* Traditional Newar festival plate pickup that pacifies Lakhey, freezing his forward progress and opening a +3.2m lead for 2.8 seconds.
  [Sources: `src/world/BlessingManager.ts`]
- **Biomes & Audio-Visual Atmosphere:** Smooth linear interpolation across 4 festival biomes:
  1. *Durbar Evening:* Warm golden lantern light, deep twilight fog, terracotta bricks.
  2. *Market Alley:* Narrow crowded street, hanging lamps, market carts.
  3. *Riverside Ghat:* Blue-tinted mist, stone steps, prayer flags.
  4. *Festival Night:* Deep sapphire sky, marigold petals, glowing chariot torches.
  [Sources: `src/world/RoadView.ts`, `src/main.ts`]

### 5.2 Multiplayer "Friend Race" (Escape Race Loop)
- **Architecture:** Room-based authoritative WebSocket server running on Node.js (`server/race-server.mjs`, `server/index.mjs`).
- **Lobby & Matchmaking:** 6-character room codes (e.g. `ABC234`), shareable invite links, 2-player lobby seats with ready-state coordination and 4-second synchronized countdown.
- **Race Mode Rules:** Fixed-distance 1,120m course to a 3D Torana Victory Gate. Final stretch fanfare at 1,000m. Photofinish resolution with 50ms tie tolerance using client-side synchronized race clocks rather than packet arrival time.
- **Rival Ghost:** Translucent cyan duplicate mesh (`RivalGhost.ts`) updating live position, lane, jump height, slide posture, and tease gestures at 10 Hz with visual interpolation (120ms buffer) without physical client-client collision.
- **Anti-Cheat / Progress Envelope:** Rejects forged, backwards, non-finite, or hyper-speed progress (>26.0 m/s); cancels race on tab backgrounding, pause, or disconnect.
- **Fallback:** On static hosting environments where WebSocket `/race/health` is unreachable, the "Race a friend" button is automatically hidden, preserving pure offline solo play. [Sources: `src/multiplayer/FriendRace.ts`, `src/multiplayer/RaceClient.ts`, `server/race-server.mjs`]

### 5.3 Audio Engine
- **Procedural Web Audio Synthesis:** Built with zero external audio MP3/WAV files. All music, whooshes, and percussion are synthesized in code via native Web Audio API oscillators, noise buffers, and biquad filters:
  - *Dhimay & Bhusyah:* Resonant Newar festival drums and brass cymbals.
  - *Basuri (Bansuri):* Procedural flute melody.
  - *Ghungroo Bells:* High-frequency metallic shaker chimes tied to running footstep cadence.
  - *Master Limiter & Headroom:* Master gain calibrated at 0.62 with a dynamics compressor/limiter (< 0.95 peak) preventing digital clipping.
  [Sources: `src/audio/SoundManager.ts`]

### 5.4 Progressive Web App (PWA) & Offline Support
- Service worker (`sw.js`) caches an atomic versioned production build snapshot (31 files, ~6.9 MB total asset footprint).
- Full offline launch and gameplay verified in Playwright tests (`verification.json`).
- iOS and Android home screen install guidance (`src/ui/HomeScreen.ts`, `manifest.webmanifest`).
- Relative asset paths (`src/utils/assetUrl.ts`) enabling deployment on root domains or nested subpaths.

---

## 6. Integrations and External Dependencies

**Confirmed from repository:**
- **Runtime Dependencies (`package.json`):**
  - `playcanvas`: `^2.23.2` — WebGL 3D rendering engine.
  - `ws`: `8.22.1` — Node.js WebSocket library for the local race server.
- **Development Dependencies:**
  - `vite`: `6.4.5` — Build tool and dev server.
  - `typescript`: `^5.8.2` — Type checking and compilation.
  - `playwright`: `^1.64.0` — Headless browser end-to-end automated testing.
- **External Network Integrations:** None. No third-party analytics (Google Analytics, PostHog), no third-party ad networks (Google AdSense, AdMob), no cloud databases (Firebase, Supabase), and no external payment gateways (Stripe, eSewa, Khalti).
- **Asset Integrations:** All 3D models (`.glb`), texture atlases (`.webp`, `.png`), and vectors (`.svg`) are stored locally in `public/models/` and `public/icons/`.

---

## 7. Data Flow and State Persistence

```text
User Input (Keyboard / Touch Swipes / HUD Buttons)
       │
       ▼
InputManager (Gesture recognition, swipe chaining, button guards)
       │
       ▼
GameManager (Fixed 120Hz update, lateral lerp, jump arc, collision checks)
   ├───► PlayerController & GuardianController (Positions, speeds, surges)
   ├───► ObstacleManager & BlessingManager (Spawns, collisions, pickups)
   ├───► SoundManager & Haptics (Procedural Web Audio & vibration)
   └───► ParticleFxManager & RoadView (3D scene recycling & biomes)
       │
       ▼
Telemetry Event (`onTelemetry`)
       │
       ├──► HUD & UI Presenter (Distance, coins, combo multiplier, guardian meter)
       └──► RaceClient (If in multiplayer: 10Hz pose & progress relay via WS)
       │
       ▼ (On Crash or Finish Line)
GameOver Event (`onGameOver`)
       │
       ├──► ScoreManager.recordRun()
       │        └──► Browser localStorage (`lakhey-run.bestDistance.v1`, `lakhey-run.coins.v1`)
       │                 (Memory fallback if cookies/storage blocked)
       └──► GameOver Modal (Distance, record badge, cause of catch, retry button)
```

**Confirmed from repository:**
- Game state machine: `READY` → `RUNNING` → `PAUSED` → `CAUGHT` → `GAME_OVER`.
- Storage keys: `lakhey-run.bestDistance.v1`, `lakhey-run.coins.v1`, `lakhey-run.settings.v1`, `lakhey-run.controls.v1`.
- If `localStorage` access throws a `SecurityError` (e.g. strict private browsing or blocked cookies), `ScoreManager` and `Settings` gracefully downgrade to in-memory session persistence without crashing. [Sources: `src/game/ScoreManager.ts`, `src/game/Settings.ts`]

---

## 8. Business and Monetization Intent

**Confirmed from repository:**
- **Current Monetization Code:** Exactly zero ad tags, payment scripts, in-app purchase stores, or paywalls exist in the current application source code.
- **Documented Research (Ticket T028):** A formal monetization research investigation (`reports/evidence/T028/INCOME_AND_GROWTH_PROPOSAL.md`) was conducted on October 12, 2026. It evaluated three revenue models:
  1. *Web Casual Portals (Poki / CrazyGames):* Revenue share via platform SDK interstitial and rewarded video ads (e.g., 50/50 split).
  2. *Owned Website with Google H5 Games Ads / AdSense:* Displaying banner or post-run interstitial ads on a self-hosted domain.
  3. *Cultural / Event Sponsorship:* Negotiated corporate or festival branding (e.g., Nepal Tourism Board, local beverage/telecom brands).
- **Hypothetical Revenue Scenarios (`reports/evidence/T028/revenue_scenarios.json`):**
  - Assumed baseline: 2 sessions/day, 1 ad impression/session, $2.00 creator net eCPM.
  - At 500 average DAU = $60/month.
  - At 5,000 average DAU = $600/month.
  - At 50,000 average DAU = $6,000/month.
  - Breakeven target of $1,000/month requires ~8,334 average DAU under those assumptions.
- **Payout Constraints Identified:** Stripe does not support merchant accounts in Nepal. AdSense supports international wire transfers to Nepali commercial banks. CrazyGames uses Tipalti (€100 payout threshold).

**Missing or unclear:**
- No decision has been made by the Game Director regarding which monetization path to pursue.
- No commercial partnerships, portal submissions, or ad provider accounts have been set up.

---

## 9. Testing Infrastructure and Verified Quality Gates

**Confirmed from repository:**
The project features an automated testing framework orchestrated via Node.js test runner and Playwright:
1. `npm run test:race:server` — 20 passing unit tests for WebSocket room lifecycle, timeout expiry, anti-cheat bounds, and photo-finish calculations. [Source: `scripts/test-race-server.mjs`]
2. `npm run test:race:hosting` — 3 passing tests for static, dev, and preview HTTP server hosting. [Source: `scripts/test-race-hosting.mjs`]
3. `npm run test:ui` — 18 passing end-to-end browser tests verifying UI layouts across 5 viewports (320x568, 390x844, 667x375, 844x390, 1280x800), touch gesture emulation, PWA manifest, service worker offline execution, and storage denial fallback. [Source: `scripts/test-ui-mobile.mjs`, `test-results/final-ui/verification.json`]
4. `npm run test:escape` — 10 passing tests for the 1,120m escape race loop, dare/burst/cooldown states, finish line gate, and victory sequence. [Source: `scripts/test-escape-race.mjs`]
5. `npm run test:movement` — Gesture validation (A–G cases), swipe chaining, single body bounce per footstep cadence. [Source: `scripts/test-movement.mjs`]
6. `npm run test:obstacles` — Obstacle collision hitboxes, safe route clearance rules across 24 generation seeds. [Source: `scripts/test-obstacles.mjs`]
7. `npm run test:settings` — Audio sliders, screen shake toggle, haptic vibration fallback, storage persistence. [Source: `scripts/test-settings.mjs`]
8. `npm run test:audio` — Master limiter headroom (< 0.95 peak, 0 samples clipped, RMS >= 0.12). [Source: `scripts/test-audio-headroom.mjs`]
9. `npm run test:delivery` — First-visit asset download audit (< 7 MB, 0 duplicate asset requests, deferred raths). [Source: `scripts/test-delivery.mjs`]

---

## 10. Discrepancies, Gaps, and Strategic Risks

### 10.1 Discrepancy Between Docs and Implementation
- **Status Lag in Documentation:** Early planning documents (`docs/00_PROJECT_STATUS.md` dated 2026-10-09, `docs/10_DECISIONS.md`) list coins, slide mechanics, Pulu Kisi, sacred raths, multiplayer, and biomes as "DEFERRED / PROPOSED". However, tickets T017–T057 actively implemented all of these features into the running codebase. Game Director formal approval in `10_DECISIONS.md` currently stops at D-016 (November 2, 2026); subsequent tickets (T035–T057) remain technically verified but formally pending director sign-off.
- **Server Deployment Ambiguity:** `docs/08_TECHNICAL_ARCHITECTURE.md` refers to an owner-provided 16-core / 8 GB RAM server, while `README.md` and `docs/00_PROJECT_STATUS.md` note the game is hosted on Vercel (<https://thelakherun.vercel.app/>). Because Vercel serverless hosting cannot maintain persistent WebSocket connections, the 2-player Friend Race feature is disabled on Vercel and functions only on local/LAN Node server environments.

### 10.2 Cultural and Legal Risks
- **Cultural Review Boundary:** Depictions of sacred festival elements (Majipa Lakhey mask, Kumari/Bhairab/Ganesh raths, Pulu Kisi) have not undergone formal sign-off by Newar cultural tradition custodians. Public commercial release without cultural review poses community backlash and reputation risks. [Sources: `docs/03_STORY_AND_CULTURE.md`, `docs/10_DECISIONS.md`]
- **Asset Provenance:** Procedural Blender generator scripts (`art-source/*.py`) and texture atlases exist, but formal copyright registration and third-party asset audits remain unfinalized. [Sources: `docs/06_WORLD_AND_ASSET_PIPELINE.md`, `public/icons/PROVENANCE.md`]

### 10.3 Technical & Device Limitations
- **iOS Safari / Physical Hardware Testing:** While Playwright emulates touch and mobile viewports, real physical testing on iOS Safari (handling WebGL context switching, audio unlocking restrictions, and Safari gesture interference) has not been completed. [Sources: `docs/09_QA_AND_RELEASE.md`, `audit.md`]
- **Multiplayer Scaling:** The WebSocket race server is built for LAN / direct IP private rooms. It lacks turn-based matchmaking, NAT traversal (STUN/TURN), regional clustering, and denial-of-service mitigation required for open public internet matchmaking. [Sources: `docs/MULTIPLAYER_LOCAL.md`, `server/race-server.mjs`]

---

## 11. Guidelines for Future Developers and AI Agents

1. **Strict Nonviolent Guardian Framing:** Never introduce violence, weapons, health bars, gore, or combat mechanics. Lakhey must remain a benevolent, playful cultural guardian who hoists Tuku aloft when caught.
2. **Respect Cultural Boundaries:** Do not make sacred images (Kumari, Bhairab raths, temple sanctums, deity masks) destructible, collectible, or obstacle hazards.
3. **Framerate-Independent Physics:** All gameplay logic must run on fixed delta time or frame-clamped updates. Do not attach game physics or scoring to raw monitor refresh rates.
4. **Device Resource Constraints:** High-DPI mobile devices must maintain `maxPixelRatio = 1.75`. Maintain GPU batching pools and zero-allocation scratch objects in per-frame update loops.
5. **No Secrets in Client Bundles:** Never place private API keys, server passwords, or sensitive credentials in client-side code.
6. **Preserve Single-Player Offline Capability:** Solo gameplay must remain 100% playable without an internet connection or backend server.
