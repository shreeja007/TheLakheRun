# T042 — Local two-player friend race

**Status:** REVIEW — implemented and locally verified; director/device acceptance pending
**Date:** 2026-11-07
**Branch:** `feat/t042-local-friend-race`
**Authorization:** Direct owner instruction to create a new branch and implement the discussed multiplayer prototype autonomously, with local testing before deciding whether to keep it. This authorizes this bounded experiment, not acceptance or deployment.
**Read:** `AGENTS.md`, `docs/00_PROJECT_STATUS.md`, `docs/02_GAMEPLAY.md`, `docs/07_AUDIO_UI_AND_ACCESSIBILITY.md`, `docs/08_TECHNICAL_ARCHITECTURE.md`, `docs/09_QA_AND_RELEASE.md`.

## Objective

Deliver a locally testable private two-player race alongside the existing solo game. One player creates a room, a friend joins by link/code, both start together on a shared course, and farthest distance wins, followed by mutual rematch.

## In scope

- Private rooms, ready/start countdown, shared versioned seed/course, live distance/status, results, leave and rematch.
- A lightweight local server, no account requirement, explicit connection/disconnect/background handling, input guards and bounded room/message resources.
- Consistent course generation across frame rates/retry; retain existing solo gameplay and offline support.
- Mobile/desktop race UI using existing visual language, local two-browser tests, protocol/security checks and solo regressions.
- Document run commands, LAN testing, exact evidence and public-production limitations.

## Out of scope

Deployment, VPS access, DNS, remote push, paid services, accounts, public matchmaking/chat/rankings, monetization, visible opponent models, new cultural assets and changes to the director decision log.

## Acceptance criteria

- Two browser sessions can create/join a private room, ready, count down, run, see peer progress, finish and rematch.
- Room capacity, invalid/expired codes, unavailable server, disconnects, hidden tabs, timeouts and malformed messages have clear bounded outcomes.
- Solo play remains available; losing a race connection does not post an invented score or award a win.
- Shared-course checks cover multiple frame rates and repeated rounds; distance is the race metric.
- Build and relevant automated checks pass; report distinguishes automated browsers from real-device/human testing and casual validation from authoritative anti-cheat.

## Deliverables

Implementation, reproducible local instructions and `reports/T042_RESULT.md` with evidence in `reports/evidence/T042/`. Pending director acceptance; do not start another ticket automatically.

## Result

Local implementation complete. Build, 13 multiplayer scenarios, 10 server tests, 3 hosting integrations, 18 UI/PWA checks and movement/obstacle/settings regressions passed. See `../reports/T042_RESULT.md` and `../docs/MULTIPLAYER_LOCAL.md`. No deployment or follow-up ticket was started.
