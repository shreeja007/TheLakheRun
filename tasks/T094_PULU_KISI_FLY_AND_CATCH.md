# T094: Tuku flies higher, Lakhey waits, then lifts and catches him (D-052)

**Status:** LIVE since 2026-12-22 (released via T095).

**Authorized by:** owner, 2026-12-22: "lets fly tuku more and the lakhe waits and then tuku lands to the ground and then lakhe lifts him and catches", then "Build it" after seeing the four-step design.
**Branch:** `staging`. No commit, push or release.

## Today
In the `FLY_SIDE` Pulu Kisi hit, Tuku flies for 1.43 s (about 3 m high), lands 2.6 m back at x = +/-2.6 and sits.
Lakhey stands (`guardian.update(..., false)`) and never picks him up. All endings last `CAUGHT_DURATION` = 2.6 s.

## Change (`FLY_SIDE` only, 3.6 s; times are approximate)
| Seconds | What the player sees |
|---|---|
| 0.0 to 1.65 | Tuku flies higher (apex about 4 m above standing height) and lands a bit farther back along the street (about 3.4 m). Sideways as today: lands at x = dir * 2.6, never farther out. Lakhey stops and waits, watching. |
| 1.65 to 2.2 | Tuku lands, bounces once, sits dizzy facing the camera side. Lakhey still waits. |
| 2.2 to 2.85 | Lakhey bounds over to where Tuku sits. |
| 2.85 to 3.6 | Lakhey bends, scoops Tuku from sitting to chest height and holds him. Reuse the existing scoop poses (`updateCaught` on both characters). |

## Rules
- No visible pop: blend from tumbling to sitting to held. Tuku does not slide sideways to Lakhey; Lakhey comes to Tuku.
- Lakhey is large: while waiting he must not overlap Tuku's landing spot (at landing keep about 1.5 m or more between them, stepping back or aside during the flight if needed), and he stays on the street.
- Camera: |x| <= 3.0 for the whole sequence, Tuku on screen in every frame (also portrait 390x844), Tuku and Lakhey both visible during the lift, Lakhey never hides Tuku.
- Sounds and particles: keep today's hit sounds and landing sound. At the start of the lift, once: the guardian exertion roar and the catch celebration particles.
- Frame-rate independent. Friendly and nonviolent (a soft landing, dizzy, then helped up).
- Unchanged: the other three Pulu styles, the normal Lakhey catch, the river sweep, their 2.6 s, end-screen text, difficulty, art, dependencies.

## Check (write it first)
New `scripts/test-pulu-catch.mjs`, npm script `test:pulu-catch`, real game in the browser like `scripts/test-pulu-knock.mjs`. For lanes -1, 0, +1 at 390x844:
1. `FLY_SIDE` lasts 3.4 to 3.8 s.
2. Apex at least 3.7 m above standing height; lands (sits) between 1.5 and 2.4 s.
3. Lakhey does not move toward Tuku before the landing.
4. At the end Tuku is held: y >= 1.3 and horizontal distance to Lakhey <= 0.8.
5. No jump of more than 0.4 m between two 1/60 s frames (Tuku).
6. Camera |x| <= 3.05 and Tuku inside the screen in every frame.
7. The other three styles still last 2.6 s.
It must fail on the old code. With `EVIDENCE_DIR` set, save pictures of one outer-lane run at about 0.9, 2.0, 2.6 and 3.5 s, with the street visible (run some normal frames after the teleport, with hazard spawning off, before the hit).

`scripts/test-pulu-knock.mjs` stops after 180 frames: raise only that cap. Do not loosen any bound in existing checks.

## Acceptance
`tsc`, `npm run build`, the new check and the existing checks pass; pictures reviewed; the owner confirms in play.

## Revision 1 (supervisor, 2026-12-22, after watching the first build)
The first build's camera swung round to face the houses, and Lakhey was off screen while Tuku sat, so the wait could not be seen.
These points replace the matching ones above:
- **Camera:** no swing to the front. It stays behind the pair and settles at x = landingX - dir * 2.2, y = 2.8, z = landingZ + 4.8.
- **Lakhey:** during the flight he runs forward, under Tuku, to x = landingX - dir * 0.6, z = landingZ - 2.0 (there by 1.4 s), turns to face Tuku and the camera, and stands watching until 2.2 s. He then walks to z = landingZ - 0.65, scoops, and ends facing the camera with Tuku in front of him. A retry restores his normal facing.
- **Check 3** becomes: from 1.65 to 2.2 s Lakhey stands still (< 0.02 m per frame), his head is on screen and he is at least 1.45 m from Tuku; the camera stays behind Tuku (camera z > Tuku z); after a retry Lakhey's yaw is 0.
