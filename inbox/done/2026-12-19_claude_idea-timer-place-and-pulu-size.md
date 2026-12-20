# Idea check: shield timer placement + bigger Pulu Kisi (2026-12-19, claude + Codex)

**Source:** owner after playing T082 ("show the timer a little better, put it in the right place") and the fresh-player test
("every player tried to JUMP over Pulu Kisi; make it bigger so they feel they must dodge").
**Path check:** ON PATH: both are fixes from the same fresh-player test (T082 round 2 + new ticket T083).
Worker: Codex gpt-6.2-sol high, read-only. Claude spot-checked the starred facts.

## 1. Shield timer (T082 round 2)
Now: a 4 px bar inside the shield badge in the top-left stack (distance/coins, badge, Lakhey meter, toasts all there). Top-right only has the 44 px Sound button.
**Plan (agreed):**
- Move the active shield timer to the **top right, 8 px under Sound**, right-aligned to the safe area (that corner is empty during a run).
- A wood pill (~80 x 30 px): shield icon with a draining marigold ring + a big countdown number **"8 s" ... "1 s"** (Baloo 2, cream, tabular digits).
- Last 2 s: cream outline + the ring pulses. **Claude addition:** Tuku's golden shield aura also flickers in the last 2 s, because players look at Tuku, not the corners.
- Reduced motion / Less screen shake: no pulse or flicker, steady outline, whole-second steps.
- Alternative not picked: a ring at Tuku's feet (fights with ground hazards and landing cues).

## 2. Pulu Kisi looks jumpable (T083)
Facts: * charge collider 1.8 w x **3.2 h** x 2.0 m (`ObstacleManager.ts:2107`, comment "too tall to jump"); sideways collider 2.1 x 1.85 x 1.3 m;
* lanes 2.0 m (`RoadView.ts:76`); the model is only ~1.27 w x **1.63 h** x 2.79 m, so it *looks* lower than Tuku's jump (feet reach ~1.6 m) while it can't be jumped.
Warning now: "Pulu Kisi charges! Change lanes!"; crossing sign `Cue_CROSSING`.
**Plan:**
- Scale the Pulu Kisi model **1.3x** in both modes (charge + sideways crossing): ~2.1 m tall, ~1.65 m wide, still inside its 2 m lane.
  Claude and Codex differ here: Codex said height-only; Claude picks **uniform** scale (height-only stretches the elephant; 1.65 m width still fits the lane).
- Keep the colliders as they are (dodge timing and tests stay fair).
- Warning text leads with the action: **"Dodge! Pulu Kisi charges"**; crossing sign says **DODGE**.
- Keep D-019 (rare charge, cartoon unhurt fly-away), D-025 frequency, no new models or mechanics.
- Alternative not picked: a "can't jump" pop-up or greyed JUMP button (more UI, the big size should say it on its own).
- Open question for the owner: did players try to jump the head-on charge, the sideways crossing, or both? (Plan covers both.)

## Sources (2 searches)
- https://80.lv/articles/defining-environment-language-for-video-games/ (clear height cut-offs: never make players guess if a move is possible)
- https://blendogames.com/news/post/2026-06-xx-leveldesign_readability/ (readability over realism)
- https://www.oreilly.com/library/view/build-ios-games/9781941222744/f_0035.html (power-up countdown in the HUD)
