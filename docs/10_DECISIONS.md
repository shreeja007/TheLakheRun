# Decision log — authority for approved choices

**Rules:** `CONFIRMED` means Game Director explicitly chose it. `PROPOSED` means useful design guidance **not yet authorization**. `DEFERRED` means excluded until separate approval. `SUPERSEDED` keeps history visible. Date all future changes.

| ID | Date | Status | Decision / direction | Notes |
|---|---|---|---|---|
| D-001 | 2026-09-30 | CONFIRMED | Small, replayable, culturally distinctive game; Lakhey Run first | Core original memory |
| D-002 | 2026-10-09 | CONFIRMED | Browser-first desktop **and** mobile | Supersedes Android app-first assumption |
| D-003 | 2026-10-09 | CONFIRMED | Stylized 3D; scope remains small | Not photorealistic/open-world |
| D-004 | 2026-10-09 | CONFIRMED | Director + planning chat + Codex in VS Code task workflow | Codex also handles selected Blender assets |
| D-005 | 2026-10-09 | CONFIRMED | Hybrid guardian-challenge story; later optional researched legends | Nonviolent Lakhey role |
| D-006 | 2026-10-09 | CONFIRMED | Original playful trickster, not direct Jhyalincha reproduction | Tuku is provisional nickname |
| D-007 | 2026-10-09 | CONFIRMED | Contemporary Kathmandu clothing with restrained Newar textile-inspired details | Non-ritual only; exact costume pending |
| D-008 | 2026-10-09 | CONFIRMED | Owner has reported 16 CPU cores, 8 GB RAM server | Hosting capabilities not verified |
| D-009 | 2026-10-09 | PROPOSED | Code-first PlayCanvas Engine + TypeScript + Vite | Confirm after T001 |
| D-010 | 2026-10-09 | PROPOSED | 3-lane auto-run, left/right, jump, two hazard types, distance score, local best | Requires gameplay tuning and director approval |
| D-011 | 2026-10-09 | SUPERSEDED | Tuku outfit: teal jacket, cream longline shirt, charcoal pants, maroon scarf, right-hip satchel | Locked by D-018 |
| D-012 | 2026-10-09 | PROPOSED | Portrait-first mobile gameplay | Mobile orientation explicitly open |
| D-013 | 2026-10-09 | PROPOSED | First graybox collision = game over; later mistake/proximity system | Validate by playtesting |
| D-014 | 2026-10-09 | DEFERRED | Rath Pull, Pulu Kisi mode, festival lore chapters, unlocks, backend online rankings | Not in initial release. "Unlocks" replaced by D-021 (2026-12-07); oncoming raths (D-022) are not Rath Pull |
| D-015 | 2026-10-09 | SUPERSEDED | Unity/Android-first was original stack preference | Replaced by browser-first; specific engine still unchosen |
| D-016 | 2026-11-02 | CONFIRMED | Game Director accepts the current built game and all built tickets (T001–T013, T017–T020, T031–T034 and the unnumbered polish/biome/FX reports) after personal playtest | Tested on Windows desktop (Chrome/Edge) and a physical Android phone (Chrome); director reported no defects. iPhone/Safari untested. Gameplay acceptance only: cultural reviewer sign-off, asset rights/provenance, engine (D-009) and other PROPOSED/DEFERRED rows are **not** changed by this entry. T028 research remains pending. |
| D-017 | 2026-11-11 | CONFIRMED | No separate cultural-review gate. Character and festival designs follow cited public research (`docs/CHARACTER_RESEARCH.md`), as a stylized game interpretation that never claims authenticity or endorsement | Owner in chat: "lets remove the design rule in the proj, lets search the internet and then do the improving." Nonviolent framing and asset licensing rules unchanged |
| D-018 | 2026-11-11 | CONFIRMED | Lock the v0.2 Tuku outfit (D-011) | Owner approved the four-phase character plan, whose phase 2 was "lock Tuku's look"; name and face details still open. Colour variants of the same outfit allowed by D-021 (2026-12-07) |
| D-019 | 2026-11-11 | CONFIRMED | Pulu Kisi becomes a rare charging "boss" hazard: a hit ends the run with Tuku flung clear (cartoon, unhurt) instead of Lakhey's catch; sideways crossings drop to about 6–8% of rows; framed as a frantic elephant searching for its master | Owner answers to the Pulu Kisi revamp plan (earlier 2026-11 session) |
| D-020 | 2026-12-07 | CONFIRMED | Anime/cel look is ON by default; `?anime=0` turns it off (replaces the 2026-11-20 "flag only" rule) | Owner answer to merge-audit decision 1 (`inbox/2026-12-07_claude_merge-audit.md`). Frame rate must be checked on a real phone before master |
| D-021 | 2026-12-07 | CONFIRMED | Keep the progression built 2026-12-06: in-game coins (no real money), Bazaar shop, 6 missions, charms, 4 Tuku colour variants (teal, crimson, indigo, saffron) | Owner answer to decision 2. Replaces the "unlocks" part of D-014. Colour variants are recolours of the D-018 outfit; the outfit design stays locked. Charm first-run and mission double-payout bugs go to T073 |
| D-022 | 2026-12-07 | CONFIRMED | Oncoming raths (chariots with haul ropes to vault) stay in the run | Owner answer to decision 3. Conditions: no mid-run batching/stutter and smaller files (T073). This is not the D-014 Rath Pull mode, which stays deferred |
| D-023 | 2026-12-07 | CONFIRMED | Real places (Swayambhu, Sagarmatha) get cited public research per D-017; invented places drop the word "Sacred" (e.g. "Gupha Cave", "River Causeway") | Owner answer to decision 4. Research = T074; renames = T073. Never claim authenticity |
| D-024 | 2026-12-07 | CONFIRMED (provisional) | Keep Lakhey's Domain (355–418 m of each 420 m cycle: faster, any unshielded bump = instant catch, +400 and 3 coins if survived) and the new Pulu catch endings | Owner answer to decision 5. Owner judges harshness in the phone playtest. Combat wording ("war-trumpet", "obliterates", "JUGGERNAUT") is toned down per D-005 nonviolent framing (T073) |
| D-025 | 2026-12-07 | CONFIRMED | Tuning: Lakhey closes in after an edge bump in about 3.5 s (was over 5 s); Pulu Kisi charges earlier and more often (on the street from 100 m, about once per 420 m cycle; the old test expected 250 m) | Owner answer to decision 6. Wording corrected 2026-12-07 by Claude: the audit said "outside the street area", but the code keeps charges on the street. `test:movement` and `test:characters` are updated to the new values (T073). Pulu stays a rare "boss" hazard in spirit (D-019) |
| D-026 | 2026-12-07 | CONFIRMED | Game Director accepts T073 (merge-audit fixes) after a personal playtest of `staging` | Owner: "Yes, accept T073", after reporting "all is good" except the two-lane rath, where the open side is not named. That clarity fix is T075 item 1. Device for this playtest not stated; iPhone/Safari and real-GPU frame rate still untested. D-024 stays provisional. This is not a release: merging to master and deploying need their own approval. T074 is still in review |
| D-027 | 2026-12-08 | CONFIRMED | Rolling pot hit = burst + stumble, same rule as the prayer flags: the pot bursts (existing shatter effect/sound) and is removed, Lakhey surges 2.2 m closer, message "Pot smashed — Lakhey's closer"; inside Lakhey's Domain a pot hit still catches. With the Sel Roti shield active a pot hit still uses up the shield (Lakhey pushed back), as today: owner choice 2026-12-08, correcting Claude's earlier wording "breaks pots for free". Added to T075 as item 4 (old items 4-6 become 5-7) | Owner, 2026-12-08: players think the pot is a power-up or harmless like the flags and get caught; owner proposed burst + stumble and chose "Next T075 item" after Claude's idea check (`inbox/2026-12-08_claude_idea-pot-burst-stumble.md`). Not yet built or playtested |
| D-028 | 2026-12-09 | CONFIRMED | Release: `staging` (T041-T075 items 1-4, incl. the Dec 6-7 work and D-020..D-027) goes live: master is fast-forwarded to staging and the live site (https://thelakherun.vercel.app/) is updated, BEFORE the real-phone playtest. This overrides the 2026-12-07 rule "master only after ... a phone playtest" and D-020's "frame rate must be checked on a real phone before master" for this release. Deployment ticket T076 | Owner, 2026-12-09: "Go live now", after Claude recommended a ~15-minute phone test first. Release decision only: it does not accept T035-T072, T074 or T075 as tickets; D-024 stays provisional; T075 items 5-7 stay open (the Friend Race button is hidden on the live site: no race server, `/race/health` 404). Phone frame rate, iPhone/Safari and real GPU still untested. Previous live build = master 390dfda (T040) |
| D-029 | 2026-12-09 | CONFIRMED | Friend Race 3-heart stumble recovery, survivor continues to `1,120 m`, and Live Spectator Cam (T077 on `feat/t076-friend-race-hearts-spectator`): both racers start with 3 hearts; hits 1–2 consume 1 heart, stumble (`1.5 s` slowdown + `1.6 s` grace), clear the hazard, and push Lakhey back without ending the race; Sel Roti shield absorbs a hit without costing a heart; hit 3 (`0` hearts) catches/eliminates the runner, while the survivor continues running to `1,120 m` (crossed finish beats caught distance; otherwise farthest caught distance wins) and the eliminated player spectates live with caught distance locked | Owner selected Option 1+2+3 mix (`2026-12-08`), playtested on `127.0.0.1:4280`, and accepted (`2026-12-09`: "yes this is good"). Headless `25/25` suites passed (`reports/T077_RESULT.md`). Note: physical mobile/Safari two-phone playtest still pending before merging into `staging`/`master`. Merged into `staging` 2026-12-09 and renumbered (built as T076/D-028 on the other laptop; those numbers were already used for the go-live release). |

## New decision template

```text
ID: D-016
Date: YYYY-MM-DD
Status: CONFIRMED / PROPOSED / DEFERRED / SUPERSEDED
Decision:
Rationale / evidence:
Alternatives considered:
Affected docs / tickets:
Approved by: Game Director (for CONFIRMED)
```

## Important interpretation

Director agreeing to **explore a character direction** does not automatically approve production-ready costume geometry or culturally sensitive mask art. A Codex ticket may explore a draft only within its explicitly authorized scope. Keep the final art, engine, camera, and gameplay thresholds pending until separately approved.
