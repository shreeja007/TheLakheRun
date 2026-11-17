# T058 — Gentle vibration on big moments; shield blocks the edge bump

**Status:** REVIEW — implementation complete; phone feel check pending  
**Authorization:** Owner decisions on 2026-11-11, answering the T047 questions: vibration "big moments, small vibration so the user gets used to it, otherwise the user may think abnormal"; shield blocks the edge bump: "yes".  
**Branch:** `staging`. `master` is untouched.

## Scope

1. Vibrate only on big moments: first edge bump and flag brush (Lakhey closer), food power-up pickup, shield used up, catch.
2. Gentle patterns: no single pulse longer than 60 ms.
3. No vibration for landings, Lakhey's footsteps, close calls, razor vaults or the tease dare.
4. The Sel Roti shield also blocks the repeat edge bump that would end the run, with the same effects and 1.2 s grace window as an obstacle hit.

## Exclusions

- Character design changes (discussion only; see the T058 report).
- Online race hosting (owner: later).
- No push, `master` merge or deployment.
