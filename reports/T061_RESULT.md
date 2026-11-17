# T061 — Pulu Kisi boss charge and fly-away (character phase 4a)

**Implementation state:** COMPLETE  
**Director review state:** PENDING (phone feel check)  
**Date:** 2026-11-12  
**Ticket:** `tasks/T061_PULU_KISI_CHARGE.md` · **Branch:** `staging` (uncommitted)

## Summary (owner decisions D-019)

**Rarer crossing:** the sideways crossing is now 7% of street rows (was 18% → 15%).

**Rare charge:**
- Street sections only, after 250 m, at most one per 420 m cycle.
- Measured over 8 seeds × 4.2 km: 45 charges in 1,672 rows, about one per 750 m.

**Charge sequence:**
1. Pulu Kisi waits in a lane facing Tuku, searching frantically: restless sway, head and trunk swinging, bell ringing (research: it charges through the streets searching for its master; onlookers are warned to make room).
2. 1.3 s before it would reach Tuku, it locks onto Tuku's lane. A warning callout appears ("🐘 Pulu Kisi charges! Change lanes!"), with the bell and a small camera shake. In tests the lock happened more than 18 m away.
3. It rears up with its trunk raised for 0.35 s, then charges at 7 m/s. It is too tall to jump.
4. A lane change dodges it and earns the existing "Pulu Kisi evaded" bonus (wider window for the 2 m lane gap) and Tuku's fist pump. After passing, it veers off the road.

**Any Pulu Kisi hit (crossing or charge):**
- Tuku is flung clear in a cartoon tumble (about 3 m high, 4.6 m sideways) while the camera pans after him.
- He lands sitting beside the road, dazed but fine.
- Lakhey stops and watches; there is no scoop.
- Game over shows "PULU KISI BUMPED YOU" with a matching line.
- The Sel Roti shield still blocks the hit.

## Changed files
- `src/world/ObstacleManager.ts`: charge mode, spawn rule, `onPuluKisiCharge`, wider dodge window.
- `src/game/Difficulty.ts`: crossing weight.
- `src/runner/PlayerController.ts`: `triggerFlyAway()` / `updateFlyAway()`.
- `src/game/GameManager.ts`: fly-away sequence (Pulu Kisi keeps moving, Lakhey watches), warning callout.
- `src/types.ts`, `src/ui/RunFeedback.ts`: `PULU_KISI_CHARGE` warning.
- `src/main.ts`: game-over title and text.
- `scripts/test-characters.mjs` (new).

## Verification
`node scripts/test-characters.mjs` checks 3–5, all PASS:
- the charge locks onto Tuku's lane, warns, and can be dodged for the bonus, then veers off
- staying in the lane: CAUGHT with fly-away, max height above 2.5 m, Lakhey still tracking, then GAME_OVER with the Pulu Kisi cause, landing off to the side
- spawn rules (street only, after 250 m, rare); crossings 6.5% of street rows

`test:obstacles` (24 crossing cases) and the race/escape/ghost suites still pass (see the T062 report).

## Evidence
`reports/evidence/T061/`: `01-charge-windup.png`, `02-flung-midair.png`, `03-landed-dazed.png`, `04-game-over.png`.

## Known limitations
- Race courses differ from older builds, because the spawn rule uses extra random numbers. The build-ID check already keeps old and new clients apart.
- During its exit Pulu Kisi can pass through Lakhey for a moment if Lakhey is still in the charge lane.
- The game-over text keeps the existing "in CENTER (0)" lane wording.

## Director approvals requested
1. Is about one charge per 750 m (roughly every 45 s) the right rarity?
2. Is 1.3 s of warning fair on your phone?

## Suggested next ticket
Phone check; then tune rarity and timing from play.
