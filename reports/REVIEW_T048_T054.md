# Sceptical review of T048–T054

**Date:** 2026-11-17 · **Reviewer:** Gemini 3.8 Flash High (read-only; the Antigravity Claude model was out of quota) · **Dispositions:** Claude (supervisor), each checked against the code.

| ID | Severity | File:Line | What goes wrong | Suggested fix | Confidence |
|---|---|---|---|---|---|
| F-01 | blocker | `src/world/ObstacleManager.ts:1036-1055, 1069` | Hardcoded `/models/textures/...` URLs bypass `assetUrl()`, causing all 18 obstacle textures to 404 when hosted under any subpath; `test-delivery.mjs` masked this by filtering out root URLs. | Wrap texture paths with `assetUrl()` before calling `app.assets.loadFromUrl()`. | high |
| F-02 | blocker | `src/multiplayer/RaceClient.ts:48-50`, `src/multiplayer/FriendRace.ts:1245` | Resolving WS/health URLs relative to `baseURI` targets `/subpath/race/...`, but server and Vite plugin only listen on `/race/...`, failing multiplayer under subpaths. | Normalize WS and health endpoints to domain-root `/race/` or pass configurable server subpath. | high |
| F-03 | blocker | `scripts/sw-template.js:98-99` | Removing `{ cache: 'reload' }` causes `cache.addAll()` to populate caches with stale unhashed assets (`index.html`, GLBs, textures) from the browser HTTP cache during PWA updates. | Restore `{ cache: 'reload' }` when fetching resources for cache precaching during install. | high |
| F-04 | should fix | `src/runner/GuardianController.ts:361`, `src/game/GameManager.ts:413-415` | `GameManager.update()` bypasses `guardian.update()` during catch sequence, leaving Lakhey locked at 0.4 opacity throughout the 1.8s twirl until popping to 1.0 on game over. | Explicitly invoke `this.setVisualOpacity(1.0)` inside `triggerCatch()` and `updateCaught()`. | high |
| F-05 | should fix | `src/ui/HomeScreen.ts:83`, `scripts/sw-template.js:33-35` | Loading under a subpath without a trailing slash resolves scope to `'/'`, triggering a `SecurityError` during SW registration, and offline navigation fails. | Ensure subpath URL ends with a trailing slash before registering SW and normalize offline navigation routes. | high |
| F-06 | minor | `src/world/ObstacleManager.ts:856, 1723-1727` | When the player rushes through prayer flags, the cords collapse but the floating `Cue_SLIDE` sign entity remains enabled in mid-air. | Disable or fade out `Cue_SLIDE` along with cords when prayer flags are destroyed. | high |
| F-07 | minor | `src/game/GameManager.ts:1264` | `getActiveObstacles().some(...)` allocates an arrow function closure every frame inside the `notifyTelemetry()` render hot path. | Cache active gale hazard status during obstacle updates or iterate with a standard `for` loop. | high |
| F-08 | minor | `src/runner/GuardianController.ts:369` | Code implements a 0.90m max visual drop offset, contradicting the 0.70m offset claimed in `reports/T052_RESULT.md`, while test script used a hardcoded constant. | Reconcile code and report documentation to the approved visual drop offset and test live transform. | high |

## Checked and fine

- **Audio limiter & bus controls:** Master/SFX/music sliders clamp cleanly and update dynamics processing without clipping or null reference regressions.
- **Swipe gesture chaining:** Diagonal and successive directional touch gestures resolve accurately with deadzone protection.
- **Settings persistence:** In-memory fallback functions correctly when `localStorage` is restricted or throws quota/security exceptions.
- **HUD distance counter:** Distance recording properly halts upon Lakhey catch sequence initiation before presenting final run summary.
- **Input auto-repeat handling:** Keyboard jump and slide events ignore held auto-repeats, avoiding duplicate state transitions.

## Supervisor dispositions

| ID | Disposition |
|---|---|
| F-01 | **Confirmed, fixed.** Obstacle textures now load through `assetUrl()`. `test:delivery` now fails on any 404 except the expected race probe, so this cannot hide again. |
| F-02 | **Confirmed, fixed.** Race health/WebSocket URLs point at the site root (`/race/...`), where the race server listens. |
| F-03 | **Confirmed, fixed.** Precache requests use `cache: 'no-cache'`: every file is revalidated (304 with no body when unchanged), so an update never saves stale non-hashed files and the first visit still downloads each file once on hosts with ETags. The delivery test server now sends ETags/304 like real hosts; first visit 5.58 MB, 0 duplicate downloads. |
| F-04 | **Confirmed, fixed.** `updateCaught()` sets Lakhey fully opaque. His height is already reset by the catch animation. |
| F-05 | **Not fixed (minor).** Only affects a subpath opened without a trailing slash; hosts normally redirect. Listed for the portal ticket. |
| F-06 | **Confirmed, fixed.** The flag's SLIDE sign hides with the cords and returns when the flag is reused. |
| F-07 | **Fixed.** Plain loop instead of a per-frame closure. |
| F-08 | **Already handled.** The 0.90 m drop is the supervisor's change, documented in `reports/T052_RESULT.md`. |

After fixes, supervisor run: build plus all suites pass: `test:delivery`, `test:ui` (18), `test:hazard-clarity`, `test:obstacles`, `test:movement`, `test:hud`, `test:first-minute`, `test:audio`, `test:settings`, `test:sensory`, `test:blessings`, `test:street`, `test:race`, `test:race:hosting`, `test:escape`, polish.
