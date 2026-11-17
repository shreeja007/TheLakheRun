# T063 — Character and animation audit, then the highest-impact polish

**Status:** AUTHORIZED 2026-11-18 by the Game Director (chat request: study the game, do a full character and animation audit including how the characters sit in the environment, plan improvements by priority, then build and test the highest-impact ones; continue to T064 environment work afterwards).
**Branch:** `feat/character-environment-polish` (staging T048–T057 + the renumbered main-folder WIP T058–T062). No push, no `master`/`staging` merge, no deployment.
**Read:** `AGENTS.md`, `docs/00_PROJECT_STATUS.md`, `docs/10_DECISIONS.md` (incl. D-017, D-018, D-019), `docs/04_CHARACTER_TUKU.md`, `docs/05_CHARACTER_LAKHEY.md`, `docs/CHARACTER_RESEARCH.md`.

## Project context (filled from the repository)

| Item | Value |
|---|---|
| Engine | PlayCanvas Engine 2.x, TypeScript, Vite (code-first) |
| Type / genre | 3D, three-lane endless runner + local escape race |
| Art style | Stylized low-poly cartoon; Kathmandu / Indra Jatra-inspired street |
| Platforms | Web, mobile (portrait first) and desktop |
| Performance | 30 FPS on a midrange phone; small download (T038/T054 budgets) |
| Vibe | Festive, playful, nonviolent guardian chase |
| Characters | Tuku (player), Lakhey (guardian chaser), Pulu Kisi (elephant hazard), spectators, raths (background) |
| Animation tech | Rigid multi-part GLBs (no skins, no clips); all motion is procedural, in code |

## In scope

1. **Audit (no code):** `reports/T063_CHARACTER_AUDIT.md` — for each character: silhouette and readability at the real gameplay camera on phone sizes, proportions and materials against the game's style, part counts / triangles / materials / draw calls, every animation state and transition (idle, run, lane change, jump, land, slide, edge bump, near miss, tease, catch, Pulu Kisi fling, home standoff, race ghost), timing, foot sliding, ground contact, clipping, frame-rate independence. Each issue gets file:line or screenshot evidence and a P0/P1/P2 rank.
2. **Build the top-ranked fixes** the supervisor selects from the audit, in small steps, without changing gameplay rules, controls, scoring or hazard timing.
3. Tests for each change (dt independence where motion changed); all existing suites still pass.

## Out of scope

- New characters, new gameplay mechanics, coins/slides/mini-games beyond what exists, accounts, online services.
- Re-rigging into skinned meshes or new Blender models unless the audit proves it is needed and the supervisor approves it as a separate step.
- Claiming any design is culturally authentic or endorsed (D-017).

## Acceptance criteria

- [ ] Audit report with evidence for every finding.
- [ ] Each implemented fix is visible in before/after screenshots at 390×844 and 1280×800.
- [ ] `npm run build` and every `test:*` suite plus `scripts/test-polish.mjs` exit 0 on a race-enabled preview.
- [ ] No triangle/draw-call regression for characters without a written reason.

## Deliverables

`reports/T063_CHARACTER_AUDIT.md`, `reports/T063_RESULT.md`, `reports/evidence/T063/` (JPEG, under 5 MB total), code and test changes listed in the result.

## Stop / escalation

Changes to Tuku's locked outfit (D-018), Lakhey's mask/costume design, or anything that changes how the chase plays: propose, don't build.
