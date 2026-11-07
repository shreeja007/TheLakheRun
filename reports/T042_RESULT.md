# T042 — Local two-player friend race

**Implementation state:** COMPLETE — local experiment, pending director acceptance
**Director review state:** PENDING
**Date:** 2026-11-07
**Ticket:** `tasks/T042_LOCAL_FRIEND_RACE.md`
**Branch:** `feat/t042-local-friend-race`, based on `feat/t041-obstacle-clarity`

## Summary

Built an experimental private two-player race alongside solo play: create a room, join by code/invite link, mutually ready, prepare a shared seeded course, count down, compare live distances, settle results, and mutually rematch on a new course. No account is required. The built game and socket service run together locally; LAN instructions support a later PC + phone playtest.

Distance decides the winner, rounded to the nearest tenth of a metre. A caught player's run stops at the contact distance; the existing catch animation cannot add race metres. The surviving player wins when they exceed that distance. Equal final distances tie. Matches have a five-minute cap, comparing only reported distances. Backgrounding, pausing, leaving, disconnected/stalled progress and missed preparation/start deadlines cancel without awarding a winner.

Race mode uses a fixed 120 Hz simulation, position-based hazard-row spacing and no skill hit-stop, so the course does not depend on display frame rate or skill celebrations. These changes are confined to race mode. Returning to solo restores the previous solo seed and existing timing rules. The character models, environment assets, cultural representations, solo difficulty curve, obstacle contacts, coins, settings and offline implementation are preserved. Solo catches and race catches share the existing local personal-best storage.

No live-site/VPS changes, deployment, remote push, DNS, account system, matchmaking, public leaderboard, chat, monetization, tracking SDK or new art/audio were added. This local experiment is not public-production acceptance.

## Changed files / assets

| Path | Why changed |
|---|---|
| `server/race-server.mjs` | In-memory private-room protocol, build/course handshake, readiness/preparation/countdown, progress validation, results/rematches, cancellation and resource limits |
| `server/index.mjs` | Standalone local server serving only `dist/`, with same-origin WebSockets, loopback default and explicit LAN/port flags |
| `scripts/race-plugin.mjs`, `vite.config.ts` | Attach the same service to Vite dev/preview; embed a source/dependency fingerprint and emit matching built-server metadata |
| `src/multiplayer/RaceClient.ts` | Native browser socket transport, clock estimate, handshake, heartbeat, disconnect and actionable errors |
| `src/multiplayer/FriendRace.ts`, `race.css` | Entry, private lobby, invite/copy fallback, countdown, live progress, results, rematch, focus/input isolation, interruption and restored-page room cleanup |
| `src/game/GameManager.ts` | Race-only fixed stepping, preparation/start/freeze/leave hooks, audio unlock and frozen contact-distance reporting/HUD |
| `src/world/ObstacleManager.ts` | Race-only position-based row spacing; solo remains on its existing spacing behavior |
| `src/main.ts`, `src/vite-env.d.ts`, `index.html` | Wire race UI and input/interruption guards, type the build fingerprint, and add the friend-race entry next to Play |
| `package.json`, `package-lock.json` | Pin MIT-licensed `ws` 8.22.1, add local/test commands, patch Vite 6.4.4 to 6.4.5 after a development-server advisory; npm also pruned unused optional Lightning CSS lock entries |
| `scripts/test-race-server.mjs`, `test-race-hosting.mjs`, `test-friend-race.mjs` | Protocol/abuse/resource checks, actual host integration, two-browser engine/UI flow and cross-frame-rate course checks |
| `docs/MULTIPLAYER_LOCAL.md`, `README.md` | Local/LAN commands, rules, failure behavior, manual playtest and production boundary |
| `tasks/T042_LOCAL_FRIEND_RACE.md`, `tasks/00_TASK_INDEX.md`, `docs/00_PROJECT_STATUS.md` | Record direct authorization and experimental ticket status; director decision log is untouched |
| `reports/T042_RESULT.md`, `reports/evidence/T042/` | Result, screenshots, logs and verification data |

The initial stacked entry button increased the start card's height and obstructed part of the Home screen button at 320 px. The actions now share one row. The smallest/shortest portrait layout omits the decorative speech bubble so the card clears the header. These are incidental layout changes required for the new entry.

## Verification commands and results

Verified on Node.js **24.11.1**, npm **11.6.2**, Windows. Browser suites run sequentially against the stable standalone production bundle at `http://127.0.0.1:4280`; no build was replaced during a counted passing suite.

- `npm install --save-exact ws@8.22.1`: succeeded. Audit exposed the existing Vite 6.4.4 advisory, so `npm install --save-dev --save-exact vite@6.4.5` was applied. `npm audit --json`: **0 vulnerabilities**; `npm audit --omit=dev`: **0 vulnerabilities**.
- `npm run build`: **PASS**, TypeScript and Vite 6.4.5. Offline snapshot: **33 files, 7,358,302 bytes**, version **`4f42f9a77c21dc5e`**; race fingerprint **`f71724b388d09b0b`**. The existing large-chunk warning remains. This is approximately 21 KB above the T041 snapshot; it is cache payload, not a measured compressed network transfer.
- `npm run serve:race`: **PASS**, loopback server on port 4280. `npm run serve:race -- --host 0.0.0.0` is documented for owner LAN testing; a physical LAN pairing was not performed.
- `npm run test:race:server`: **PASS, 10 tests**. Private rooms/capacity/codes/build mismatch, mutual preparation/start, early winner/ties, rematch isolation, disconnect cancellation, invalid progress, origin/binary/oversized/malformed/flood handling, idle expiry, resource caps, stale progress despite heartbeat, bounded match duration, room isolation and early-start rejection.
- `npm run test:race:hosting`: **PASS, 3 tests**. Built server, Vite dev and Vite preview each serve the game and create a real room using their correct build fingerprint. Standalone checks reject source/env/traversal requests, reject POST, support HEAD and avoid caching the worker indefinitely.
- `npm run test:race`: **PASS, all 13 scenarios** on the final build, zero page errors. Two browser contexts create/join a room, prepare a shared seed, count down, exchange progress, resolve an actual contact, mutually rematch, cancel on disconnect/background, clear stale rooms on synthetic page-cache restoration, join through invite links, fit 320 px/short landscape layouts and recover to solo when the service is unavailable. Eleven 40-second actual-engine runs compare two seeds at 12/24/30/60/120 FPS plus skill celebrations: identical hazard/coin generation, dynamic positions and distance. A separate real catch proves the character moves in the animation while race metres and the HUD stay fixed at contact.
- `$env:UI_TEST_URL = 'http://127.0.0.1:4280'; $env:UI_TEST_EVIDENCE_DIR = 'reports/evidence/T042/ui'; npm run test:ui`: **PASS, all 18 checks** on the final build. Desktop shortcuts, tutorial, touch, real collision/retry, narrow/landscape menus, blocked storage, install guidance, actual offline play, worker failure and waiting-update activation. Zero unexpected page errors.
- `$env:MOVEMENT_EVIDENCE_DIR = 'reports/evidence/T042/movement'; npm run test:movement`: **PASS**, zero page errors. Lane/pose stability, edge-bump recovery, held keys, low-FPS contacts and difficulty/fairness regression cases.
- `$env:OBSTACLE_EVIDENCE_DIR = 'reports/evidence/T042/obstacles'; npm run test:obstacles`: **PASS**, zero page errors. Flag contacts/reuse, solid contact after flags, jump/slide rules, 24 crossing timing cases, gate stops and review captures.
- `$env:SETTINGS_EVIDENCE_DIR = 'reports/evidence/T042/settings'; npm run test:settings`: **PASS**, zero page errors. Settings/storage fallback, volume buses, shake, vibration API stubs and best-distance marker regressions.
- `git diff --check` and `git diff --cached --check`: **PASS** in final review.

Earlier failed attempts are not counted as passed. The first UI run found the start-card overlap; a later run timed out reopening the isolated service-worker update page. A fresh final-build run passed all 18 checks, including that actual worker lifecycle. The transient lifecycle timeout's root cause is unconfirmed; worker implementation was not changed. The multiplayer harness initially read a stale hidden room code, and its added catch-animation scenario later appended rows to the last course-comparison sample. Room membership waiting, cleared hidden codes and separate collectors correct those issues. The collector failure is preserved in `evidence/T042/attempts/`. The hosting test initially expected Vite's development define inline; reading Vite 6's environment module verifies the real handshake correctly.

## Browser and device tests

- Tested: Windows, **headless Chrome 156.0.8078.80**, SwiftShader; two independent browser contexts, desktop and mobile viewport layouts, keyboard/input guards, synthetic background/page-cache lifecycle events, real socket disconnects, actual engine contacts and real service-worker behavior. The history-cache restoration branch is tested with synthetic lifecycle events, not a physical-device browser-history session.
- Visually inspected: game-rendered mobile lobby/race captures and desktop/narrow solo entry. Final captures are in the evidence directory.
- Not tested: human multiplayer playtest, physical Android/iPhone pairing, Safari, Firefox, real phone/GPU frame pacing, real vibration, internet latency/loss, VPS capacity, HTTPS deployment or reconnection across server restarts.
- In-app Browser setup failed with the environment's missing `sandboxPolicy` field. The repository's Playwright/Chrome tooling was used as fallback. No claim of in-app-browser verification.

## Evidence

- `evidence/T042/race-verification.json`: browser version, completed scenario checks and settled rounds.
- `evidence/T042/course-verification.json`: actual engine hazard/coin/moving-obstacle comparison for seeds 42 and 198761 across 12/24/30/60/120 FPS; repeated-round/skill and frozen-catch checks.
- `evidence/T042/hosting-verification.json`, `dependency-audit.json`, `server-tests.txt`, `hosting-tests.txt`: hosting, fingerprint, protocol and dependency evidence.
- `evidence/T042/desktop-entry.png`, `desktop-lobby.png`, `desktop-racing.png`, `desktop-result.png`: desktop race flow.
- `evidence/T042/mobile-lobby.png`, `mobile-countdown.png`, `mobile-racing.png`, `mobile-result.png`, `landscape-lobby.png`: compact layouts and results.
- `evidence/T042/service-unavailable.png`: failure recovery to solo.
- `evidence/T042/ui/`, `movement/`, `obstacles/`, `settings/`: existing-suite captures and structured results; command outputs are preserved alongside them.

Course endurance comparison disables collisions only to compare generated content over equal simulation time. The two-browser result and catch-distance scenarios use actual obstacle contacts. Mobile viewport captures and synthetic visibility/vibration checks do not establish physical-device performance.

## Assumptions, defects and blockers

- This is a casual friend-race prototype. Browser-supplied progress is checked for finite/monotonic distance and plausible speed, but browser collisions/inputs are not server-authoritative. Modified clients can still cheat. No prizes, ranked/public competitive guarantees or money-linked outcomes.
- Race simulation is fixed-step, but rendering below 10 FPS, suspension, network jitter and clock-estimation error can affect the experience. Only local same-PC networking was measured functionally; real internet fairness/capacity is unverified.
- Rooms, connection IDs and IP-based connection counts exist only in memory. There are no accounts, reconnect/resume, spectator mode, saved match history, analytics or public discovery. Refresh/disconnect ends the room rather than granting the opponent a win.
- Limits: 100 rooms, 200 socket connections, 8 connections/IP, 1 KiB messages, 30 messages/second/socket, bounded output buffers, 12-second stale progress, 15-minute inactive lobby/result expiry, five-minute matches. They are configured prototype bounds, not load-test evidence. A reverse proxy would need reviewed proxy-aware connection limits.
- A static-only host cannot run this socket server. Offline solo remains available; multiplayer always needs a live same-origin service. Old cached game builds are rejected by the build handshake with close/reopen guidance.
- Standalone defaults to loopback. LAN testing requires an explicit bind, reachable private-network IP and owner-managed firewall access. No firewall or server configuration was changed. Public HTTPS, reverse-proxy upgrades, operations, privacy/release review and load/latency tests remain outside this local ticket.
- Existing cultural/asset-rights and physical-device acceptance gates remain open. No new authenticity or rights claims are made.

## Director approvals requested

No clarification is required to finish this authorized local experiment. After hands-on testing, accept/revise/reject the two-player loop, distance/tie rules, interruptions without a winner, five-minute cap, presentation and the race-only removal of skill hit-stop. Public deployment and any ranked/monetized expansion require their own authorization; this report does not record those decisions as approved.

## Suggested next ticket

One focused **PC + physical phone friend-race acceptance/tuning** ticket, including weaker-device performance and realistic network conditions. Decide whether to retain the experiment after that playtest. Do not start automatically.
