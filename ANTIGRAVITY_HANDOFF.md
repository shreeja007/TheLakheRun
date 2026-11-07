# Antigravity — autonomous multiplayer development and full-game polish

**Date:** 2026-11-07
**Authorized task:** [T044](tasks/T044_AUTONOMOUS_MULTIPLAYER_AND_POLISH.md)
**Work only on:** `feat/t044-escape-race-polish`
**Combined baseline:** `f15cbba` (includes T042 private friend races and T043 live rival ghosts)

## Start here: the user is asleep

The user has said they are going to sleep and you are on your own. They explicitly authorize you to make the design, implementation, balance, interface and technical decisions needed to finish this work, iterate, audit the full existing game and polish it as far as practical. You may improve or change any local game code or presentation where your judgment and testing support it.

The user's instruction was:

> "the user is asleep so antigravity is on its own and needs to do all the descision and all on its own, it can make any improvements or any changes it wants"
>
> "the branch where the work is hapening needs to complete all the work reitirate and audit the full game( make improvements if you can) and polish the game to the max as it can."

Do the work, rather than returning only a proposal or waiting for answers. For this task, this direct owner instruction supersedes older repository instructions that require clarification for ordinary product choices or restrict you to the ghost-only T043 scope. Split the work into verifiable increments on this branch; you do not need another approval between them. Keep a concise record of your decisions and their evidence. Your choices are autonomous implementation choices, not claims of director acceptance.

This authorizes local development and testing. Deployment, remote pushes, production merges, DNS/firewall/VPS changes, purchases, paid services and messages to other people are not included. If an external action or unavailable credential is genuinely necessary, record the boundary and continue all independent local work. Preserve the friendly, nonviolent guardian framing, existing asset provenance and cultural-review boundaries. Do not invent cultural approval or acquire unlicensed assets.

## Read and inspect before editing

1. `AGENTS.md`, `README.md`, `docs/00_PROJECT_STATUS.md`, `docs/10_DECISIONS.md`.
2. `tasks/T044_AUTONOMOUS_MULTIPLAYER_AND_POLISH.md`, this handoff, `reports/T042_RESULT.md`, `reports/T043_RESULT.md`.
3. `docs/02_GAMEPLAY.md`, `docs/07_AUDIO_UI_AND_ACCESSIBILITY.md`, `docs/08_TECHNICAL_ARCHITECTURE.md`, `docs/09_QA_AND_RELEASE.md`, `docs/MULTIPLAYER_LOCAL.md`.
4. `audit.md`, existing test scripts and the actual game/server code. Consult `docs/03_STORY_AND_CULTURE.md` and `docs/06_WORLD_AND_ASSET_PIPELINE.md` if changing cultural presentation/assets.

Verify branch and working-tree state. Both `feat/t042-local-friend-race` and `feat/t043-live-rival-ghost` were consolidated at `f15cbba` using a fast-forward; no master merge, history rewrite or remote push occurred. This working branch was created from that combined baseline. Preserve unrelated edits, old branch names and previous tickets' evidence.

## What the user wants to feel

The owner successfully played T042 on two phones but said it did not feel like multiplayer or have enough intensity. T043 adds a visible rival; its physical-phone acceptance is still pending. The next version should produce observable overtakes, readable risk, recoverable mistakes, a tense finish and an immediate reason to rematch.

The desired story is: "I was winning, teased Lakhey, almost got caught, and lost at the finish." A visible friend alone is insufficient if both runners always progress at the same speed and choices cannot change their positions.

The owner discussed four directions: Escape Race, Lakhey Mayhem (their favourite), Survive Together and Become Lakhey. Use a strong competitive race with strategic Tease as the starting direction. Those other modes are possibilities, not a requirement to ship four different games tonight. You have discretion to refine this direction and add worthwhile related improvements once the central loop is reliable.

## Build the complete race loop

Start with the existing two-player private rooms and live ghost. Make a fixed-distance finish-line race targeting approximately 75–90 seconds under normal play. Treat that duration as a tuning target, not a hardcoded result or a promise every player finishes in exactly 90 seconds.

- Make first-to-finish the primary result, with a visible finish, progress and final stretch. Coins/bonus points must not silently become the winner criterion.
- Specify and implement ties, both-caught/no-finish outcomes, one-caught cases, a bounded time limit, disconnect/interruption and rematch. Never leave an eliminated player waiting for an unbounded race. Explain the actual rules in player-facing language.
- Create fair ways to gain/lose ground through skill and recoverable mistakes. Tune penalties and guardian pressure so a first minor error does not automatically remove all comeback potential, and repeated errors still matter.
- Keep real opponent position honest. Do not fake overtakes, move the ghost ahead arbitrarily, or add invisible leader penalties to manufacture excitement.
- Keep solo available and usable. Audit solo too; justified improvements are authorized, but distinguish deliberate rule changes from accidental regressions and record before/after behavior.

Do not award first place merely to the first finish packet arriving at the server. Define an explicit, bounded method for comparing finish crossing times/progress against the synchronized race start; handle delayed, duplicate and reordered reports and define tie tolerance honestly. Browser physics remains untrusted unless you actually implement and test stronger authority. Do not claim ranked/prize-grade anti-cheat.

## Make Tease a strategic choice

Current implementation: `GameManager.ts` awards Tease bonus points and calls `guardian.surgeCloser(2.6)`. Race wins are distance-based, so those points do not provide a racing advantage. Both runners currently follow the same distance-based speed curve.

Recommended first design to implement and tune:

**Tease -> Lakhey presses closer -> clear the next eligible obstacle cleanly -> short speed burst.**

Choose the exact challenge, durations, speeds, cooldown/charges, failure cost and audiovisual cues yourself. Adjust or replace this design if playtesting demonstrates a clearer, fairer alternative. The essential requirement is an understandable risk/reward decision that affects race position.

- Define eligible obstacles and challenge expiry. Specify cancellation, a second Tease, missing obstacles, a catch, finish, results, rematch and disconnect.
- Award a success once; never let repeated input, buffered events, stale packets or reloads stack unbounded boosts.
- Avoid an always-optimal spam button and permanent snowballing. A trailing player should have a skill-based opportunity, not a guaranteed comeback.
- Make ready/challenge/success/failure/cooldown readable without flooding the screen or covering hazards. Support phone controls and keyboard, muted audio and existing reduced-shake settings.
- Update speed validation, ghost prediction limits and course/obstacle generation assumptions for any legitimate boosts or penalties. A boost must not trigger an implausible-speed cancellation or create unavoidable rows.
- Keep each player's existing guardian initially. Shared guardian attention, teammate rescue and player-controlled Lakhey require different rules; choose them only if they serve the finished experience and you can verify them fully.

## Audit and polish the entire existing game

Do an actual inspect -> reproduce -> prioritize -> fix -> verify loop. Do not stop after the first working race or after writing an audit. You may improve any part of the existing game when there is a concrete benefit. Prioritize crashes/data loss, broken rules/fairness, input/readability, then performance and presentation.

Cover at least:

- Movement, collision/contact, jump/slide/dodge/Tease combinations, held/buffered inputs, edge bumps and guardian/catch transitions at different frame rates.
- Ghost interpolation, overlap, relative position, finished-player markers, absent/stale poses, missing assets, camera framing and cleanup through repeated rematches.
- Lobby/invites/readiness, seed/build compatibility, countdown/start, outcomes/ties/catches, malformed data, bounded room/message resources and interruption behavior.
- Desktop and small portrait/landscape layouts, touch targets, resize/orientation, safe areas, readable feedback, keyboard focus and accessibility settings.
- Solo start/retry, tutorial/settings, audio mute/volume, pause/background/context loss, local records, denied storage, offline fallback and service-worker updates.
- Frame independence, DPR/render cost, loading/shader work, draw calls, memory/entity/listener growth across rematches and avoidable allocations. Measure before/after for performance claims.
- End-to-end feel: clear stakes, visible lead changes, Tease consequences, final stretch, results and quick rematch. Use existing/original assets; effects must help readability and fit the game.

Four-player rooms, shortcuts or limited Mayhem abilities are optional extensions after the core experience is complete. You may make those decisions independently, but unfinished extras must not leave the main branch broken. If you expand player count, update room limits, readiness/results/rematches, ghost ownership/rendering and tests across every supported count; do not just change a two-player limit constant.

## Verification and local testing

Use `package.json` as the source of available commands. Establish a baseline before changing rules; adapt obsolete tests to explicitly intended rules without deleting unrelated regression coverage or weakening checks to conceal a failure.

```powershell
npm run build
npm run serve:race -- --host 127.0.0.1 --port 4288
```

Run tests in a separate terminal. Check the port first; if occupied, choose another and keep the origin consistent. Leave owners' existing processes alone. Do not rebuild/replace the served bundle midway through a verification run; restart your server after the final build and repeat affected checks against that matching version.

```powershell
$env:UI_TEST_URL = 'http://127.0.0.1:4288'
$env:UI_TEST_EVIDENCE_DIR = 'reports/evidence/T044/ui'
$env:RACE_EVIDENCE_DIR = 'reports/evidence/T044/race'
$env:GHOST_EVIDENCE_DIR = 'reports/evidence/T044/ghost'
$env:HOSTING_EVIDENCE_DIR = 'reports/evidence/T044/hosting'
$env:MOVEMENT_EVIDENCE_DIR = 'reports/evidence/T044/movement'
$env:OBSTACLE_EVIDENCE_DIR = 'reports/evidence/T044/obstacles'
$env:SETTINGS_EVIDENCE_DIR = 'reports/evidence/T044/settings'
$env:STREET_EVIDENCE_DIR = 'reports/evidence/T044/street'
npm run test:race:server
npm run test:race:hosting
npm run test:race
npm run test:ghost
npm run test:ui
npm run test:movement
npm run test:obstacles
npm run test:settings
npm run test:street
```

Inspect scripts before running: some older checks may hardcode prior evidence paths. Add/use a ticket-specific destination before running them; never overwrite T042/T043 or earlier evidence. Run browser suites sequentially where software-renderer load causes interference. Existing browser checks use installed Chrome/Playwright with SwiftShader; disclose missing dependencies/browser support rather than claiming a pass.

Add meaningful tests for finish timing/ties, late/duplicate packets, recoverable penalties, Tease transitions/anti-spam, speed envelopes, real overtakes, seeded fairness at different frame rates, post-result immutability and repeated rematches. Test outcomes using real contacts/actions as well as isolated deterministic fixtures. Endurance tests that disable collisions do not demonstrate playable difficulty. Separate test-harness failures from product failures and preserve their evidence.

Perform visual playtests in two real browser contexts with real sockets; capture portrait, landscape, overlap, Tease success/failure, overtaking, finish/results and rematch. Do not report device emulation as physical-phone testing or software-renderer timing as real GPU performance. No phone hardware or human approval is available while the user sleeps; finish everything testable locally and leave a precise two-phone acceptance checklist.

For the returning owner's two phones on the same Wi-Fi:

```powershell
npm run build
npm run serve:race -- --host 0.0.0.0 --port 4282
```

They must stop their old server, use `http://<PC-LAN-IPv4>:4282` on both phones and reopen both game tabs. Localhost on a phone refers to that phone. Do not change their firewall automatically. Normal LAN HTTP is sufficient for gameplay; PWA/offline installation and clipboard behavior have separate secure-context limits.

## Finish, iterate and hand back a reviewable result

1. Keep a short resumable checklist and autonomous decision log in `reports/evidence/T044/`; record the rationale, tuning values and evidence for significant changes. Do not edit `docs/10_DECISIONS.md` to claim director approval.
2. Complete the race/Tease loop, audit the full existing game, fix discovered priority issues, then playtest and polish again. Continue while concrete defects or justified improvements remain; avoid endless cosmetic churn or a speculative rewrite.
3. Finish with a clean build, matching server/client versions, meaningful automated coverage, inspected screenshots and no known unresolved critical defect. If something cannot be verified, label it clearly. Never hide limitations under a claim of "production ready".
4. Commit coherent increments on `feat/t044-escape-race-polish`. Do not merge into master, push, deploy, rewrite history or delete the combined baseline branches. Inspect the final diff and working tree; leave no accidental generated files or secret material.
5. Replace the preparation checkpoint in `reports/T044_RESULT.md` with the implementation result using `reports/REPORT_TEMPLATE.md`, preserving the handoff history in your summary. Include changed behavior, exact commands/results, audit fixes, evidence, performance measurements, missing devices, remaining issues and exact local/two-phone instructions. Update status/index/local instructions to match what actually shipped.
6. Mark technical work complete only when it really is; director/device acceptance remains pending until the owner returns. Leave a concise final message describing what to test. Do not wait for the sleeping owner merely to approve a tuning value you were authorized to choose.

**Completion means a locally playable, tested and polished multiplayer candidate plus an audited working solo game, not just this document or a new menu.** Eventual revenue is the owner's goal, but payments, ads, monetization services and commercial-readiness claims are outside this local gameplay pass.
