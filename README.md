# Lakhey Run — production planning repository

**Updated:** 2026-11-17  
**State:** Playable game built. Work branch `claude/staging-work` incorporates local `staging` (T041–T047) and overnight polish (T048–T055); all automated test suites pass locally. Live Vercel build (<https://thelakherun.vercel.app/>) hosts earlier build. T035–T055 are pending formal Game Director acceptance, physical device checks, and cultural/rights sign-off.  
**Owner:** Game Director / Product Owner  
**Planning:** ChatGPT management conversation  
**Implementation:** Codex in VS Code, ticket by ticket

**Antigravity continuation:** Read [ANTIGRAVITY_HANDOFF.md](ANTIGRAVITY_HANDOFF.md) for the owner-authorized autonomous multiplayer, full-game audit and polish task T044. Its separate working branch is `feat/t044-escape-race-polish`; the combined T042/T043 baseline is preserved. Handoff prepared; new T044 gameplay is not yet implemented.

## What this project is

A small, replayable, **stylized 3D browser game** for desktop and mobile inspired by the festival atmosphere of Kathmandu's Indra Jatra / Yenya. A fictional young trickster takes part in a playful, nonviolent guardian challenge with Lakhey. Future cultural stories are optional additions, not the first game's workload.

**North star:** finish one fun, respectful, fast-to-retry runner; resist scope creep.

## Start here

1. **Everyone:** read [`docs/00_PROJECT_STATUS.md`](docs/00_PROJECT_STATUS.md) for what's accepted, proposed and blocked.
2. **Game Director:** use [`docs/11_ROADMAP.md`](docs/11_ROADMAP.md), [`docs/10_DECISIONS.md`](docs/10_DECISIONS.md) and [`docs/13_OPEN_QUESTIONS.md`](docs/13_OPEN_QUESTIONS.md).
3. **Codex:** read [`AGENTS.md`](AGENTS.md), then the **one authorized ticket** in [`tasks/00_TASK_INDEX.md`](tasks/00_TASK_INDEX.md) and only the related docs.
4. **Current ticket states:** [`tasks/00_TASK_INDEX.md`](tasks/00_TASK_INDEX.md).
5. **After each build:** owner reviews on real devices, then updates decisions and authorizes a follow-up ticket.

## Where information belongs

| Location | Single purpose |
|---|---|
| `AGENTS.md` | Persistent rules for Codex in the repository |
| `docs/00_PROJECT_STATUS.md` | Current status and most important constraints |
| `docs/01_GAME_VISION.md` | Intended player emotion, experience and design principles |
| `docs/02_GAMEPLAY.md` | Proposed and approved gameplay rules |
| `docs/03_STORY_AND_CULTURE.md` | Fiction, folklore references and cultural review |
| `docs/04_CHARACTER_TUKU.md` | Tuku's proposed character/art specifications |
| `docs/05_CHARACTER_LAKHEY.md` | Guardian role and unapproved hero-character details |
| `docs/06_WORLD_AND_ASSET_PIPELINE.md` | Art kit, Blender pipeline, 3D deliverables |
| `docs/07_AUDIO_UI_AND_ACCESSIBILITY.md` | Sound, controls UX, HUD, accessibility |
| `docs/08_TECHNICAL_ARCHITECTURE.md` | Engine candidate, project structure and hosting |
| `docs/09_QA_AND_RELEASE.md` | Test matrix, quality gates and publication requirements |
| `docs/10_DECISIONS.md` | Decision log: accepted, proposed, deferred, superseded |
| `docs/11_ROADMAP.md` | Ordered milestones and review gates |
| `docs/12_RESEARCH_SOURCES.md` | Source links and licensing cautions |
| `docs/13_OPEN_QUESTIONS.md` | Questions requiring owner or stakeholder approval |
| `tasks/` | One bounded Codex assignment per file |
| `reports/` | Per-ticket Codex evidence and director review notes |
| `archive/` | Prior long-form sources; historical, not active instructions |

## Authority / conflict resolution

1. Direct new instruction from the Game Director, **recorded as an approved decision**.
2. `docs/10_DECISIONS.md` and `docs/00_PROJECT_STATUS.md`.
3. Domain-specific `docs/*.md` in their respective areas.
4. The currently approved `tasks/Txxx_*.md` for implementation scope.
5. Archived source documents for background only.

If something conflicts, **stop and report the conflict** rather than quietly guessing. Do not interpret a draft as approved merely because it appears in an assignment's references.

## Task lifecycle

`PLANNED → READY FOR APPROVAL → AUTHORIZED → IN PROGRESS → REVIEW → ACCEPTED` (or `BLOCKED / CHANGES REQUESTED`).

Codex may work on a ticket **only after the Game Director authorizes it**. Technical tests do not automatically approve gameplay feel, character art or culturally sensitive representations.

## Running locally

```bash
npm install        # Install PlayCanvas, Vite, TypeScript
npm run dev        # Launch Vite development server
npm run build      # Compile TypeScript and bundle production assets
npm run preview    # Preview production bundle with network access
```

### Automated test suites

Run automated verification against a running preview instance (`UI_TEST_URL` defaults to `http://127.0.0.1:4190` or can be specified via environment variable):

```bash
npm run test:ui             # UI layout, touch emulation, offline service worker, responsive viewports
npm run test:hud            # HUD nonshrinking distance, shield row, latched catch telemetry, sticky dialog exits
npm run test:first-minute   # Single home Play button, default-hidden touch buttons, hint queues, retry camera
npm run test:movement       # Gesture A–G cases, swipe chaining, single bounce/bob per footstep
npm run test:obstacles      # Obstacle collision boxes, clearance rules, 24 crossing scenarios
npm run test:hazard-clarity # Action cues on all 9 hazards, flag hint once per session, Lakhey occlusion/closing checks
npm run test:settings       # Settings panel, volume sliders, screen shake, vibration, local storage fallback
npm run test:street         # Durbar street kit, asset loading, building textures
npm run test:race:server    # Node test runner suite for local race WebSocket server
npm run test:race:hosting   # Race server hosting integration checks
npm run test:race           # Two-client race lifecycle, room codes, finish/tie handling
npm run test:escape         # 1,120m escape race (requires preview started with RACE_TEST_HOOKS=1)
npm run test:sensory        # Ghungroo audio, haptics, landing tap, razor vault
npm run test:blessings      # Sel Roti Prasad Shield, Samay Baji offering, lead boost
npm run test:ghost          # Translucent rival ghost, pose relay, race-only camera
npm run test:audio          # Audio headroom, master limiter (< 0.95 peak, 0 samples > 1.0, RMS >= 0.12), mute settling
npm run test:delivery       # First-visit transfer (< 7 MB, 0 duplicate URLs), deferred raths, subpath and root serving
node scripts/test-polish.mjs # Multi-viewport polish audit assertions and storage-denial robustness
```

> **Note:** `npm run test:escape` tests the finish-line escape race and requires the preview server to be started with `RACE_TEST_HOOKS=1`.

Before deploying or releasing, complete all verification steps in [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md).

## Existing-game audit and polish (T034, accepted, D-016)

The [current audit](audit.md) records confirmed defects, corrections and remaining review items. During a run, location/skill/record feedback shares one short line beside the score. Compact screens omit decorative screen-wide confetti/flashes/flying digits; short landscape uses one row of existing controls. Gameplay, models and scoring rules are preserved. Pause freezes the simulation, background/context loss pauses the run, and unmuting while paused keeps music stopped.

After a production build, check this ticket against a local preview in another terminal:

```powershell
$env:UI_TEST_URL = 'http://127.0.0.1:4190'
$env:UI_TEST_EVIDENCE_DIR = 'reports/evidence/T034/after'
npm run test:ui
node scripts/test-polish.mjs
```

Use `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` for that preview. The [T034 report](reports/T034_RESULT.md) contains fresh evidence and real-device limitations.

## Income research handoff (T031, pending review)

The [income and growth proposal](reports/evidence/T028/INCOME_AND_GROWTH_PROPOSAL.md), [source register](reports/evidence/T028/source_register.json) and [reproducible revenue scenarios](reports/evidence/T028/revenue_scenarios.json) were transferred from the sibling workspace on 2026-10-13. Research is dated 2026-10-12; hypothetical revenue inputs are not earnings forecasts. No monetization approach has been approved or implemented.

See the [original research result](reports/T028_RESULT.md) and [migration verification](reports/T031_RESULT.md). Earlier sibling UI/PWA evidence is preserved in [the archived T016 report](docs/bob_branch_archive/reports/T016_RESULT.md); fresh original-project integration evidence belongs to T032.

## Active workspace and Option C (T032, accepted, D-016)

Use `lakhey-run-planning_antigravity_original` for subsequent authorized work; preserve the sibling workspace as reference. See [migration/coordination notes and physical-device checklist](docs/MIGRATION_WORKSPACE.md).

The normal HUD hides diagnostics; open `/?debug=1` for FPS, Reset and seed controls. First Play opens a skippable four-step swipe/keyboard rehearsal; How to play reopens it outside a run. Pause/Resume and mute remain available. Existing movement styles, the Tease button/T/E shortcut and festival behavior are preserved.

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4184 --strictPort
```

In another PowerShell terminal, run the combined UI/mobile/PWA checks against that preview:

```powershell
$env:UI_TEST_URL = 'http://127.0.0.1:4184'
npm run test:ui
```

The Home screen menu explains installation and offline-saving status. The production snapshot includes current Tuku/Lakhey, Pulu Kisi and rath models. Wait for Game saved, reload to get worker control, then test offline. A saved update waits until all game tabs close. Development mode does not register the worker. Phone installation/offline behavior needs HTTPS and a supporting browser; localhost supports desktop checks. Absolute model URLs and worker/manifest scope currently require origin-root hosting. No deployment was performed.

Results are in [T032](reports/T032_RESULT.md). `npm run icons` regenerates the existing original placeholder icons; it does not create final character branding.

## What is explicitly NOT in V1

Open world, multiplayer, user accounts, online leaderboards, Rath Pull mode, heavy story missions, complex combat, cosmetic marketplace, pay-to-win systems, and large crowds. They require separate future approvals.

## Local friend-race experiment (T042, pending acceptance)

The owner authorized a private two-player multiplayer experiment on `feat/t042-local-friend-race`. Build with `npm run build`, then run `npm run serve:race` and open <http://127.0.0.1:4280> in two visible browser windows. Choose **Race a friend**, create/join a room, then both choose Ready. For PC + phone testing, run `npm run serve:race -- --host 0.0.0.0` and open the PC's LAN address on both devices.

See [local/LAN instructions and limitations](docs/MULTIPLAYER_LOCAL.md). This is a separately authorized experiment alongside solo; no live-site/VPS deployment or multiplayer acceptance is implied.

T043 adds a visible live rival ghost after the owner's two-phone feedback: translucent existing-runner geometry, live movement/jump/slide poses, relative-position labels and a wider race-only camera. See [T043 result](reports/T043_RESULT.md). Restart the local server after rebuilding and reopen both phone tabs to load the matching game version. Acceptance of the new presentation remains pending.
