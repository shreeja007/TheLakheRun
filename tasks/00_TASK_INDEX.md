# Codex task queue

**As of 2026-11-17:** Tickets marked ACCEPTED below were accepted by the Game Director (`docs/10_DECISIONS.md` D-016 on 2026-11-02). Tickets T035–T047 from staging and overnight polish tickets T048–T055 are built on branch `claude/staging-work`, but none is director-accepted yet. All automated test suites pass on supervisor test runs; physical Android/iPhone playtesting, cultural/rights sign-off, and formal Game Director acceptance remain open. Codex must not start the next ticket automatically.

**Current direct authorization:** T044 is assigned to Antigravity with delegated local design/implementation decisions, iterative improvements and full-game audit/polish while the owner sleeps. Execute the linked handoff without routine approval pauses; this does not authorize deployment or imply director acceptance.

| Ticket | Outcome | Depends on | State |
|---|---|---|---|
| [T001](T001_WEB_3D_FEASIBILITY.md) | Browser-3D feasibility + device evidence | Owner authorizes experiment | ACCEPTED 2026-11-02 (D-016) |
| [T002](T002_PLAYER_MOVEMENT.md) | Graybox auto-run, lanes, jump | T001 + orientation/control decision | ACCEPTED 2026-11-02 (D-016) |
| [T003](T003_ROAD_OBSTACLES.md) | Repeating road and fair hazards | T002 + obstacle spec | ACCEPTED 2026-11-02 (D-016) |
| [T004](T004_SCORE_GAME_OVER_RETRY.md) | Score, fail state, saved best, retry | T003 | ACCEPTED 2026-11-02 (D-016) |
| [T005](T005_GUARDIAN_CHASE_PLACEHOLDER.md) | Guardian placeholder + nonviolent catch | T004 + chase-rule review | ACCEPTED 2026-11-02 (D-016) |
| [T006](T006_TUKU_VISUAL_TURNAROUND.md) | Consistent Tuku concept sheet | Tuku outfit direction authorization | ACCEPTED 2026-11-02 (D-016) |
| [T007](T007_TUKU_BLENDER_BLOCKOUT.md) | Editable Tuku static model + GLB | T001, T006 approved | ACCEPTED 2026-11-02 (D-016) |
| [T008](T008_KATHMANDU_ASSET_KIT.md) | Reusable fictional city kit | T003 + art brief | ACCEPTED 2026-11-02 (D-016) |
| [T009](T009_LAKHEY_HERO_CONCEPT.md) | Reviewed guardian visual concept | Cultural review plan/contact | ACCEPTED 2026-11-02 (D-016) — gameplay only; cultural review outstanding |
| [T010](T010_LAKHEY_MODEL_BLOCKOUT.md) | Guardian blockout from approved concept | T009 approval | ACCEPTED 2026-11-02 (D-016) — gameplay only; cultural review outstanding |
| [T011](T011_BASIC_CHARACTER_ANIMATION.md) | Basic runner/guardian approved motions | T007 + T010 | ACCEPTED 2026-11-02 (D-016) |
| [T012](T012_AUDIO_HUD_AND_GAME_FEEL.md) | UI, sound and feedback polish | T005 + approved assets and audio rights | ACCEPTED 2026-11-02 (D-016) |
| [T013](T013_MOBILE_PERFORMANCE_PASS.md) | Device profiling and targeted optimization | Usable alpha build | ACCEPTED 2026-11-02 (D-016) |
| [T014](T014_STATIC_STAGING_HOSTING.md) | HTTPS staging on the owner server | Build stable + server details + permission | BLOCKED: HOST DETAILS. Owner hosts on Vercel since 2026-11-07 (outside this ticket); owner to decide whether server staging is still needed |
| [T015](T015_FINAL_QA_AND_RELEASE_REVIEW.md) | QA evidence + release recommendation | T013, T014, cultural/rights sign-off | PLANNED |
| [T017](T017_TUKU_MULTISTYLE_MOVEMENT.md) | Tuku multi-style jump, slide, dodge variations | T002, T011 | ACCEPTED 2026-11-02 (D-016) |
| [T018](T018_MULTISTYLE_AUDIO_WHOOSHES.md) | Movement audio whooshes & stone skids | T012, T017 | ACCEPTED 2026-11-02 (D-016) |
| [T019](T019_PULU_KISI_CROSSROAD_RUNNER.md) | Pulu Kisi dynamic crossroad runner hazard | T003, T008, T012 | ACCEPTED 2026-11-02 (D-016) |
| [T020](T020_RATHS_BACKGROUND_PROCESSION.md) | Sacred Raths of Kumari, Bhairab & Ganesh background procession | T003, T008, T012, T019 | ACCEPTED 2026-11-02 (D-016) |
| [T028](T028_INCOME_AND_GROWTH_RESEARCH.md) | Income/growth research comparing Nepal/diaspora and global audiences | Research authorization; transferred under T031 | REVIEW; dated proposal/scenarios preserved, business decisions pending |
| [T031](T031_RESEARCH_HANDOFF_MIGRATION.md) | Migration phase 1: missing research handoff and documentation references | Direct phased-migration authorization on 2026-10-13 | ACCEPTED 2026-11-02 (D-016) |
| [T032](T032_OPTION_C_INTEGRATION.md) | Migration phase 2: Option C in current original game and combined verification | Same direct phased-migration authorization; T031 complete | ACCEPTED 2026-11-02 (D-016) |
| [T033](T033_FOCUSED_SHORTCUTS_AND_MERGE.md) | Fix focused-button shortcuts, verify and merge migration locally | Direct owner instruction on 2026-10-13 | ACCEPTED 2026-11-02 (D-016) |
| [T034](T034_EXISTING_GAME_AUDIT_AND_POLISH.md) | Deep audit and existing-game polish, prioritizing mobile overlay visibility | Direct owner instruction on 2026-10-14 | ACCEPTED 2026-11-02 (D-016) |
| [T035](T035_TUKU_MOVEMENT_PHYSICS_AUDIT.md) | Audit Tuku movement/physics; prioritized fixes | Direct owner instruction on 2026-11-03 | REVIEW; audit only. Fixes delivered in T036, except M8 (swipe chaining) and M10 (running bounce), which remain open |
| [T036](T036_TUKU_MOVEMENT_FIXES_AND_EDGE_BUMP.md) | Fix Tuku movement defects M1–M7/M9 and add edge-bump rule | Direct owner instruction on 2026-11-03 | REVIEW; build, 18 UI/PWA checks, 6 polish cases and new movement checks passed; device acceptance pending |
| [T037](T037_DIFFICULTY_RAMP.md) | Keep speed, row frequency and row density rising for ~2 minutes | Direct owner instruction on 2026-11-03 | REVIEW; curve/fairness checks, 18 UI/PWA checks and 6 polish cases passed; playtest tuning pending |
| [T038](T038_DOWNLOAD_SIZE_AND_FRAME_PACING.md) | Smaller download (lossless WebP, no backup model) and no mid-run stutter (batching, instancing, shader warm-up) | Direct owner instruction on 2026-11-03 (#1 + #10) | REVIEW; 11.4 → 6.9 MB, draw calls ~230 → ~110, 54 → 0 dropped frames per scripted run; all suites passed; phone check pending |
| [T039](T039_SETTINGS_VIBRATION_BEST_MARKER.md) | Settings (music/effects volume, reduce shake, vibration), Android vibration cues, best-distance marker | Direct owner instruction on 2026-11-03 (#2–#4) | REVIEW; new settings suite, 18 UI/PWA checks, movement and polish suites passed; phone vibration check pending |
| [T040](T040_STREET_ART_AUDIT_AND_INTEGRATION.md) | Audit, optimize and integrate buildings, gateway, lights, cart and spectators on the Durbar street | Direct owner instruction on 2026-11-07 | REVIEW; +0.42 MB, draw calls up to ~130, no rebuilds; all suites passed; phone check pending |
| [T041](T041_OBSTACLE_CLARITY.md) | Clear obstacle silhouettes/cues, supported gates, forgiving break-through flags and speed-aware Pulu Kisi crossings | Direct owner instruction on 2026-11-07; branch `feat/t041-obstacle-clarity` | REVIEW; implementation complete, verification recorded in T041 report; director/device acceptance pending |
| [T042](T042_LOCAL_FRIEND_RACE.md) | Private two-player friend race, shared course, countdown, progress, results/rematch and local/LAN testing | Direct owner instruction on 2026-11-07; branch `feat/t042-local-friend-race`, based on T041 | REVIEW; build, 13 multiplayer scenarios, 10 server tests, 3 hosting checks, 18 UI/PWA checks and movement/obstacle/settings suites passed; physical-device/director acceptance pending, no deployment |
| [T043](T043_LIVE_RIVAL_GHOST.md) | Visible live rival ghost, articulated pose relay, wider race view and lifecycle/fallback handling | Owner's two-phone T042 feedback and direct ghost request on 2026-11-07; branch `feat/t043-live-rival-ghost` | REVIEW; build, 15 ghost scenarios, 13 server tests, 3 hosting integrations, 18 UI/PWA checks, 13 original race scenarios and movement regressions passed; new ghost needs two-phone/director acceptance, no deployment |
| [T044](T044_AUTONOMOUS_MULTIPLAYER_AND_POLISH.md) | Autonomous finish-line multiplayer/strategic Tease, full-game audit, improvements and polish | Direct owner delegation while asleep; [Antigravity handoff](../ANTIGRAVITY_HANDOFF.md); branch `feat/t044-escape-race-polish`, combined baseline `f15cbba` | REVIEW; 1,120m finish-line Escape Race, strategic Tease dare/burst/cooldown, photo-finish resolution, 3D victory gate, full audit & polish complete; all 10 automated test suites pass, report in reports/T044_RESULT.md; director/two-phone acceptance pending |
| [T045](T045_SENSORY_JUICE_AND_NEAR_MISS.md) | Sensory juice, near-miss adrenaline and Lakhey proximity audio/haptics | Direct owner delegation to improve game feel; branch `feat/t045-sensory-juice-near-miss` | REVIEW; procedural ghungroo bells, close proximity haptic tremors, landing impact tap, razor vault and dare combo verified across 11 test suites; report in reports/T045_RESULT.md |
| [T046](T046_KATHMANDU_BLESSINGS_AND_POWERUPS.md) | Kathmandu blessings and power-ups: Sel Roti Prasad Shield (1-hit crash protection) & Samay Baji Lakhey feasting distraction offering | Direct autonomous enhancement delegation; branch `feat/t046-kathmandu-blessings-powerups` | REVIEW; Sel Roti Prasad Shield (1-hit crash absorption, marigold burst, 1.2s grace window), Samay Baji feast offering (+3.2m lead, 2.8s pacification), procedural audio/haptics and HUD badge verified across 12 test suites; report in reports/T046_RESULT.md |
| [T047](T047_REVIEW_FIXES_AND_STAGING.md) | Review fixes for T041–T046 (race-server cheats, photo-finish timing, race button only where a server runs, everyday-food wording, warm-up) and one `staging` branch | Direct owner instruction on 2026-11-11 | REVIEW; all suites passed; phone check pending |
| [T048](T048_SWIPE_CHAINING_AND_RUN_BOUNCE.md) | Chain swipes in one press (different directions only) and one running bounce per footstep (T035 M8, M10) | Direct owner instruction on 2026-11-16; base `staging` | REVIEW; pending director acceptance |
| [T049](T049_POLISH_AUDIT.md) | Polish audit: first-minute experience, feature overload, readability, UI/visual/audio consistency, performance, robustness; ranked findings, no code changes | Direct owner instruction on 2026-11-16; base staging + T048 | REVIEW; 15 evidenced findings (0 P0, 7 P1, 8 P2), audit and result reports complete; pending director acceptance |
| [T050](T050_HUD_QUICK_WINS.md) | HUD/state quick wins from T049: readable distance with badges, one distance after catch, race copy, short-landscape dialog buttons, results controls, debug label | Direct owner instruction on 2026-11-16; base staging + T048/T049 | REVIEW; six fixes implemented, HUD 57/57 and all 10 required suites pass; pending director/device acceptance |
| [T051](T051_FIRST_MINUTE_CLARITY.md) | First-minute clarity from T049: one Play on home, touch movement buttons hidden by default, Tease/food/2x explained, shortcut rename, shorter retry intro | Owner overnight delegation on 2026-11-16 to fix all T049 findings; supervisor defaults pending acceptance | REVIEW; all suites pass (supervisor re-run); phone check and default choices pending |
| [T052](T052_HAZARD_CLARITY.md) | Themed hazard action signs, flag rule hint, Lakhey no longer hides the road (T049 P-03, S-2) | Owner overnight delegation on 2026-11-16; visual choices pending acceptance | REVIEW; all suites pass (supervisor re-run); phone check pending |
| [T053](T053_AUDIO_HEADROOM.md) | Audio headroom from T049 P-05: master limiter/headroom, peaks below full scale, mix kept lively | Owner overnight delegation on 2026-11-16 to fix all T049 findings | REVIEW; all suites pass (supervisor re-run); phone check pending |
| [T054](T054_DELIVERY_AND_PORTAL_READINESS.md) | First-visit download without duplicates, deferred background art, cache headers, subpath-ready relative URLs (T049 P-06 and release paths) | Owner overnight delegation on 2026-11-16; no deployment | REVIEW; all suites pass (supervisor re-run); phone check pending |
| [T056](T056_SHIELD_COLLISION_BUG.md) | Fix Tuku glitching when the Sel Roti shield absorbs a hazard hit | Owner playtest report on 2026-11-17 | REVIEW; bug reproduced and fixed, all suites pass (supervisor re-run); phone check pending |
| [T057](T057_HOME_STANDOFF_SCENE.md) | Home standoff: both characters framed, Lakhey playful non-ritual idle, Tuku teasing, chase begins on Play | Owner request on 2026-11-17; motion pending director and cultural review | REVIEW; all suites pass (supervisor re-run); phone and cultural check pending |
| [T058](T058_GENTLE_HAPTICS_AND_EDGE_SHIELD.md) | Gentle vibration on big moments only; the Sel Roti shield also blocks the catching edge bump | Owner decisions on 2026-11-11 | REVIEW; phone feel check pending |
| [T059](T059_TUKU_PERSONALITY_AND_LOOK.md) | Research-led design rules (D-017); Tuku looks back at Lakhey, fist pump, edge stumble; outfit locked (D-018) with turnaround | Owner four-phase character plan, 2026-11-11 | REVIEW; phone feel check pending |
| [T060](T060_LAKHEY_RESEARCH_REDESIGN.md) | Lakhey v0.5 from cited research: yak-hair mane locks, bulging eyes, bigger fangs, striped arm cloth; crouched sway and three hops | Owner four-phase character plan, 2026-11-11 | REVIEW; owner art review pending |
| [T061](T061_PULU_KISI_CHARGE.md) | Pulu Kisi rare lane charge (frantic search, warning, dodge bonus), crossings 7 %, Tuku flung clear on a hit (D-019) | Owner decisions D-019 | REVIEW; phone feel check pending |
| [T062](T062_SPECTATOR_REACTIONS.md) | Street spectators bounce and turn to watch Tuku pass | Owner four-phase character plan, 2026-11-11 | REVIEW |
| [T063](T063_CHARACTER_ANIMATION_AUDIT_AND_POLISH.md) | Character and animation audit (12 findings) and round 1 fixes: close-chase framing, catch camera, visible hops, frame-rate-correct spawns, cloth flare, spectator phase | Owner request 2026-11-18; branch `feat/character-environment-polish` | REVIEW; all 21 suites + polish pass (supervisor re-run); phone feel check pending; round 2: refined Tuku v03 in game (UV flip fixed) which also closes the joint gaps (C-05/C-07); C-08/C-09 proposed |
| [T064](T064_ENVIRONMENT_AUDIT_AND_POLISH.md) | Environment audit (12 findings) and fixes: textures, lane seams, dusk sky, palette, biome batching, relative texture paths | Owner request 2026-11-18 (same request as T063) | REVIEW; all 22 suites + polish pass (supervisor re-run); E-02 batching change measured worse and reverted; phone check pending |
| [T065](T065_ANIME_LOOK_SPIKE.md) | Switchable cel-shaded anime look (`?anime=1` / `?anime=dark`): toon shading + animated inverted-hull outlines | Owner request 2026-11-19; branch `feat/t065-anime-look` | REVIEW; verified across all biomes and modes |
| [T066](T066_ANIME_SCREEN_EFFECTS.md) | Anime screen-space speed lines + tease/catch/impact frames | Owner request 2026-11-19 | REVIEW; verified in `capture-anime-look.mjs` |
| [T067](T067_PARTICLE_MATERIAL_ISOLATION.md) | Clone shared particle material per emitter to stop coin/splash color bleed | QA bugfix (`R2-02`) | REVIEW; verified in `test-qa-fixes.mjs` |
| [T068](T068_ANIME_RIM_LIGHT.md) | Anime view-space Fresnel rim light chunk across GLSL and WGSL | Anime polish pass | REVIEW; verified in `capture-anime-look.mjs` |
| [T069](T069_BLENDER_CHARACTERS_AND_RIG_POLISH.md) | Phase 1: Blender 5.3 Lakhey v0.6 & Pulu Kisi v0.2 optimization, soft shadows, shared `RigSchema`, sprint/stumble polish | Autonomous overnight Phase 1 (`feat/intensive-polish`) | REVIEW; build + 7 character/rig/anime suites pass; director acceptance pending |
| [T070](T070_ENVIRONMENT_BLENDER_PROPS_AND_WATER.md) | Phase 2: Blender 5.3 Deodar Pine props, textured Bagmati river, right-flank courtyard framing, pre-merged masonry & soft coin shadows | Autonomous overnight Phase 2 (`feat/intensive-polish`) | REVIEW; build + 6 environment/street/obstacle/clarity/delivery suites pass; director acceptance pending |
| [T071](T071_UI_HUD_AND_UX_POLISH.md) | Phase 3: UI/HUD/UX polish (`F01–F05`), compact `320x568` & `667x375` fit, Tease Dare clarity, festival copy, live room-code uppercase | Autonomous overnight Phase 3 (`feat/intensive-polish`) | REVIEW; build + all 8 UI/HUD/first-minute/settings/race/polish suites pass; director acceptance pending |
| [T072](T072_VFX_OUTLINES_AUDIO_AND_HYGIENE.md) | Phase 4: Distance-scaled anime ink outlines, ambient mote & milestone VFX clearance, `pine_deodar.glb` offline precache, `-2.70 MB` dead PNG cleanup | Autonomous overnight Phase 4 (`feat/intensive-polish`) | REVIEW; build + audio/sensory/blessings/shield/anime/server/delivery suites pass; director acceptance pending |
| [T073](T073_MERGE_AUDIT_FIXES.md) | Merge-audit fixes: 11 bugs, rath stutter + size (≤ 6.5 MB), drop "Sacred" on invented places, nonviolent wording, 2 test updates (D-020..D-025) | Fix ticket after 2026-12-07 merge into `staging` | ACCEPTED 2026-12-07 (D-026); 25/25 suites headless, offline 6.27 MB |
| [T074](T074_PLACES_RESEARCH_SWAYAMBHU_SAGARMATHA.md) | Cited research for Swayambhu and Sagarmatha; keep/change list for their in-game depiction (D-017, D-023) | Research, in parallel with T073 playtest | REVIEW; 11 sources, keep all, no game change; director review pending |
| [T075](T075_REVIEW_FOLLOWUPS_RACE_LOADING_CALLOUTS.md) | One at a time: two-lane rath clarity (names the open side + arrow sign), then T073 review edge cases: same-frame warnings, rolling pots vs rath, pot burst + stumble (D-027), friend-race barricades, slow-load rath hitch, rope height | Owner playtest + Codex review of T073 | IN PROGRESS (items 1-4, 7 done 2026-12-08; item 5 done 2026-12-10; item 6 left) |
| [T076](T076_GO_LIVE_STAGING_TO_MASTER.md) | Release: fast-forward master to staging (T041-T075 items 1-4) so Vercel publishes it, then verify the live site | Owner "Go live now" 2026-12-09 (D-028) | DONE 2026-12-09: live = master 35596da, live site checked in a browser; phone check pending |
| [T077](T077_FRIEND_RACE_HEARTS_SPECTATOR.md) | Friend race 3-heart stumble recovery, survivor continues to 1,120 m finish, and live spectator cam | Owner direction 2026-12-08 (mix of options 1, 2, 3) | DONE (D-029 accepted 2026-12-09; 25/25 suites headless; merged into staging 2026-12-09; was T076 on the other laptop) |
| [T078](T078_GO_LIVE_ITEM5_RELEASE.md) | Release: fast-forward master to staging f14795d (T075 items 5 + 7, T077 hidden) and verify the live site | Owner "push this much in the live" 2026-12-10 (D-030) | DONE 2026-12-10: live = master 0cf1ece, checked in a browser; phone check pending |

## Archived UI and art tickets

These tickets came from the sibling workspace. Their task and result files stay in `docs/bob_branch_archive/` (IDs T017–T020 there are **different tickets** from the active T017–T020 above). All still await director acceptance unless noted.

| Ticket | Delivered | In the game? |
|---|---|---|
| T016 | Production HUD, controls rehearsal, home-screen support | Yes, integrated by T032 (accepted, D-016) |
| T017, T018 | Tuku refined turnaround and separate reference views | No, reference images only |
| T019 | Pulu Kisi and three rath concept sheets | Raths and a different Pulu Kisi model are in the game |
| T020, T021 | Kumari, Bhairab and Ganesh rath models | Yes, as the background procession |
| T022 | Static cloth-shell Pulu Kisi model | No, the game uses a separate animated model |
| T023 | Three spectator and one market-cart concept sheets | Yes, modeled and placed by T040 (review pending) |
| T024 | Two building, gateway and hanging-light concept sheets | Yes; lights built by T040, buildings and gateway modeled in T025–T027 |
| T025, T026 | Building 01 residence and Building 02 shopfront models | Yes, optimized and placed by T040 (review pending) |
| T027 | Everyday gateway model | Yes, as a side-alley entrance, by T040 (review pending) |

## After Codex returns a result

1. Owner tests the deliverable personally on available devices.
2. Planning conversation compares it to the task's acceptance criteria.
3. Accept it, request a targeted fix, or reject and explain why.
4. Save Codex evidence in `reports/TXXX_RESULT.md` and log approved decisions and technical findings in `docs/10_DECISIONS.md` and `docs/00_PROJECT_STATUS.md`.
5. **Only then** authorize the next ticket.

Do not use `tasks/TASK_TEMPLATE.md` as a task to run; it is a standard for writing future tickets.
