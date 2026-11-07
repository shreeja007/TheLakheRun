# T043 — Visible live rival ghost

**Implementation state:** COMPLETE — local implementation; director/two-phone acceptance pending
**Director review state:** PENDING
**Date:** 2026-11-07
**Ticket:** `tasks/T043_LIVE_RIVAL_GHOST.md`
**Branch:** `feat/t043-live-rival-ghost`, based on T042

## Summary

The owner reported that T042 worked in a local two-phone test but did not feel like multiplayer. Added a visible, translucent live rival on the course using the existing Tuku model, an identifying floor ring and LIVE FRIEND label. Actual remote lane/height/root rotation and thirteen articulated-node transforms drive the ghost, including jumps, slides, dodges and teasing. The owner still needs to judge the resulting intensity on their phones.

The ghost is visual only: no controller, collider, input, audio or scoring ownership. Same-lane overlap remains translucent; off-screen rivals retain an ahead/behind gap cue. A small interpolation buffer smooths poses, bounded prediction covers brief gaps, stale poses fade, and results/leave/disconnect/rematches clear the visual state. Missing models use an original code-native fallback. A missing peer rig retains the receiver's valid prepared skeleton instead of applying empty joint transforms.

The race-only camera changes from 6.6 m behind / 4.2 m high to 9.8 m behind / 4.8 m high, with 6 degrees extra FOV and less lateral tracking, so neighbouring runners fit on portrait screens. The live model is a cyan visual shell scaled 3.5% for overlap visibility. These presentation choices are pending director review. Solo retains its existing camera. The ghost does not move the actual opponent ahead artificially; its small visual latency/prediction is separate from authoritative result comparison.

Solo/race physics, seeds, difficulty, obstacle contacts, distance/tie/cap rules, coins, original materials/models, cultural content and audio are preserved. No new downloaded asset, dependency, character costume, story, account, chat, matchmaking, ranking, monetization, deployment, VPS/firewall/DNS change or remote push. `docs/10_DECISIONS.md` is untouched.

## Changed files / assets

| Path | Why changed |
|---|---|
| `src/multiplayer/RivalPose.ts` | Compact visual transform schema and existing joint-name order |
| `src/multiplayer/RivalGhost.ts` | Independent material/model clone, code-native fallback/ring, reusable batch group, interpolation/prediction/fade, positional labels and cleanup |
| `src/runner/PlayerController.ts` | Read-only pose capture/model clone/rig availability, finished-pose forward-offset guard and race-only camera view flag |
| `src/game/GameManager.ts` | Enable the wider view only for race preparation and restore it on leave |
| `src/multiplayer/FriendRace.ts`, `RaceClient.ts` | Send/receive peer-only poses up to 10 Hz, integrate ghost lifecycle, relative-gap feedback |
| `src/multiplayer/race.css`, `src/main.ts` | Noninteractive readable labels, per-frame visual update and existing shader warm-up integration |
| `server/race-server.mjs` | Validate bounded visual data, relay only to the room peer, ignore in-flight round packets after cancellation so they cannot overwrite its reason |
| `scripts/test-rival-ghost.mjs`, `package.json` | Two-browser visual/transport/cleanup/fallback verification and `test:ghost` command |
| `scripts/test-race-server.mjs` | Pose type/bounds/quaternion/peer isolation/payload checks and late-packet cleanup; give the synthetic cap test 800 ms rather than 100 ms under software-renderer load (production cap remains five minutes) |
| `scripts/test-race-hosting.mjs` | Optional evidence destination to preserve earlier ticket evidence |
| `scripts/test-friend-race.mjs`, `scripts/test-movement.mjs` | Controlled collision scene during captures, nonempty course assertion, late-run catch-pose validation, DOM-ready/engine-ready navigation and on-demand rendering for manual physics checks |
| `docs/MULTIPLAYER_LOCAL.md`, `README.md` | Updated local two-phone instructions and visual/network limitations |
| `tasks/T043_LIVE_RIVAL_GHOST.md`, `tasks/00_TASK_INDEX.md`, `docs/00_PROJECT_STATUS.md` | Direct authorization and review tracking without claiming director acceptance |
| `reports/T043_RESULT.md`, `reports/evidence/T043/` | Report, captures, structured results and command outputs |

No Blender deliverables are needed: the existing GLB is reused without editing, while fallback/ring geometry and the visual material are original TypeScript. Original asset rights/cultural review gates remain open.

## Verification commands and results

Windows, Node 24.11.1, npm 11.6.2. Browser suites run sequentially against the stable standalone production server at `http://127.0.0.1:4286`; no build replacement during passing checks.

- `npm run build`: **PASS**, TypeScript and Vite. Final snapshot **33 files, 7,366,907 bytes**, version **`2c9a7da29667c9e2`**; race fingerprint **`76940d4fd1195579`**. Added cache payload versus T042: **8,605 bytes**. No extra model file/download. Existing large-chunk warning remains. Cache bytes are not measured compressed transfer.
- `npm run serve:race -- --port 4286`: **PASS**, standalone loopback review server. The owner's existing LAN/VPS processes were not stopped or reconfigured.
- `npm run test:ghost`: **PASS, 15 checks** on the final build, headless Chrome 156.0.8078.80, zero unexpected page errors. Real browser sockets and two real engine contexts verify lane/jump/slide, original-material independence, no collider, overlap, stale-pose fade/recovery, caught peers correctly retaining a finished marker, actual results/rematch cleanup, behind-camera cue, room cleanup/reuse, disconnect/solo and missing-model behavior on both peers. Captures cover 390 px portrait, 320 px fallback and short landscape. Visual endurance disables obstacle collisions; the caught-peer case restores actual contacts and uses a real injected obstacle to settle a race.
- `npm run test:race:server`: **PASS, 13 tests**. Existing scoring/room/failure/resource checks plus pose bounds/quaternions, peer isolation, sender-ID ownership, payload budget, invalid-pose cancellation and ignored late round packets.
- `$env:HOSTING_EVIDENCE_DIR = 'reports/evidence/T043'; npm run test:race:hosting`: **PASS, 3 integrations** (standalone, Vite dev and preview), matching fingerprints and static-source isolation. The first run wrote the old default T042 metadata; that generated change was restored, an optional destination added, and fresh T043 evidence recorded.
- `$env:UI_TEST_URL = 'http://127.0.0.1:4286'; $env:UI_TEST_EVIDENCE_DIR = 'reports/evidence/T043/ui'; npm run test:ui`: **PASS, all 18 checks**, including real offline play, waiting-update activation, touch/keyboard, controls/settings isolation, denied storage and layout/failure checks. Zero unexpected page errors.
- `$env:RACE_EVIDENCE_DIR = 'reports/evidence/T043/race'; npm run test:race`: **PASS, 13 scenarios**, zero page errors. Real contact/outcome, rematch, interruption, offline-service recovery and deterministic-course comparisons remain correct. A late-run catch at **2,000.09 m** kept result/HUD distance fixed while the animation moved to **2,008.82 m**; its visual packet remained valid with zero forward offset. The final renderer-only terminal-state adjustment was then verified again by `test:ghost`.
- `$env:MOVEMENT_EVIDENCE_DIR = 'reports/evidence/T043/movement'; npm run test:movement`: **PASS**, zero page errors, including pose clearance, lane stability, buffered/held controls, edge bumps/recovery, low-FPS contacts and 2,400 generated difficulty rows with no complete walls. The original continuous-render run passed; the on-demand-render harness rerun also passed without changing gameplay assertions.
- `git diff --check` and `git diff --cached --check`: **PASS** in final review.

Measured visual cost: one reusable ghost group with **two dynamic batches**, 30 source mesh instances (existing 29-part model plus ring) and no collider. Observed largest pose/progress message: **554 bytes**, below the unchanged 1 KiB limit; client pose cap is 10 Hz, normal room state remains 5 Hz and per-socket limit remains 30 messages/second. The recorded average packet frequency includes room setup/idle intervals and is not a bandwidth/load benchmark. Wider camera framing can increase scenery draw calls beyond the two ghost batches; physical-phone frame pacing is unverified.

Earlier failed attempts are not counted as passes: the off-screen harness removed all app-update callbacks, after which the server cancelled for stalled progress and the test timed out. Keeping the live app/network/visual updates while freezing only the peer's simulation gives a passing off-screen check. An early proxy-based socket interception was replaced by a native-socket pose-delivery filter for the stale-data test. The original 100 ms synthetic server-cap test also raced against software-renderer load; its longer fixture deadline checks the same real five-minute production rule. Failure evidence is preserved under `evidence/T043/attempts/`. Visual review caught the portrait out-of-frame rival, which led to the explicit race-only camera adjustment before final captures.

The original race-capture harness also let both runners hit the same generated first obstacle during slow screenshots and produced a legitimate tie, defeating its intended forced-loser assertion. Only that test scene now holds generated rows farther away until its real injected contact; the normal spawn position is restored and course comparisons assert more than 20 rows. A later resource-heavy navigation timed out waiting for every subresource; DOM/engine readiness plus releasing the unused software-renderer scene resolved it. The movement harness now renders only its evidence frames while keeping the same real-engine assertions. These test-only changes do not alter production levels or rules.

## Browser and device tests

- Personally automated/inspected: Windows, headless Chrome 156.0.8078.80 with SwiftShader; independent browser contexts, real socket relay, desktop/portrait/landscape images, simulated pose loss and original engine behavior.
- Owner-reported prior evidence: local two-phone T042 worked. Phone models/browsers were not supplied, and that report does not establish T043 ghost acceptance or performance.
- Not personally tested: physical Android/iPhone, Safari, Firefox, real touch on a phone, internet latency/loss, thermal behavior, weak-device frame pacing or VPS scale.
- In-app Browser bootstrap failed with the environment's missing `sandboxPolicy` field; repository Playwright/Chrome tools were used as fallback.

## Evidence

- `evidence/T043/ghost-verification.json`, `ghost-tests.txt`: all visual/transport checks and measured packet/batch data.
- `mobile-live-rival.png`, `desktop-live-rival.png`, `mobile-rival-jump.png`, `mobile-rival-slide.png`, `mobile-rival-overlap.png`: actual live-peer poses in the existing renderer.
- `stale-pose-fades.png`, `rival-behind-camera.png`, `missing-model-fallback.png`, `landscape-live-rival.png`: loss/direction/fallback/compact behavior.
- `finished-rival-marker.png`: actual caught peer remains marked as finished after its pose stream ends.
- `server-tests.txt`, `hosting-tests.txt`, `hosting-verification.json`, `build-output.txt`: command evidence and matching build data.
- `ui/`, `race/`, `movement/`: existing-suite captures and structured results; `attempts/` preserves an earlier off-screen harness failure.

## Assumptions, defects and blockers

- This remains a casual private friend race. Visual transforms are validated but browser collisions are not server-authoritative anti-cheat. No ranked/prize/money-linked guarantee.
- Pose interpolation is 100 ms; prediction is capped at 120 ms and 21 m/s. The ghost may visibly lag or interpolate fast flips/slide transitions. These visuals never feed into scoring or collision queries. There is no forced constant lead or fake opponent lane placement.
- An unfinished peer's pose data older than 600 ms fades; by one second the body is invisible and a syncing cue remains. A finished peer legitimately stops sending and keeps a faint caught marker instead. Existing connection/progress deadlines can cancel prolonged stalls. Results, leave, disconnect and rematch remove/reset the ghost rather than retaining stale rivals.
- The ghost draws translucently through local geometry to remain identifiable when overlapping/behind the guardian, and slightly enlarges the model shell. It is a visual opponent, not a new physical character. The floor ring is an ordinary original game marker, with no cultural claim.
- Local missing assets use simple original shapes. If the remote rig is missing, its root motion is shown with the receiver's prepared pose rather than inventing limb motion. Recovery/presentation still needs real-phone review.
- Wider framing makes the local runner smaller and may expose more scenery. The tradeoff was needed to show adjacent live runners in narrow captures; it remains a director choice, not an approved universal camera specification.
- No new dependencies, external art/audio or cultural authenticity assertions. Existing cultural/rights and release gates remain pending. No deployment or firewall changes.

## Director approvals requested

Review the live ghost, tint/opacity, labels, same-lane overlap and wider race camera on the two phones. Confirm whether these improve the multiplayer feeling and whether frame pacing remains comfortable. No further clarification was needed to implement this authorized increment; technical passes do not record owner acceptance.

## Suggested next ticket

One focused two-phone ghost visibility/performance tuning ticket after this review, if needed. Do not begin another ticket automatically.
