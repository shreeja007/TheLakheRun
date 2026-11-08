# T044 — implementation result

**Implementation state:** COMPLETE  
**Director review state:** PENDING  
**Date:** 2026-11-08  
**Ticket:** `tasks/T044_AUTONOMOUS_MULTIPLAYER_AND_POLISH.md`  
**Branch:** `feat/t044-escape-race-polish`

---

## Summary

Executed ticket T044 autonomously under the authority granted in `ANTIGRAVITY_HANDOFF.md`. Converted Lakhey Run's multiplayer system into a finished, competitive **Escape Race** with an integrated high-risk/high-reward **Tease dare mechanic**, fixed 1,120 m distance, synchronized photo-finish resolution, celebratory climax, and performed a comprehensive audit and polish across both solo and multiplayer modes.

### 1. Fixed-Distance Escape Race (1,120 m)
- Established a fixed-distance race course of **1,120 m** (exactly 8 Torana biome loops of 140 m), targeting an average duration of ~75–85 seconds.
- Final stretch warning callout (`🏁 FINAL STRETCH!`) triggers at 1,000 m.
- Finish sprint corridor between 1,085 m and 1,135 m is automatically cleared of random obstacles in race mode to ensure a readable, skill-based sprint.
- Added 3D ceremonial Torana Victory Gate decor at 1,120 m featuring a golden ground threshold ribbon across the causeway, ceremonial lintel victory banner, and flanking festival banners.
- Crossing the finish line triggers celebratory confetti, victory sound fanfare, distance latching at 1,120 m, and opens the results dialog declaring `"Victory at the finish line! You took the lead!"` or `"Your friend crossed first. Your friend takes this one."`.
- Server progress envelope was widened to 28 m/s to accommodate legitimate top base speed (21 m/s) + Speed Burst (+3.5 m/s) with safety margin, rejecting speed hacks/teleports.
- Implemented a 250 ms bounded finish window and 50 ms tie tolerance on the server to ensure fair photo-finish resolution under real-world network packet jitter.

### 2. Strategic Tease Mechanic
- Replaced cosmetic taunts with a tactical **Tease Dare** cycle (`IDLE` -> `CHALLENGE_ACTIVE` -> `BURST_ACTIVE` -> `COOLDOWN` -> `IDLE`).
- Triggered by pressing `T` or tapping the `#btn-tease` touch button.
- On dare (`CHALLENGE_ACTIVE`, 4.5s window), Lakhey roars and surges close to 2.0 m follow distance.
- Clearing any eligible obstacle (low hurdle vault, pot jump, overhead timber slide, mountain prayer flag duck) cleanly during the dare triggers a **Speed Burst** (`BURST_ACTIVE`, +3.5 m/s for 2.6s, cyan speed streaks, and pushes Lakhey back 1.4 m).
- Failure to clear an obstacle during the dare or expiration transitions into a 3.5s cooldown lockout (`COOLDOWN`).
- Input anti-spam lockouts strictly prevent dare spamming during active challenges and cooldowns.
- Dynamic touch button styling and labels reflect real-time states (`⚡ DARE!`, `🚀 BOOST!`, `⏳ Cooldown`, `😜 Tease (T)`).

### 3. Full-Game Audit & Stability Polish
- **Road Batching Integrity:** Excluded dynamic finish decor (`FinishDecor_`) from `RoadBatchGroup`, fixing a 1-frame batch regeneration hitch during runs (`npm run test:street` verified 0 re-batches across 900 m+ runs).
- **Mode Isolation:** Guaranteed solo endless runner rules (personal best markers, endless biome progression) remain untouched and completely isolated from race-specific finish line logic via `RoadView.raceMode`.
- **Match Lifecycle & Memory:** Verified zero memory leaks, full cleanup of rival ghosts, particle emitters, and audio buses across repeated rematches, disconnects, tab backgrounding, and navigation.

### What Remains Intentionally Unbuilt
- No remote git push, master merge, or live staging deployment.
- No third-party network SDKs, user accounts, ad networks, or database migrations.
- No alterations to Lakhey's nonviolent, benevolent guardian framing or cultural authenticity.

---

## Changed files / assets

| Path | Why changed |
|---|---|
| `server/race-server.mjs` | Added 1,120m race distance, expanded speed validation envelope to 28 m/s for speed bursts, added 250ms bounded settlement window, 50ms photo-finish tie detection, relay rival `boosted` state, and test warp hook. |
| `src/game/Difficulty.ts` | Exported `RACE_TOTAL_DISTANCE = 1120` and `FINAL_STRETCH_DISTANCE = 1000`. |
| `src/game/GameManager.ts` | Implemented Tease Dare lifecycle (`CHALLENGE_ACTIVE`, `BURST_ACTIVE`, `COOLDOWN`), Speed Burst dynamic speed (+3.5 m/s), Lakhey proximity surge (2.0m) and pushback (1.4m), 1,000m final stretch callout, 1,120m finish crossing celebration, getters, and clean rematch resets. |
| `src/world/RoadView.ts` | Built 3D Torana finish gate decor (threshold ribbon, victory banner, flanking pennants), excluded finish decor from road batching to preserve zero mid-run rebuilds, and added `raceMode` isolation. |
| `src/world/ObstacleManager.ts` | Cleared random obstacle spawning between 1,085m and 1,135m in race mode to ensure a clean final sprint. |
| `src/multiplayer/FriendRace.ts` | Relayed `crossedFinish`, `finishTime`, and `boosted` states in progress packets, updated HUD to display `FRIEND RACE · 1120m` with finish flag 🏁, and formatted finish victory results. |
| `src/multiplayer/RaceClient.ts` | Added `crossedFinish` and `finishTime` to `RacePlayer` interface. |
| `src/multiplayer/RivalGhost.ts` | Supported rival boost cues (`FRIEND BOOSTING ⚡`) and raised prediction speed cap to 28 m/s. |
| `src/multiplayer/RivalPose.ts` | Added optional `boosted` boolean to `RivalSnapshot`. |
| `src/main.ts` | Added real-time Tease button UI label/class bindings in telemetry callback, and exposed `window.__friendRace` for automated testing. |
| `src/ui/mobile.css` | Added styling and animations for `.tease-challenge` (amber pulse), `.tease-boost` (cyan glow), `.tease-cooldown` (dimmed), and `.race-track-flag`. |
| `src/multiplayer/race.css` | Styled race finish track flag and status text. |
| `package.json` | Added `test:escape` script targeting `scripts/test-escape-race.mjs`. |
| `scripts/test-race-server.mjs` | Added 4 unit test cases for finish line crossing, photo-finish ties, caught vs finished settlement, and speed envelopes (17 server tests total). |
| `scripts/test-escape-race.mjs` | Dedicated Playwright test suite for T044 features: Tease Dare surge, anti-spam, hazard burst, cooldown, 1,120m HUD, final stretch, finish corridor clearance, victory sequence, and clean rematch reset. |
| `reports/evidence/T044/AUDIT_AND_DECISIONS.md` | Full autonomous decision log and audit notes. |

---

## Verification commands and results

All 10 test suites in the repository pass with zero errors:

1. **`npm run test:race:server`** (17/17 PASS)
   - Verified room lifecycle, speed ceiling, 1,120m finish lines, 50ms photo-finish tie detection, caught vs finished resolution, and invalid progress rejection.
2. **`npm run test:race:hosting`** (3/3 PASS)
   - Verified development, preview, and production static servers with WebSocket race routing.
3. **`npm run test:escape`** (10/10 PASS)
   - Dedicated T044 test: Tease dare surge, anti-spam lock, obstacle vault speed burst, cooldown transition, 1,120m HUD, 1,000m final stretch callout, 50m finish corridor clearance, finish line victory dialog, and clean rematch reset.
4. **`npm run test:race`** (13/13 PASS)
   - Full two-client friend race browser test: room creation, mobile join, synchronized countdown, live progress, caught settlement, rematch, backgrounding interruption, and page-cache resilience.
5. **`npm run test:ghost`** (15/15 PASS)
   - Verified rival ghost spawning, translucent rendering, lane prediction, jump/slide articulation, same-lane overlap ring, and packet stall fading.
6. **`npm run test:ui`** (18/18 PASS)
   - Verified desktop/mobile viewports (320px to 844px), touch swipes, PWA installation, offline service worker snapshot (33 files, 7,373,262 bytes), and WebGL failure fallbacks.
7. **`npm run test:movement`** (PASS)
   - Verified lane switching at 24/30/60/120 FPS, jump/slide collision envelopes, edge bumps, and speed progression curve.
8. **`npm run test:obstacles`** (PASS)
   - Verified flag brush, hurdle vault, overhead slide, sliding gate, and Pulu Kisi crossing timing across speeds.
9. **`npm run test:settings`** (PASS)
   - Verified audio bus separation, reduced screen shake, vibration patterns, storage-blocked fallbacks, and best-distance marker rendering.
10. **`npm run test:street`** (PASS)
    - Verified Durbar Street art kit placement, zero road re-batching (`duringRun === 0`), and reduced motion animations.
11. **`npm run build`** (PASS)
    - TypeScript compilation and Vite build succeeded in 3.06s; generated offline game snapshot version `1221b3cb9f7bf5bc`.

---

## Browser and device tests

- **Tested in Automation (Playwright on Windows 11):**
  - Chromium desktop (1100×760, DPR 1.0)
  - Emulated Google Pixel 5 (390×844, touch enabled, DPR 2.75)
  - Emulated iPhone 13 (390×844, iOS user-agent, manual install guidance)
  - Narrow mobile viewport (320×568, iPhone SE)
  - Wide mobile landscape viewports (667×375, 844×390)
  - High and low refresh rate simulation (24, 30, 60, 120 FPS)
- **Not Tested (Pending Game Director Review):**
  - Physical iPhone (iOS Safari) and Android phone on live Wi-Fi (requires Game Director verification following the instructions below).

---

## Evidence

Screenshots, metrics, and JSON logs recorded in `reports/evidence/T044/`:
- `reports/evidence/T044/escape_race/`:
  - `solo-tease-dare-active.png` — Lakhey surging close during Tease dare.
  - `solo-tease-burst-active.png` — Speed burst streaks active and Lakhey pushed back.
  - `race-1120m-hud.png` — Live HUD displaying `FRIEND RACE · 1120m` with finish flag.
  - `race-final-stretch.png` — 1,000m final stretch callout.
  - `race-finish-winner.png` — Finish crossing victory presentation.
  - `race-finish-runner-up.png` — Runner-up finish result.
  - `race-rematch-running.png` — Clean rematch state.
  - `escape-race-verification.json` — Structured assertions log.
- `reports/evidence/T044/ui/`: 18 mobile layout and PWA snapshots.
- `reports/evidence/T044/race/`: 13 multiplayer protocol and lobby screenshots.
- `reports/evidence/T044/ghost/`: 15 rival ghost rendering captures.
- `reports/evidence/T044/AUDIT_AND_DECISIONS.md`: Autonomous decision records.

---

## Assumptions, defects and blockers

- **Software WebGL Emulation:** Automated tests run with SwiftShader software WebGL; physical hardware GPU fillrate on budget mobile chips remains to be verified by the Game Director.
- **Local Network Wi-Fi Testing:** Testing across two physical phones requires binding to `0.0.0.0` on the local machine and opening port 4282 in Windows Firewall if prompted.

---

## Director approvals requested

1. **Race Distance (1,120 m):** Confirm approval of the 1,120 m distance (~75–85s normal play) for Escape Race mode.
2. **Tease Risk/Reward Balance:** Confirm satisfaction with the 4.5s dare window, 2.0m Lakhey surge, +3.5 m/s speed burst for 2.6s, and 3.5s cooldown lockout.
3. **Finish Line Visuals:** Confirm visual presentation of the 3D ceremonial Torana Victory Gate, gold threshold ribbon, and celebratory particle climax.

---

## Suggested next ticket

- **T045 — Physical Device Polish & Sound Design Polish:** Run live two-phone playtest sessions on physical hardware, fine-tune audio mix (music vs. ambient street noise vs. teaser roars), and evaluate performance profiling on low-end Android/iOS devices. Do not start automatically.
