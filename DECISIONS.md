# DECISIONS
> Final unless I change them. AIs: never go against these silently.
> The full official log is `docs/10_DECISIONS.md` (D-001..D-041). This is the short version.

| Date | Decision | Why |
|------|----------|-----|
| 2026-10-09 | Browser-first, desktop and mobile; stylized 3D, small scope (D-002, D-003) | No install; finish one fun loop first |
| 2026-10-09 | Nonviolent guardian chase; Tuku is an original trickster (D-005, D-006) | Respectful, playful framing |
| 2026-11-02 | Owner accepts T001–T034 for gameplay (D-016) | Played on Windows + Android; iPhone untested |
| 2026-11-11 | No separate cultural-review gate; follow cited research, never claim authenticity (D-017) | Owner choice |
| 2026-11-11 | Tuku outfit locked (D-018); Pulu Kisi = rare charging "boss" hazard (D-019) | Four-phase character plan |
| 2026-11-16 | Claude supervises; Antigravity preferred worker, Codex as fallback | Save Claude tokens |
| 2026-11-19 | ~~master and staging stay untouched; staging_v2 holds everything merged~~ (replaced 2026-12-07) | Safe base |
| 2026-11-20 | ~~Anime look stays behind the `?anime=` URL flag until D-020 is approved~~ (replaced 2026-12-07 by D-020) | Owner not yet reviewed |
| 2026-12-07 | Only two branches: **master** = live, owner-accepted; **staging** = all work, both laptops. All Dec 4-7 work merged into staging; T072 bookmarked as tag `t072-tested`. master only after fixes (T073), owner decisions and a phone playtest | 6 branches on 2 laptops caused drift; merge audit: worth keeping, not release-ready |
| 2026-12-07 | Anime look ON by default, `?anime=0` off (D-020) | Owner answer, merge audit; phone frame-rate check before master |
| 2026-12-07 | Keep coins (no real money), Bazaar shop, missions, charms, 4 Tuku colour variants of the locked outfit (D-021) | Owner answer; built work, adds replay |
| 2026-12-07 | Keep oncoming raths, but no stutter and smaller files (D-022) | Owner answer |
| 2026-12-07 | Swayambhu + Sagarmatha get cited research; invented places drop "Sacred" (D-023) | D-017 rule |
| 2026-12-07 | Keep Lakhey's Domain + new Pulu endings for now; judge harshness on phone; tone down combat words (D-024) | Owner answer; nonviolent framing |
| 2026-12-07 | Faster Lakhey recovery after edge bump; Pulu earlier/more often (street, from 100 m); update the 2 tests (D-025) | Owner answer; Pulu was rarely seen |
| 2026-12-07 | Owner accepts T073 after staging playtest; two-lane rath open-side clarity added as T075 item 1 (D-026) | Owner playtest: "all good" except two-lane rath open lane |
| 2026-12-08 | Rolling pot hit = pot bursts + Lakhey 2.2 m closer (like prayer flags), still catches in Lakhey's Domain; new T075 item 4 (D-027) | Owner: players confused pots with power-ups/harmless flags |


| 2026-12-09 | Go live now: master = staging (T041-T075 items 1-4), live site updated before the phone playtest; overrides the 2026-12-07 phone-test-before-master rule for this release (D-028, ticket T076) | Owner: "Go live now" (Claude had recommended a phone test first) |
| 2026-12-09 | Friend Race 3-heart stumble recovery + survivor continues to 1,120 m + Live Spectator Cam (D-029, T077; merged into staging 2026-12-09) | Owner wanted single catch not to end friend's race (T077 accepted after playtest) |
| 2026-12-10 | Release staging f14795d to the live site (T078): rope height fix live; Friend Race work ships hidden (no race server); before the phone check and T075 item 6 (D-030) | Owner: "push this much in the live" (Claude had recommended phone check + item 6 first) |
| 2026-12-10 | Path switch: menu cleanup (T079: wording, max 2 theme fonts, clear buttons on Home/How to play/Settings/Bazaar/Pause/Game Over) is the next step, before T075 item 6; proposal + mockup approved by owner before any build (D-031) | Owner: "clean minimal UI ... matches the theme", chose B after the idea check |
| 2026-12-10 | UI design system kept small: 2-page guide `docs/14_UI_DESIGN_SYSTEM.md` + one shared `src/ui/menu.css` built in T079; no UI framework; fonts Rozha One (titles) + Baloo 2 (everything else) (D-032) | Owner choice after Claude research + Codex opinion; record of how we design |
| 2026-12-10 | Owner approves the T079 menu proposal + design system guide v1.0; build authorized on staging (D-033) | Owner: "Yes, start the build" |
| 2026-12-10 | Sound + Settings icons stay on Pause (Game Over still clean), so Settings is reachable after the first run (D-034) | Owner chose "Show on Pause" |
| 2026-12-11 | Release the new menus (T079) to the live site now (D-035, T080) | Owner played the local preview: "this is sooo good , lets push to live" |
| 2026-12-11 | Release T075 item 6 (slow-load rath stutter fix) to the live site (D-036, T081) | Owner after the phone check: "Yes, release it" |
| 2026-12-11 | Lakhey's Domain stays as it is; D-024 no longer provisional (D-037) | Owner phone check: "no its perfect" |
| 2026-12-19 | Sel Roti shield: 8 s or one hit, about half as many shields (30% of blessing slots), start shield 15 s, "8 s" countdown under Sound (D-038, T082) | Fresh players: "I get the shield so often"; owner played it: "greaatttt" |
| 2026-12-19 | Pulu Kisi 1.3x bigger, same colliders, "Dodge!" wording and DODGE sign (D-039, T083) | Fresh players all tried to jump it |
| 2026-12-19 | River current always carries Tuku downstream to the right (D-040, T084) | Owner playtest: left-lane falls drifted against the flow |
| 2026-12-19 | Release T082-T084 to the live site (D-041, T085) | Owner tested it: "I like this changes a lot" |
| 2026-12-20 | Path switch (D-042): Tuku step ripple (T086) is the next step, then Torana Laps after 2,000 m (T087: a lap every 420 m from 2,100 m, score only, no new danger). Each gets a short design the owner approves before any build. The pending live phone check rides along with the ripple phone test; CrazyGames Basic Launch stays parked until both are done | Owner chose B (switch) after the idea check: players reach 2,000 m easily and the ripple makes the street feel alive. Verdict in `inbox/2026-12-20_claude_idea-step-ripple-and-post-2000m.md` |
| 2026-12-20 | Owner approves the T086 step-ripple design (one amber ring per stride, blue-white on the River Causeway, own pool of ~6, no ring in the air/bridge/river gaps, phone-safe); build authorized on staging, no commit or release without the owner (D-043) | Owner: "Approve the design" |
| 2026-12-20 | T086 Tuku step ripple accepted as built, no tuning, after the owner played it (D-044). Not committed yet. Next: design the laps after 2,000 m (T087) together before any build | Owner: "this ripple is fine, lets plan on designing 2000m laps" |
| 2026-12-20 | Owner approves both laps designs: T087 (look: laps from 2,100 m every 420 m, banner and bell, 3 lamp palettes, +500 points per lap no coins, "Guardian Legend · Lap n", optional `?start=2040` practice start that saves nothing) and T088 (gentle speed climb +1 m/s per 420 m, capped +3). Owner chose "Harder + new look". T087 build authorized on staging; T088 builds only after T087 is played and accepted; no commit, push or release without the owner (D-045) | Owner: "Approve both designs" |
| 2026-12-20 | Owner played T087 and accepted it (laps after 2,000 m). Release T086 (Tuku step ripple, D-044) + T087 to the live site: commit on staging, fast-forward master, push (T089). T088 (speed climb) is NOT part of this release and builds next, now that T087 is accepted (D-046) | Owner: "I have played and tested, its good lets push to live" |
| 2026-12-21 | Owner says build the T088 speed climb now (design as approved in D-045) and ALSO wants more obstacles as progress after 2,000 m. T088 build authorized on staging, no commit/push/release without the owner. The "more obstacles" part has no approved design yet: Claude proposes one (as a separate ticket, built after T088 is played) for the owner to approve (D-047) | Owner: "build the speed climb and also more obstracles as progress after this 2000m" |
| 2026-12-21 | Owner: before going live, a Claude worker audits the project; if all is good (audit clean, my checks pass), push to live. Scope of that release = T088 only (T090 obstacles stays a proposal, not built). If the audit finds a blocker, stop and report; do not push (D-048) | Owner: "before going live , let the claude ( worker ) audit the proj then if all is good then push to live." |
| 2026-12-22 | Owner approves the T090 design and says start it: more two-lane rows after 2,100 m (+2 points per lap, capped +6). Build on staging; no commit, push or release. Audits go to the Claude worker by giving it the task in the terminal, without a login check first (D-049) | Owner: "lets start T090, and for claude(worker) do not check logins just give the task in the terminal for audit." |
| 2026-12-22 | Owner reports that a Pulu Kisi hit in the left lane throws Tuku inside a house, and asks to plan it (with Codex and the Claude worker) and fix it (T092, staging only) (D-050) | Owner: "when the pulukisi hits tuku when tuku is in the most left side then the tuku flys inside the house, lets think first plan and fix that" |
| 2026-12-22 | Owner: audit the T092 Pulu Kisi fix, then push it to the live site (T093). Scope = T092 only; T090 is not part of it. A blocker in the audit or a real check failure means stop and report, no push (D-051) | Owner: "Audit, push fix" |
| 2026-12-22 | Owner approves building the new sideways Pulu Kisi hit (T094): Tuku flies higher, Lakhey waits, Tuku lands, Lakhey lifts and catches him. Staging only; no commit, push or release (D-052) | Owner: "Build it" (after: "lets fly tuku more and the lakhe waits and then tuku lands to the ground and then lakhe lifts him and catches. what do you say ??") |
| 2026-12-22 | Owner played the local preview (new sideways Pulu Kisi catch T094; the same build holds the T090 extra rows) and says put this version live (T095): T090 + T094. As in earlier releases, an audit blocker or a real check failure means stop and report, no push. All three workers were out of usage, so the owner chose Claude's own audit (D-053) | Owner: "nicee now this is goood , lets live this version"; then "Audit it yourself" |
