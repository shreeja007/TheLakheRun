**Owner decision 2026-12-08:** "Next T075 item" -> T075 item 4, D-027.

# Idea check: rolling pot bursts and Tuku stumbles instead of being caught (owner, 2026-12-08)

**Owner report:** players complain about the rolling pots. They think a pot is a power-up, or harmless like the prayer flags, run through it and get caught. Owner idea: the pot bursts and the runner only stumbles.

## What the code does now (CONFIRMED FROM SOURCE)

- **Rolling pot = solid hazard.** Touching it without the Sel Roti shield ends the run: it is not in the soft-hit loop in `src/game/GameManager.ts` ~:1186-1220, so it falls through to the normal catch.
- **Prayer flags = soft hazard.** A brush only makes Lakhey surge 2.2 m closer and shows "Flags brushed — Lakhey's closer". A brush catches only inside Lakhey's Domain (`GameManager.ts` ~:1190-1216).
- **Pots and flags spawn as alternatives for the same row:** `ObstacleManager.ts:1734` `type = random < 0.6 ? 'PRAYER_FLAG_GALE' : 'ROLLING_MATKA'`. So two similar-sized objects in the same spot behave in opposite ways. That likely explains the confusion (INFERRED).
- **A pot-burst effect and sound already exist** (`fx.emitPotShatter`, `sound.playPotSmash`), but they only play when the shield breaks a pot.
- **The pot already has a red "hazard paint" band** meant to set it apart from the gold pickups (`ObstacleManager.ts` ~:374). Players still confuse them, so colour alone is not enough.
- **The brain had no earlier verdict** on pots: none in PARKING.md, DECISIONS.md, docs/10_DECISIONS.md or inbox/.

## Web check (thin; mostly practitioner advice)

- One object type should always behave the same way. Clay pots "read" as breakable, which is the Ratchet & Clank crate lesson.
- Similar-looking objects near each other get confused unless they are clearly separated.
- **Risk:** if smashing costs nothing, players stop avoiding the object. So the stumble must still cost something.
- **Risk:** one obstacle must not hit twice. A burst pot must be removed at once.

## Verdict

- **Verdict:** BUILD, as the next item after T075 item 3. Not now inside item 3.
- **Why:** this is a real player complaint about an unfair-feeling catch. The fix makes the two look-alike hazards behave the same, and the game already has every part needed.
- **Best path:** a pot hit uses the **same rule as the prayer flags**:
  - the pot bursts (existing effect and sound) and is removed;
  - Tuku stumbles and Lakhey surges 2.2 m closer;
  - the message reads "Pot smashed — Lakhey's closer";
  - inside Lakhey's Domain a pot hit still catches;
  - the shield still breaks pots ~~for free~~ (correction 2026-12-08: a shielded pot hit uses up the shield, as today; owner chose to keep that);
  - "Pot smashed" counts as a safety warning (item 2's rule).
  - Tests that expect "pot = caught" need updating. No new art.
- **Cost:** small to medium. GameManager plus about 2–4 test suites. About 1 Codex run (high) plus a full 25-suite run, roughly 1–1.5 h.
- **Needs an owner decision:** it changes a hazard rule, so it gets a new D-number in docs/10_DECISIONS.md.

## Sources

- https://gamedeveloper.com/design/why-good-interactive-language-matters
- https://code.tutsplus.com/keep-things-clear-dont-confuse-your-players--cms-22780a
- https://itch.io/post/10078061 (player: breaking obstacles can remove tension)
