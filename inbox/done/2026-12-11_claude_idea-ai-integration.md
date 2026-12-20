# Idea check: "AI integration" in Lakhey Run (2026-12-11, claude)

Owner: "as this is generation of AI, I wanna do something like an AI integration in this proj - lets discuss how and what."
Brain check: no earlier AI-feature idea in PARKING.md, DECISIONS.md or inbox/. 4 web searches (standard).
Constraints from the brain: static Vercel site (no server), no accounts, no paid services without a ticket,
phones + desktop, ~6.3 MB offline build, D-017 (never claim authenticity), nonviolent framing, goal D (income + showcase).
Code fact: `src/game/Difficulty.ts` ramps difficulty by distance only, the same for every player.

## Options checked

| # | Idea | What it is | Verdict | Why |
|---|------|-----------|---------|-----|
| 1 | Smart Lakhey (adaptive difficulty) | Game code watches how you play (early deaths, edge bumps, near misses) and eases or tightens hazard pacing per player. On the phone, no server, $0. Off in Friend Race. | PARK (best fit if any) | Fixes the real problem in `10_USER_SIMULATION_AND_PROBLEMS.md` (new/older players quit in < 60 s; D-024 Domain harshness). Columbia field experiment, ~300k players: easing difficulty for at-risk players raised retention and later revenue. Needs real-player data to tune. |
| 2 | Lakhey talks (LLM-written line after each run) | Short playful Game Over line from an AI model using your run stats. | DO THIS INSTEAD: hand-written lines | Needs a server function + secret key + rate limits (a key in a static site gets stolen within hours), 1-2 s wait, cost grows with players, risk of wrong cultural claims (D-017) or off-tone text. 40 hand-written lines picked by run stats give most of the fun for $0. |
| 3 | AI inside the browser (Chrome built-in Gemini Nano / WebLLM) | No server: the model runs on the player's device. | DROP | Chrome's Prompt API does not run on Android or iOS (desktop only, needs 22 GB free disk). WebLLM downloads hundreds of MB vs the 6.3 MB game. |
| 4 | AI-made art, music, voices | Generate props, music, voice lines with AI tools. | DROP for in-game content | Player backlash: one late-2025 survey 85% negative; Circana: ~25% of US players less likely to buy. Procedural audio + own Blender scripts are already a selling point. License/provenance work (AGENTS.md). |
| 5 | AI playtest bot (dev side) | A bot plays thousands of headless runs and reports unfair hazard rows / death hotspots. | PARK | Useful for balance (and for tuning idea 1), but QA's real gap is real-phone testing, which a bot does not replace. |
| 6 | Tell the "built with AI agents" story | Dev log / showcase page: how Claude supervised Codex + Gemini, 25 test suites, decision log. | PARK (marketing, after release accepted) | This is the real AI part of the project already. Fits goal D "showcase", $0, uses existing LOG/DECISIONS/reports. AI-assisted code draws far less backlash than AI art. |

## Verdict
- Verdict:   PARK FOR LATER (not on the current path)
- Why:       Nothing here helps the current step (owner phone check + T075 release decision). The one AI idea that helps the goal is #1 Smart Lakhey, and it needs real-player data first.
- Best path: after the phone check / CrazyGames Basic Launch data, a small ticket for #1 (on-device, $0, off in Friend Race), with a test that a weak bot survives longer and a strong bot sees no change.
- Cost:      #1 about 1 ticket (Codex medium) + tests; #2 hand-written version ~1 h; LLM version needs a server, key and running cost.
- Sources:
  - https://business.columbia.edu/research-brief/digital-future/easier-games-more-revenue
  - https://developer.chrome.com/docs/ai/prompt-api
  - https://playgama.com/blog/business-faqs/how-to-architect-llm-powered-npc-dialogue-in-a-browser-game/
  - https://boingboing.net/2025/12/20/survey-finds-very-negative-attitude-toward-gen-ai-in-games.html
  - https://pcgamer.com/software/ai/40-percent-of-game-developers-use-generative-ai-according-to-a-new-report-but-more-than-half-reckon-the-technology-has-a-negative-impact-on-the-games-industry

Owner decision 2026-12-11: A (park it). Line added to PARKING.md.
