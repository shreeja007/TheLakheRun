# T082 — Sel Roti shield: 8 s timer and fewer shield spawns

**Authorized by:** owner, 2026-12-19 ("Yes, build T082"), after the fresh-player test ("I get the shield so often").
**Idea check:** `inbox/done/2026-12-19_claude_idea-shield-timer.md` (Claude + Codex agreed plan).
**Branch:** `staging`. No commit, push or release in this ticket.

## Objective
Make the Sel Roti shield rarer and short-lived, so players are no longer shielded most of the run.

## In scope (numbers are owner-approved; keep them in ONE tuning const block so they are easy to change later)
1. **Timer:** a picked-up shield lasts **8 s or one hit**, whichever comes first. Counts down on the gameplay clock only
   (stops while paused, in menus, on Game Over). When it runs out: shield off, aura off, badge off, **no grace time**.
2. **Spawn roll** (`src/world/BlessingManager.ts`, now `random() > 0.45` = shield): blessing slots stay every 95 m from 55 m,
   roll **45% Samay Baji / 30% Sel Roti shield / 25% nothing** (an empty slot still moves `nextSpawnZ` on). Keep the seeded PRNG
   deterministic. Samay Baji must stay exactly as frequent as today.
3. **Second pickup while shielded:** timer back to the full 8 s; keeps its +100 points and +5 coins; **drop** its extra 1.5 s grace.
4. **HUD:** the existing shield badge shows time left (a draining bar or ring) and blinks in the last 2 s. Follow
   `docs/14_UI_DESIGN_SYSTEM.md`; it must not grow the HUD row on 320 x 568 (test:hud checks the shield row is not clipped).
5. **Lakhey's Domain:** no special rule; the timer runs there too.
6. **Bazaar charm start shield:** **15 s or one hit** (was until hit). Solo only, as today.
7. **Friend Race:** both racers get the same timer and spawn rules (the shield is still used before a heart).
8. **Wording:** pickup toast and How-to-play/guide line say it lasts 8 s (e.g. "Sel Roti · Blocks 1 crash for 8 s").
   Charm text says 15 s. Short and calm, like the T079 menus.
9. Expose time left to the existing test/debug state next to `isShieldActive` (e.g. `shieldTimeLeft`).

## Out of scope
Friend Race hearts reset on Domain exit (`GameManager.ts:1067`, parked side finding), Samay Baji changes, Domain rules,
new art, models or sounds, score values, missions, coin prices.

## Acceptance criteria
- A shield expires after 8.0 s (+/- one frame) of play time; pause does not drain it; one hit still spends it early.
- Second pickup refreshes to 8 s, gives coins, gives no grace.
- Seeded spawn over 60+ slots: shield share ~30%, Samay Baji share unchanged, some empty slots; same seed = same layout.
- Charm shield lasts 15 s or one hit. Race: same rules for both runners.
- HUD badge drains and blinks in the last 2 s; no layout regression at 320 x 568 and 390 x 844.
- `npx tsc --noEmit` and `npm run build` pass; existing shield/pot/Domain/race behaviour otherwise unchanged.

## Verification requested of Codex
- Extend `scripts/test-blessings.mjs` (spawn share, expiry, refresh, pause, charm 15 s), `scripts/test-hud.mjs` (badge drain/blink),
  and update `test-first-minute`/others only where wording or the new seed layout requires it. Never weaken an existing check to make it pass.
- Run `npx tsc --noEmit` and `npm run build`. Try the changed suites against a served build if the sandbox allows; Claude runs the full set.

## Deliverables and report
Source + test changes, one new row for T082 in `tasks/00_TASK_INDEX.md`, and `reports/T082_RESULT.md` (use `reports/REPORT_TEMPLATE.md`).
Do not edit `LOG.md`, `START_HERE.md`, `DECISIONS.md`, `docs/10_DECISIONS.md`, `PARKING.md` or `inbox/`.

## Stop / escalation conditions
Stop and ask if a change would alter Domain rules, Samay Baji frequency, scoring, or anything listed out of scope,
or if a test can only pass by loosening an existing assertion.

## Round 2 (owner, 2026-12-19, after playing T082: "show the timer a little better, put it in the right place")
Plan: `inbox/done/2026-12-19_claude_idea-timer-place-and-pulu-size.md` part 1. Timer numbers (8 s / 15 s / 2 s warning) do not change.
1. While a shield is active, show the timer in the **top right, 8 px under the Sound button**, right-aligned to the safe-area edge
   (the old badge row in the top-left stack goes away; the left stack must not jump when the shield starts or ends).
2. Look: a wood pill (~80 x 30 px, design-system colours), shield icon with a **draining marigold ring**, and a countdown number
   **"8 s" ... "1 s"** (Baloo 2, cream, tabular digits, ~18-20 px). Charm shield counts from 15 s. Keep an accessible label.
3. Last 2 s: cream outline + the ring pulses, AND Tuku's golden shield aura flickers (3D, `PlayerController` shield aura).
4. Reduced motion or Less screen shake: no pulse, no flicker; steady outline; the number still counts down.
5. Must not cover the Lakhey meter, toasts, hazard warnings, Pause/Tease or the race HUD at 320 x 568, 390 x 844 and 844 x 390.
6. Update `scripts/test-hud.mjs` (position under Sound, number counts down, warning state, both motion settings, no overlap at the 3 sizes)
   and any test that looked for the old badge; add a "Round 2" section to `reports/T082_RESULT.md` with new screenshots in `reports/evidence/T082/hud`.
