# Idea check: two-lane rath is confusing (owner playtest, 2026-12-07)

**Owner report:** at the big rath that covers two lanes, the owner knew "left is the way" but kept needing to jump the rope. It took about 5 runs in a row to understand.

## What the code does now (CONFIRMED FROM SOURCE)

- The open lane is picked **at random each time: left or right**. See `src/world/ObstacleManager.ts:1665` (`openLaneChoice = random < 0.5 ? -1 : 1`) and `src/world/RunwayRathManager.ts:460`.
- In the open lane there are no ropes and no collision, so switching to it early needs no jump.
- The rath lanes have haul ropes 14.5 m in front of the chariot (`TWO_LANE_ROPE_Z`). Above them is the sign **"VAULT -> DODGE"** (`RunwayRathManager.ts:227`).
- Warning text (`src/game/GameManager.ts:263-264`): "RATH PROCESSION AHEAD / Take the coin Escape Lane — or vault ropes, then dodge!". It does **not say which side** is open.
- The single-lane bridge warning does name the side: `🌉 SINGLE-LANE BRIDGE · GO ${laneName}!` (`GameManager.ts:292`).
- Coins in the open lane are the only direction hint (6 coins starting 13 m ahead).
- The gold lantern posts stand at the road edge, outside the lane, so they are not the problem. This corrects my first guess.

## Likely cause (INFERRED, not tested)

When the open side was on the right, going left put Tuku in the rath lanes. There the only way through is to jump the rope and then dodge.

Several things point the player toward the harder vault instead of the easy lane switch:
- the warning never says left or right;
- the only big sign stands over the rath lanes and says "VAULT";
- the first two-lane rath comes only one cycle after the easier one-lane rath.

## Verdict

- **Verdict:** DO THIS INSTEAD. Make a small clarity change; don't remove or redesign the rath.
- **Why:** learning a new obstacle in 1–2 tries is normal for runners. Needing 5 runs means the warning is not telling the player what to do. Fair runner design shows the answer before the player must commit.
- **Best path:**
  1. The warning names the open side, the same way the bridge warning does: "RATH AHEAD · GO LEFT ⬅" (or RIGHT). The second line becomes "or jump the ropes, then dodge".
  2. Add an arrow sign over the open lane, e.g. "⬅ OPEN" (or "OPEN ➡").
  3. Keep the "VAULT -> DODGE" sign smaller, or keep it as it is. The vault stays an optional skill path.
  4. Add a test check that the warning names the correct side for both left and right.
- **Cost:** small. Two files (`GameManager.ts`, `RunwayRathManager.ts`) plus one test check. About 30–60 min with Codex at medium, plus the full 25-suite run. No new assets and no download size change (the sign is a canvas texture).
- **Sources:**
  - https://gamedeveloper.com/design/studying-gameplay-progression-on-runners (the first encounter must make clear what is an obstacle)
  - https://www.seeles.ai/resources/blogs/how-roblox-games-create-fair-difficulty (show the information before the player commits)
  - https://gamedevacademy.org/game-tutorials-guide/ (introduce a new mechanic where failing is cheap)
  - Anecdotal: https://itch.io/post/9873057 (a player couldn't tell what was jumpable)

## Where it fits

This is on path: it answers the T073 playtest question "do the rope vault and VAULT -> DODGE feel fair?". Recommendation: make it **item 1 of T075**, next to T075's existing item 5 "rope visual height", which is the same rath rig. It needs owner authorization before building.
