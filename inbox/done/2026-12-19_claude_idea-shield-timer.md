# Idea check: Sel Roti shield timer + lower spawn rate (2026-12-19, claude + Codex)

**Source:** owner's fresh-player test: several players said "I get the shield so often."
**Owner idea:** give the shield a timer and lower its spawn rate.
**Path check:** ON PATH. LOG 2026-12-11/14 said: fresh-player test first, then any difficulty change. This is that change.

## How it works now (Codex read-only, gpt-6.2-sol high; Claude spot-checked the starred lines)
- * Blessings spawn from 55 m, then every 95 m (`src/world/BlessingManager.ts:55`, `reset()` ~:257).
- * 55% are Sel Roti shields, 45% Samay Baji (`BlessingManager.ts:370`). No change with speed, zone or Domain. No guaranteed shield.
- * Shield is an on/off flag with **no timer**: it lasts until one hit (`prasadShieldActive`, `src/game/GameManager.ts:78, 1156`).
- Pickup +75; second pickup while shielded = +100, 5 coins, 1.5 s grace. A hit spends it with 1.2 s grace.
  Pots, edge bumps and Domain bumps all spend it. Friend Race: shield is used before a heart.
- Bazaar charm (20 coins, up to 3 stocked) = start shield, one per solo run, also until hit.
- Numbers (INFERRED): a shield chance every ~173 m = ~16 s at start speed (10.5 m/s), ~8 s at top speed (21 m/s, from ~1,840 m).
  A careful player at top speed is shielded most of the time.

## Outside research (3 searches)
- Subway Surfers hoverboard: about 30 s of protection, ends on the first crash (it is bought/limited, not a frequent pickup).
- Indie runners: shields of 5-10 s with a spawn cooldown; "too many or too long shields make the player invulnerable".
- Sources: https://subwaysurf.fandom.com/wiki/Power-Ups · https://theriagames.com/subway-surfers/guides/power-ups ·
  https://medium.com/@joshuadaniels024/chapter-15-determining-how-long-powerup-effects-should-last-67b5a3a7e1fa

## Verdict: BUILD NOW (one small ticket, after owner approves the numbers)
Claude and Codex agree on the plan:
1. Shield lasts **8 s or one hit**, whichever comes first.
2. Blessing slots stay every 95 m, but roll **30% shield / 45% Samay Baji / 25% nothing** (was 55/45).
   Shield chance every ~317 m (~30 s at start speed, ~15 s at top speed): about half as often. Samay Baji stays as often as now.
3. Second pickup while shielded: timer back to 8 s, keeps its +5 coins, drops the extra 1.5 s grace.
4. HUD badge drains as time runs out and blinks in the last 2 s.
5. The timer runs inside Lakhey's Domain too (no special rule).
6. Bazaar start shield (charm): **15 s or one hit** (was until hit).
7. Friend Race: same rules for both racers.
Alternative not picked: lower the spawn rate only. A good runner would still keep one shield for the whole run.

## Risks / to check in the next playtest
- Fewer shields make Lakhey's Domain harder for new players (D-037 says the Domain stays as it is; the owner is a strong player).
- "Collect 2 blessings" mission takes a little longer (Samay Baji still counts).
- Tests to extend: test:blessings, test:hud, test:obstacles, test:race; update test:first-minute text. No test checks shield frequency today.

## Side finding (OFF PATH, not part of this change)
- `GameManager.ts:1067-1070`: in Friend Race, leaving Lakhey's Domain sets both race hearts to 0 (came in with T077, commit 4b585a4).
  Looks like a bug (next hit would end the race). Friend Race is hidden on the live site. Suggest: park it.
