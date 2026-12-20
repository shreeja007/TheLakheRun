# Idea check: Tuku step ripple + content after 2,000 m (2026-12-20, claude)

Owner ideas: (1) Tuku's running steps leave a ripple-like effect that makes the environment feel alive. (2) Players reach 2,000 m easily; do something after it.
Consulted: Codex gpt-6.2-sol high (read-only, code map) and a Sonnet subagent standing in for the Claude worker (the `~/.claude-worker` account is not signed in; needs `/login`). Plus 3 web searches. Nothing built.

## Verdict
| Idea | Verdict | Why | Best path | Cost |
|------|---------|-----|-----------|------|
| Step ripple | BUILD NOW (small, own ticket) | Cosmetic polish, low risk; the hook and ring look already exist. Only open risk = phone draw calls/readability | One pooled amber ring per stride, own small pool for Tuku, biome-tinted, speed-scaled, off on low FPS | S |
| After 2,000 m | BUILD NOW (small first step) | Real signal: strong players hit a flat late game (speed capped at 21 m/s at 1,842 m, last rank at 2,000 m) | "Torana Laps": a new lap every 420 m from 2,100 m with a banner, new lantern palette, small score bonus. No new lethality | S-M |

## What the source says (verified by Claude unless marked)
- 2,000 m = "Guardian Legend", the last rank, +60 coins; solo run has no end (`GameManager.ts:1035-1057`).
- Speed cap 21 m/s at ~1,842 m; row spacing and hazard mix plateau there (`Difficulty.ts`).
- Biome 140 m each, loop 420 m (`RoadView.ts:83-84`); Torana every 140 m; Lakhey's Domain at loop offset 355-418 m (`GameManager.ts:1060`). So 2,000 m = loop offset 320; next Domain is 2,035-2,098 m; next Torana 2,100 m.
- Tuku's stride already fires a footstep callback twice per stride (`PlayerController.ts:918-921`); today it only plays sound (Codex: `GameManager.ts:574-586`, not re-checked).
- Ring FX = additive warm-amber ground ring (`ParticleFxManager.ts:98-106`). Codex says a shared pool of 120 slots incl. 16 rings, ring scales but does not fade opacity, mobile budget 170 draw calls (not re-checked by Claude).
- Step rate: ~3.5 steps/s at the start, ~7/s at 21 m/s (Codex INFERRED). A ring per step would need a short life and a cap.

## Workers agree
- Change the feel, not the lethality; hazard remixing is the riskiest option (breaks fairness and the 25 suites).
- Ripple = pooled flat ring quads, additive/one shared material, no per-step allocations, no real-time lights.

## Corrections made by Claude
- Sonnet worker proposed laps every 500 m without reading the code; the game's rhythm is 140 m / 420 m, so laps align to the loop (2,100 / 2,520 / 2,940 m ...).
- Sonnet worker proposed a new ring pool; Codex says reuse the ring mesh/texture. Claude's call: reuse the look, but give Tuku his OWN small pool so Lakhey's stomp rings are never starved (INFERRED, not tested).

## Post-2,000 m options, ranked (Claude merge)
1. Torana Laps (S-M): lap banner at 2,100 m and every 420 m, rotating lantern palette (dusk / lantern night / dawn), small score bonus, speed stays capped.
2. Clean-Domain bonus (S-M): pass the Domain at 2,035-2,098 m without a bump, reward lands at the 2,100 m Torana (Codex idea; reuses Domain events).
3. Lap boons (M): pick 1 of 3 friendly boons each lap. Balance + mobile UI risk. Later.
4. Hazard "spice" per lap (M, highest risk): only after phone data. Later.
5. Finale beat / Free Run mode / daily seed: park.
Money rule: coins are an owner decision (D-021). Laps would pay SCORE only, not coins, unless the owner says otherwise.

## Open questions for the owner
- Ripple look: amber ring (matches Lakhey's stomps), dust puff, or ring on river tiles + dust elsewhere?
- After 2,000 m do repeat players want variety/spectacle (laps) or a precision goal (e.g., clean Domain)?
- Open doubt (Codex): will two subtle rings stay readable on a real phone at night and on bridges?

## Sources
- https://gamedeveloper.com/design/studying-gameplay-progression-on-runners
- https://gameworldobserver.com/2016/06/24/subway-surfers-gameplay-analysis
- https://developer.playcanvas.com/user-manual/optimization/guidelines/
- https://sixcolors.com/post/2018/02/altos-odyssey-more-of-the-same-but-better/
- https://discourse.threejs.org/t/screen-space-water-ripples-with-world-space-player-movement-in-three-js/87814
