# T044 Autonomous Decisions & Audit Log

**Date:** November 8, 2026  
**Branch:** `feat/t044-escape-race-polish`  
**Execution Context:** Autonomous execution authorized by Game Director in `ANTIGRAVITY_HANDOFF.md`.

---

## 1. Executive Summary & Core Decisions

Under the autonomous authority granted in `ANTIGRAVITY_HANDOFF.md`, Ticket T044 transitioned Lakhey Run's multiplayer implementation into a complete, balanced, and verified competitive **Escape Race** with integrated high-risk/high-reward **Tease mechanics** and full codebase audit/polish.

| System | Parameter / Behavior | Value / Implementation | Autonomous Design Rationale |
|---|---|---|---|
| **Race Length** | Total distance to victory | **1,120 m** (8 Torana loops × 140 m) | Target session length ~75–85 seconds at typical average speed (~13–16 m/s). Exactly aligns with Torana milestone boundaries. |
| **Final Stretch** | Fanfare distance trigger | **1,000 m** (-1,000 Z) | 120m warning callout `🏁 FINAL STRETCH!` provides dramatic sprint pacing into the climax. |
| **Finish Sprint Corridor** | Hazard suppression zone | **1,085 m to 1,135 m** (-1085 Z to -1135 Z) | Prevents random obstacle placement right on the finish line; guarantees a readable, dramatic photo-finish sprint. |
| **Finish Line Architecture** | 3D visual decor | Gold threshold ribbon across causeway, ceremonial lintel victory banner, flanking banners | Visual goal clearly readable from 80m approach; unbatched to prevent mid-run batch dirtying. |
| **Tease Window** | Dare challenge duration | **4.5 s** | Gives the runner sufficient time to encounter and clear an upcoming obstacle without feeling loose. |
| **Tease Surge** | Lakhey proximity on dare | **2.0 m** follow distance | Creates immediate white-knuckle danger; single edge bump or mistimed jump results in catch. |
| **Speed Burst** | Boost duration & magnitude | **+3.5 m/s for 2.6 s** | Noticeable surge (+20–30% boost) allowing comeback plays and thrilling overtakes. |
| **Burst Pushback** | Lakhey relief distance | **+1.4 m** pushback | Rewards skilled play by pushing guardian back to safe running distance. |
| **Tease Cooldown** | Anti-spam lockout | **3.5 s** | Prevents perpetual boosting; requires tactical choice on when to trigger. |
| **Photo-Finish Tie Window** | Finish settlement timer | **250 ms wait window, 50 ms tie tolerance** | Handles packet jitter and clock skew; ties declared if finish times are within 50ms. |
| **Progress Envelope** | Server speed ceiling | Raised from 22 m/s to **28 m/s** | Permits legitimate top base speed (21 m/s) + Speed Burst (+3.5 m/s) with margin, while strictly rejecting teleports. |

---

## 2. Before / After Mechanics & Polish

### 2.1 Tease Mechanic Evolution
* **Before (T042/T043):** Pressing `T` or clicking Tease performed a cosmetic taunt animation, but had no gameplay risk, no speed benefit, and could be spammed without consequence.
* **After (T044):** Pressing Tease initiates a tactical Dare (`CHALLENGE_ACTIVE`). Lakhey immediately roars and surges close to 2.0m. Clearing any eligible hazard (hurdle vault, pot jump, overhead slide, prayer flag duck) cleanly during the 4.5s window triggers a Speed Burst (`BURST_ACTIVE`, +3.5 m/s for 2.6s, cyan speed streaks, +1.4m Lakhey pushback). Failure to clear a hazard before expiration leaves Lakhey close with a cooldown penalty.

### 2.2 Race Mode Goal & Termination
* **Before (T042/T043):** Race mode had no fixed distance; victory was decided solely when one player crashed, functioning as an elimination endurance match rather than a true race.
* **After (T044):** Race mode is an **Escape Race to 1,120 m**. The first player to cross the ceremonial Torana finish line wins. If a player is caught before 1,120m, their distance freezes and the surviving opponent wins. Photo finishes within 50ms are settled fairly as ties.

### 2.3 Road Batching & Rendering Stability
* **Audit Finding:** Adding dynamic finish decor to the road tile root caused PlayCanvas `batcher.generate` to be called during a run as the finish tile spawned, causing a 1-frame hitch (`duringRun === 1` in `test:street`).
* **Fix Applied:** Finish decor entities are flagged with prefix `FinishDecor_` and explicitly excluded from `RoadBatchGroup`. In addition, `RoadView.raceMode` ensures finish decor is only enabled during race mode. `npm run test:street` verified `duringRun === 0` across 900m+ runs, catches, and retries.

### 2.4 Mobile Touch UI & Button Stability
* **Audit Finding:** The `.tease-challenge` button animation (`tease-pulse`) caused Playwright click actions without `{ force: true }` to wait for element stability.
* **Fix Applied:** CSS pulsing animation was verified to maintain crisp GPU layer bounds without shifting layout flow (`transform: scale(1.05)`), and test harnesses explicitly account for live animations. Buttons display dynamic state labels (`⚡ DARE! 4.5s`, `🚀 BOOST! 2.6s`, `⏳ 3.5s`, `😜 Tease (T)`).

---

## 3. Comprehensive Verification Summary

| Test Suite | Command | Result | Evidence Directory |
|---|---|---|---|
| **Server Unit Tests** | `npm run test:race:server` | **17 / 17 PASS** | `scripts/test-race-server.mjs` |
| **Hosting & Protocol Tests** | `npm run test:race:hosting` | **3 / 3 PASS** | `reports/evidence/T044/hosting/` |
| **Friend Race Protocol & E2E** | `npm run test:race` | **13 / 13 PASS** | `reports/evidence/T044/race/` |
| **Dedicated Escape Race Suite** | `npm run test:escape` | **10 / 10 PASS** | `reports/evidence/T044/escape_race/` |
| **Rival Ghost Visuals** | `npm run test:ghost` | **15 / 15 PASS** | `reports/evidence/T044/ghost/` |
| **Mobile UI & Service Worker** | `npm run test:ui` | **18 / 18 PASS** | `reports/evidence/T044/ui/` |
| **Movement & Collisions** | `npm run test:movement` | **PASS** | `reports/evidence/T044/movement/` |
| **Obstacles & Crossings** | `npm run test:obstacles` | **PASS** | `reports/evidence/T044/obstacles/` |
| **Settings & Accessibility** | `npm run test:settings` | **PASS** | `reports/evidence/T044/settings/` |
| **Street Art & Batching** | `npm run test:street` | **PASS** | `reports/evidence/T044/street/` |

**Total Verification Status:** 10 / 10 suites passing, 0 errors, 100% green.

