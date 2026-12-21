# Idea check: more obstacles after 2,000 m (owner request 2026-12-21)

**Verdict: BUILD LATER, SMALL FIRST (after T088 is played).** Same path as D-042 / D-047 (harder + new look after 2,000 m). Prior research already covers it: `inbox/2026-12-20_claude_idea-step-ripple-and-post-2000m.md` ("change the feel, not the lethality; hazard remixing is the riskiest option"), so no new web search was done.

## What Codex found in the code (read-only map, gpt-6.2-sol, 2026-12-21)
- Plateau row mix today: 18% single, 35% double, 22% squeeze, 18% sliding gate, 7% Pulu Kisi crossing (`src/game/Difficulty.ts:58`). Rows: `ROW_TIME_FULL = 1.0 s`, min spacing 17.5 m.
- Fairness today = local clearance per row only. There is no solver for a sequence of rows. Lateral motion is a spring, not the 18 u/s constant. A 21-24 m row gap takes only 0.76-0.87 s at 27.5 m/s (tease-boosted), already tighter than 1.0 s. (`PlayerController.ts:37,790`, `GameManager.ts:685`, `ObstacleManager.ts:1606`)
- The existing checks (`test-obstacles`, `test-hazard-clarity`, `test-movement`) test clearance and rath/bridge rules up to about 21 m/s and 2,000 m; a late-weight change can slip past all three.
- Safest lever: move single rows to double rows (`rowPatternWeightsAt.double`). Higher risk: single to squeeze (jump/slide chains). Unsafe: denser rows or extra hazards inside a row (they eat the recovery time or the only escape lane).
- Bridge hazards are 8 m apart (about 0.29 s boosted) and river/bridge warnings are a fixed 22 m: unverified at 24-27.5 m/s.
- `ObstacleManager.ts:2088` (`MAX_RUN_SPEED + 3.5`) is race-only.

## Recommendation
Weight shift only, no new art, no change to row time: after 2,100 m move 2 percentage points per 420 m from single rows to double rows, smoothly, capped at +6 points (single 18% to 12%, double 35% to 41% from Lap 4). Add a headless simulation first that generates thousands of seeded rows and sequences around 3,400 m, including tease-boost transitions, and asserts a legal path exists. Stronger options (squeeze, more Pulu Kisi crossings/charges) only after the owner plays the mild one.
