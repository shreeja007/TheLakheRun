# T074 — cited research for Swayambhu and Sagarmatha

**Implementation state:** COMPLETE (research)  
**Director review state:** PENDING  
**Date:** 2026-12-07  
**Ticket:** `tasks/T074_PLACES_RESEARCH_SWAYAMBHU_SAGARMATHA.md`

## Summary

Recorded six public sources for Swayambhu and five for Sagarmatha and traced both landmarks to their scene builders, placement, and location text. Both are presented as scenery. Keep Swayambhu’s off-road stupa, painted eyes, and elevated flag detail, and Sagarmatha’s distant snowy skyline. Keep the existing biome labels. If the eyes asset is revised in a separately authorized ticket, correct the comment about the curl beneath the eyes using the Rubin Museum’s account. The ticket is complete at the research stage. Code, gameplay, assets and UI were outside the edit scope.

## Changed files / assets

| Path | Why changed |
|---|---|
| `docs/CHARACTER_RESEARCH.md` | Added place research, a source-linked keep/change table, out-of-scope observations, and eleven dated source URLs. |
| `reports/T074_RESULT.md` | Recorded the findings, verification and director review request. |

## Verification commands and results

- `Get-Content AGENTS.md, README.md, docs/00_PROJECT_STATUS.md, docs/10_DECISIONS.md, tasks/T074_PLACES_RESEARCH_SWAYAMBHU_SAGARMATHA.md, docs/CHARACTER_RESEARCH.md, reports/REPORT_TEMPLATE.md` reviewed the ticket, authority and existing document format. The project’s brain files were also read.
- `rg -n -i 'swaya[mn]|sagarmatha|everest|chomolungma' src public index.html` located landmark identifiers in `RoadView.ts`. The search omitted binary and image assets. A follow-up `rg -n 'biomeName|biomeTagline' src/main.ts src/ui src/game/GameManager.ts` traced the biome names into the location banner and diagnostics. No direct landmark name was found in player-facing text in the searched source.
- Numbered `Get-Content` reads of `RoadView.ts` confirmed Swayambhu is built off the road on tile 12 and Sagarmatha follows the horizon 115 world units ahead of the player. Both builders create render scenery. Landmark-name searches and the collision entry point in `src/world/ObstacleManager.ts:2181` were checked for the scenery/obstacle distinction.
- Web search and source reads verified the cited heritage status, visible forms, site customs, names and cultural context. The research section distinguishes documented practices from design recommendations.

## Browser and device tests

- Desktop and mobile gameplay were untested. This was a source and document review. No builds or test suites were run.

## Evidence

- Stupa placement and mesh: `src/world/RoadView.ts:1512`, `:1671`, `:1708`, `:1734`. Eyes texture: `:2735`.
- Sagarmatha construction and visibility: `src/world/RoadView.ts:184`, `:2083`, `:2867`.
- Player-facing location copy: `src/world/RoadView.ts:1999` and `src/ui/RunFeedback.ts:56`.
- The research section contains dated references. Visual evidence for this review comes from the scene code and public source descriptions. No images are included.

## Assumptions, defects and blockers

- Static inspection establishes intended placement and the text path. The shipped frame, mobile legibility, and the eye texture’s rendered orientation on each face were unverified.
- The sources describe religious practice and cultural meaning. The recommendations apply that context to the game’s stylized, playful interpretation. The report makes no claim of authenticity or community endorsement.

## Director approvals requested

- Review the keep/change recommendations. The comment correction can wait for separately authorized work on the asset. No player-facing copy, art or gameplay change is requested.

## Suggested next ticket

- T075 edge cases, after the owner’s T073 phone playtest and T074 review, with separate authorization.

## Supervisor check (Claude, 2026-12-07)

- Worker: Codex gpt-6.2-sol, medium reasoning, `codex --search exec -s workspace-write`. Antigravity was out of quota. Only `docs/CHARACTER_RESEARCH.md` and this report were written.
- Rubin Museum essay (S2), read directly: CONFIRMED the eyes on each side of the harmika, the curl tied to the *urna* and its light (added in the early twentieth century), and the eyes equated with the sun and moon in ritual. It does not mention the popular "Nepali numeral 1" reading. Prayer flags appear on that page only in a photo caption; S5/S6 carry that claim.
- UNESCO page E1 blocks automated fetching (HTTP 403). Its facts (park established 1976, inscribed 1979, list id 120) match well-known records; not re-read directly.
