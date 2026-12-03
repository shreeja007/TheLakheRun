# Overnight work — 2026-11-20

Branch `feat/t065-anime-look` (made from `staging_v2`). Nothing was pushed, and `master`, `staging` and `staging_v2` are untouched. Claude supervised; Antigravity (Gemini 3.8 Flash High) wrote the T065, T066 and T067 code and did two read-only bug reviews. Claude checked every finding against the source, fixed the small bugs, and ran all tests.

## How to see it

```
npm run build
npx vite preview
```
Then open `http://localhost:4173/?anime=1` for the warm anime look, `?anime=dark` for the same look with darker, higher-contrast shade sides (closer to JJK), or no flag for the normal game.

## 1. Anime look (behind `?anime=1`, default off)

| Ticket | What you get | Report |
|---|---|---|
| T065 | Toon light bands on the whole street; ink outlines on Tuku, Lakhey and Pulu Kisi | `reports/T065_RESULT.md` |
| T066 | Speed lines on speed-ups, near-misses and Pulu Kisi lock-on; a short ink flash on the catch; reduced-motion safe | `reports/T066_RESULT.md` |
| T068 | Thin warm rim light on the characters' silhouettes | `reports/T068_RESULT.md` |

Screenshots: `reports/evidence/T065/` (`normal_*` vs `anime_*`).

## 2. Bugs fixed (these affect the normal game)

| ID | Bug | Fix |
|---|---|---|
| QA-01 | After the Sel Roti shield absorbed a Pulu Kisi, a later Pulu Kisi charge could be **invisible but still solid** | Reset its shield flag when reused |
| QA-02 | Holding **P / Esc** paused and resumed many times a second | Ignore keyboard auto-repeat for all keys |
| QA-03 | Lakhey's opacity reset on restart did nothing | Removed the early value assignment |
| QA-04 | "Challenge again" after reaching a later area played a false Durbar bell on the first frame | Reset the biome in `retry()` |
| QA-05 | Retrying a seeded run changed the coin and food layout | Reuse the last seed in `retry()` |
| QA-08 | Un-fading Lakhey set his materials to **subtractive** blending (engine value 0) instead of opaque (3) | Use `BLEND_NONE` |
| **QA-09** | **Lakhey's 40% "see the road" fade (T052) never showed on screen**: batching draws copies of his materials, and only the originals were faded | Fade the batch copies too. **Visible change:** Lakhey is now see-through while resting behind Tuku, as T052 intended |
| R2-02 (T067) | Particle colours leaked (coin sparkles stayed cyan after a water splash) | Each particle gets its own material |
| R2-03 | Pressing **Ready** in the friend-race lobby started the chase drums | Audio unlock no longer starts music |
| R2-05 | The sky material was re-uploaded every frame | Only when the tint changes |
| R2-06 | A mid-race disconnect said "cannot reach the race service" | Shows a "connection was lost" message instead |

Regression test: `npm run test:qa-fixes` (checks QA-01 to 05, QA-08, QA-09 and R2-02).

Review reports: `reports/QA_REVIEW_2026-11-20.md`, `reports/QA_REVIEW_2026-11-20_part2.md`. Note: the second report reuses the IDs QA-08 to QA-13; in this summary they are R2-01 to R2-06.

A third review of tonight's whole diff (`reports/QA_REVIEW_2026-11-20_part3.md`) found 4 items. R3-01 (missing guard on `app.batcher`): guard added. R3-02 (shade sides get 35% of every light): a look choice, now offered as `?anime=dark`. R3-03 (water loses its shine): rejected, because toon shading leaves specular untouched. R3-04 (outline copies double-destroy shared skin/mesh data): rejected, because the engine reference-counts meshes and destroying a skin twice is harmless. It confirmed no behaviour change without the flag and no regressions from the QA fixes.

**Rejected after checking:** R2-01 (the shader `#ifdef defined()` syntax is the engine's own), R2-04 (the engine already skips duplicate layer entries).
**Left for your decision (design, not bugs):** QA-06 (pressing R on the game-over screen starts a new run instead of going home) and QA-07 (two swipes in the same direction without lifting the finger count as one).

## 3. Tests

All 24 suites pass on Windows with headless Chrome (SwiftShader). The exception is the start-up time guard in `test:delivery` (2.5 s), which fails on and off on this machine. A/B runs showed the same spread before and after these changes, so it's machine load, not a regression.
Found along the way: the `escape` suite needs the preview started with `RACE_TEST_HOOKS=1`. Without it, the race is cancelled and the suite fails. That was a test-setup gap, not a game bug.

**Not tested:** a real phone, Safari/iPhone, a real GPU. Please play once on your Android phone, in both modes.

## 4. Decisions for you

1. Approve the anime direction (D-020)? Compare `?anime=1` (warm festival) with `?anime=dark` (darker, JJK-like contrast) and pick one.
2. Anime look: make it the default, a Settings option, or keep it as a test flag?
3. Keep Lakhey's see-through fade (QA-09 makes it actually visible now), or turn it off?
4. QA-06 and QA-07: change them or keep them as they are?

## 5. Commits

`git log --oneline staging_v2..feat/t065-anime-look`
