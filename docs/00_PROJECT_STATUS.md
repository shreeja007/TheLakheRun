# Project status — read first

### 2026-11-18 — branch `feat/character-environment-polish` (pending Game Director review)

Built on `staging` (T048–T057) plus the main-folder WIP, merged and renumbered T058–T062 (gentle haptics + shield blocks edge bump, Tuku look-back/fist pump/stumble, Lakhey v0.5, Pulu Kisi charge, spectators). Then:
- **T063 character/animation:** audit (12 findings) and fixes. When Lakhey closes in, the camera rises and he crouches, so Tuku stays visible. The catch camera no longer clips through Lakhey; torana hops are visible; particles are frame-rate independent; cloth clipping and spectator jitter are fixed.
- **T064 environment:** audit (12 findings) and fixes: visible lane gutters, real procedural brick/sandstone/slate textures (no more "plank" sidewalks), dusk sky dome, palette separation, relative texture paths. A per-biome batching change was measured worse and reverted.
- All 22 automated suites + polish pass on supervisor runs. Not pushed, not merged into `staging`/`master`, not deployed. Reports: `reports/T063_RESULT.md`, `reports/T064_RESULT.md`.

**As of:** 2026-11-17  
**Work branch:** `claude/staging-work` (built on local `staging` with T041–T047, plus T048–T054 overnight polish and T055 release documentation).  
**Current state:** All automated test suites pass on supervisor test runs. Nothing has been pushed or deployed; the live Vercel site (<https://thelakherun.vercel.app/>) still hosts the older build. Formal Game Director acceptance of all tickets from T035 onward remains pending.

### Overnight polish changes (T048–T054) — what changed for the player:
- **T048 (Swipe chaining & bounce cadence):** Players can chain direction changes in a single continuous touch press without lifting, and running cadence is corrected to one body/camera bounce per footstep.
- **T049 (Polish audit):** Systematic audit identifying 15 evidenced findings (0 P0, 7 P1, 8 P2) across first-minute UX, HUD readability, hazard cues, audio headroom, and delivery.
- **T050 (HUD quick wins):** Distance remains readable and unclipped with the shield badge on its own row, catch distance is latched to match results, early-catch race rules are clarified, and landscape dialog exits stay visible.
- **T051 (First-minute clarity):** Clean home screen with a single Play button, touch movement buttons hidden by default (toggleable in Settings), plain-language Tease and food pickup explanations, once-per-session multiplier hint, and a snappier 0.40s retry intro.
- **T052 (Hazard clarity):** Action cues (`JUMP`, `DODGE`, `SLIDE`) on all themed hazards, first-flag-in-session explanation rule, and Lakhey is dropped/faded at rest so the road behind Tuku stays clear while surging into view when closing.
- **T053 (Audio headroom):** Added master limiter and calibrated master gain (0.62) with trimmed effect peaks, preventing digital clipping while keeping Newar festival audio lively.
- **T054 (Delivery & portal readiness):** Eliminated duplicate first-visit downloads (halving transfer from ~11.1 MB to ~5.6 MB), deferred rath procession background meshes, added production cache headers in `vercel.json`, and enabled subpath/portal readiness via relative paths.

> *Earlier history (as of 2026-11-07): Playable browser-3D runner built and accepted by the Game Director (D-016) after personal playtesting on Windows desktop (Chrome/Edge) and a physical Android phone (Chrome). T035–T039 were merged and pushed to `master`; the owner hosted the game at <https://thelakherun.vercel.app/> and reported it tested flawless, with formal acceptance not yet logged in `10_DECISIONS.md`. T040 (street art) was built on branch `feat/t040-street-art`. Earlier header (2026-10-09) and older sections below are preserved as earlier history.*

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

See `docs/13_OPEN_QUESTIONS.md`. Top priorities: mobile orientation; input/camera/obstacle behavior; which visual details are approved; real device target; engine confirmation only after T001 results.

## Next authorized action

**T044 autonomous multiplayer/audit/polish is complete and awaiting Game Director review.** Executed `../ANTIGRAVITY_HANDOFF.md` and `../tasks/T044_AUTONOMOUS_MULTIPLAYER_AND_POLISH.md` on `feat/t044-escape-race-polish`. Implemented 1,120m Escape Race with 3D Torana finish gate, final stretch callout (1,000m), clean sprint corridor, strategic Tease dare/burst/cooldown mechanic, 50ms photo-finish tie detection, unbatched finish decor to eliminate frame hitches, and verified all 10 repository test suites with 0 errors. Full evidence in `../reports/evidence/T044/` and report in `../reports/T044_RESULT.md`. No master merge, push, or live deployment performed. Ready for physical device testing and Game Director acceptance.

**T043 live rival ghost was directly authorized on 2026-11-07** after the owner reported that T042 worked on two phones but did not feel sufficiently multiplayer. The requested visible challenger is implemented and locally verified on `feat/t043-live-rival-ghost`, based on T042. See `../tasks/T043_LIVE_RIVAL_GHOST.md`, `../reports/T043_RESULT.md` and `MULTIPLAYER_LOCAL.md`. Live runner poses, a translucent existing-model ghost, position labels and wider race-only framing are **pending director/two-phone acceptance**. No deployment, remote push, formal acceptance or follow-up ticket is implied.

T042's private-room base remains available alongside solo; its results are in `../reports/T042_RESULT.md`. Owner-reported two-phone functionality is recorded as feedback, not a decision-log approval. T041 obstacle clarity also remains pending director/device acceptance. Remaining release work: owner decision on whether Vercel replaces T014 server staging, T015 final QA/release review, rights sign-off, T028 income decisions and decisions on engine (D-009), orientation, "Tuku" name and total-score meaning.

*Earlier (2026-10-09): proposed first assignment was T001 feasibility; superseded — T001 is implemented and accepted.*

## Documentation update rule

After a director decision, add an entry in `docs/10_DECISIONS.md` and adjust the domain doc/this status file. Do **not** append a new chronological essay to one master memory file. Preserve older writing in `archive/`.
