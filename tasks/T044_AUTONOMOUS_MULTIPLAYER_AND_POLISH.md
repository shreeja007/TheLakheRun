# T044 — Autonomous multiplayer development, full-game audit and polish

**Status:** AUTHORIZED — branch and Antigravity handoff prepared; gameplay implementation not started under T044
**Date:** 2026-11-07
**Branch:** `feat/t044-escape-race-polish`
**Base:** `f15cbba`, combined T042 friend race and T043 live ghost
**Implementer:** Antigravity

## Direct authorization

The owner requested a Markdown handoff for Antigravity, consolidation of the friend-race/ghost branches and a separate development branch. The owner says they will be asleep, delegates independent decisions and authorizes implementation, iteration, a full-game audit, improvements and thorough polish. This expands the previous ticket-by-ticket/ghost-only limits for this task's local game work; do not block on routine game-design or implementation choices. It does not grant deployment/remote-service access or imply acceptance of future results.

## Read and execute

The complete executable brief, reading list, design starting point, implementation requirements, regression commands, evidence instructions and completion criteria are in [ANTIGRAVITY_HANDOFF.md](../ANTIGRAVITY_HANDOFF.md). Read that file in full. Read `AGENTS.md`, `README.md`, project status and decisions first; the handoff identifies the domain docs needed for this broad task.

## Outcome

Implement and tune a short finish-line friend race with strategic Tease, genuine opportunities to overtake, readable consequences, robust outcomes/rematches and visible opponents. Audit and improve the entire existing game, including solo, with independent decisions justified by tests and playtesting. The recommended two-player race/Tease design is a starting point that the implementer may refine under the owner's delegated authority.

## Required deliverables

- Working local/LAN multiplayer candidate on this separate branch; existing solo game remains usable.
- Full-game audit with priority fixes, autonomous decision/tuning record and actual visual/network/gameplay verification under `reports/evidence/T044/`.
- Build and regression evidence, meaningful tests for changed race rules and truthful device/performance limitations.
- Updated local two-phone instructions and completed `reports/T044_RESULT.md` using the report template.
- Reviewable local commits; director/device acceptance remains pending. No remote push, master merge, deployment, VPS/DNS/firewall modification, purchases or unlicensed assets.

## Preparation checkpoint

The friend-race branch was fast-forwarded to the ghost commit, preserving both source branch names. The working branch and handoff are prepared. This is not evidence that the new race/Tease/polish implementation is complete; Antigravity must execute the brief.
