# Project status — read first

**As of:** 2026-11-07  
**Phase:** Playable browser-3D runner built and **accepted by the Game Director** (D-016) after personal playtesting on Windows desktop (Chrome/Edge) and a physical Android phone (Chrome).  
**Latest:** T035–T039 are merged and pushed to `master`. The owner hosted the game at <https://thelakherun.vercel.app/> and reported on 2026-11-07 that it tested flawless. Formal acceptance of T035–T039 is not yet logged in `10_DECISIONS.md`. T040 (street art on the Durbar street) is built on branch `feat/t040-street-art`, awaiting review and not yet on the live site.  
**Near-term aim:** cultural/rights review, iPhone/Safari check, release QA (T015), and owner review of T040.

> *Earlier header (2026-10-09): "Concept / game design / planning; implementation not started" — superseded by the built and accepted game above. The sections below are preserved as originally recorded.*

## Accepted build (2026-11-02)

- All built tickets accepted for gameplay: T001–T013, T017–T020, T031–T034 and the unnumbered polish/biome/FX reports. See `../tasks/00_TASK_INDEX.md`.
- Acceptance is gameplay/function only. It does **not** cover cultural sign-off for Lakhey, festival elements (Pulu Kisi, raths) or asset rights/provenance.
- Not yet tested: iPhone/Safari, Firefox, OS install/offline on HTTPS hosting.
- Implemented features the 2026-10-09 lists below still call PROPOSED/DEFERRED (coins, slide, Pulu Kisi hazard, rath procession, biomes) are now in the accepted build; the director should formally reconcile those rows in `docs/10_DECISIONS.md`.

## CONFIRMED by owner

- Lakhey Run is the flagship, short, replayable game; one enjoyable core loop first.
- Web-first for **desktop and mobile**, no app installation required for Version 1.
- **Stylized 3D**, small world, Kathmandu / Indra Jatra-inspired atmosphere; not an open-world recreation.
- **Hybrid story:** an exciting, **nonviolent** guardian challenge now; real festival legends are researched and optional *later*.
- The playable character is an **original playful trickster**, not a direct Jhyalincha reenactment.
- Tuku's **clothing approach** is contemporary Kathmandu clothing with subtle, non-ritual Newar textile-inspired details; precise model and colors still pending final art approval.
- Owner = Game Director; planning chat = design/project management; **Codex in VS Code** = tasked implementation and selected Blender asset work.
- Owner has reported access to a **16-core CPU / 8 GB RAM** server, but real deployment properties aren't yet verified.
- Finish a fun game before adding Rath Pull or other mini-games.

## PROPOSED, not locked

- Working title: *Lakhey Run: The Guardian's Challenge*; nickname **Tuku** is a placeholder pending cultural/language review.
- PlayCanvas Engine + TypeScript + Vite (code-first) as leading web-3D feasibility candidate; Babylon.js remains a fallback.
- Third-person camera, 3 lanes, forward auto-run, left/right + jump, 2 obstacles, distance score, local personal best, one-action retry.
- First graybox collision = game over; a later Lakhey proximity/mistake mechanism only if tested and approved.
- A short, skippable intro; fictional old Kathmandu street with modular Newar-inspired facade elements and subtle festival lighting.
- Tuku turnaround v0.2: teal jacket, cream longline inner shirt, charcoal trousers, short maroon scarf and charcoal satchel. This updates an earlier visual proposal, **not yet signed off as final costume**.
- Target 30 FPS on an agreed midrange phone and small download where practical; performance and size thresholds TBD from measured tests.

## DEFERRED / excluded from first runner

- Story quests, sacred objects as collectibles, Pulu Kisi gameplay, Indra/parijat chapter, Rath Pull Challenge, Lakhey Dance, festival builder, cosmetics/unlocks, online leaderboard, player accounts, multiplayer, extensive crowds, photorealism.

## Blocking owner decisions

See `docs/13_OPEN_QUESTIONS.md`. Top priorities: mobile orientation; input/camera/obstacle behavior; which visual details are approved; real device target; cultural reviewer before final Lakhey depiction; engine confirmation only after T001 results.

## Next authorized action

**T044 autonomous multiplayer/audit/polish is directly authorized.** The owner requested an Antigravity handoff and delegated local design, implementation and improvement decisions while asleep. Execute `../ANTIGRAVITY_HANDOFF.md` and `../tasks/T044_AUTONOMOUS_MULTIPLAYER_AND_POLISH.md` on `feat/t044-escape-race-polish`. T042 and T043 are consolidated at `f15cbba` on both original branch names; this new branch starts from that combined baseline. Preparation is complete, but the new finish-line race/strategic Tease/full-game audit/polish work has not started. See the partial preparation checkpoint in `../reports/T044_RESULT.md`. No master merge, push, deployment or director acceptance is implied. The owner's current delegated authority permits iterative local game work without routine clarification; external-operation and cultural/rights boundaries remain.

**T043 live rival ghost was directly authorized on 2026-11-07** after the owner reported that T042 worked on two phones but did not feel sufficiently multiplayer. The requested visible challenger is implemented and locally verified on `feat/t043-live-rival-ghost`, based on T042. See `../tasks/T043_LIVE_RIVAL_GHOST.md`, `../reports/T043_RESULT.md` and `MULTIPLAYER_LOCAL.md`. Live runner poses, a translucent existing-model ghost, position labels and wider race-only framing are **pending director/two-phone acceptance**. No deployment, remote push, formal acceptance or follow-up ticket is implied.

T042's private-room base remains available alongside solo; its results are in `../reports/T042_RESULT.md`. Owner-reported two-phone functionality is recorded as feedback, not a decision-log approval. T041 obstacle clarity also remains pending director/device acceptance. Remaining release work: owner decision on whether Vercel replaces T014 server staging, T015 final QA/release review, cultural/rights sign-off, T028 income decisions, cultural reviewer contact and decisions on engine (D-009), orientation, "Tuku" name and total-score meaning.

*Earlier (2026-10-09): proposed first assignment was T001 feasibility; superseded — T001 is implemented and accepted.*

## Documentation update rule

After a director decision, add an entry in `docs/10_DECISIONS.md` and adjust the domain doc/this status file. Do **not** append a new chronological essay to one master memory file. Preserve older writing in `archive/`.
