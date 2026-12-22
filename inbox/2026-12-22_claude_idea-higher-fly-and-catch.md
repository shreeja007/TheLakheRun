# Idea: Tuku flies higher, Lakhey waits, then lifts and catches him (2026-12-22)

Owner: "lets fly tuku more and the lakhe waits and then tuku lands to the ground and then lakhe lifts him and catches."

**Verdict:** BUILD IT, small. Owner approved on 2026-12-22 ("Build it"; D-052, ticket T094).
**Why:** in the sideways Pulu Kisi hit (`FLY_SIDE`) Lakhey only watches and never catches Tuku, unlike the other three hit styles. The idea finishes the story.

## Today (from source)
- `GameManager.CAUGHT_DURATION` = 2.6 s for every ending. No skip.
- `PlayerController.updateFlyAway`: 55% (1.43 s) in the air, about 3 m high, lands at x = +/-2.6, 2.6 m back, then sits dizzy.
- `GameManager` FLY_SIDE branch: `guardian.update(..., false)`, so Lakhey stands still.

## Proposed (FLY_SIDE only)
1. Higher (about 4 m) and a little farther back along the street, not more sideways (that would be back into the houses).
2. Lakhey stops and watches.
3. Tuku lands, bounces, sits dizzy.
4. Lakhey bounds over, lifts him and holds him up (reuse the existing scoop poses).
About 3.6 s instead of 2.6 s, for this style only.

## Watch when building
- Guardian must not overlap the landing spot.
- Sitting height to carried height needs a blend.
- The ordinary catch camera can swing into the houses from an outer lane; clamp it for this sequence.

## Sources (quick search; pages not opened one by one)
- Temple Run restarts in one tap (fan wiki): https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TempleRun
- Animation timing, general principles: https://en.wikipedia.com/wiki/Timing_(animation)
- Some players complain about long death screens (itch.io comments in search results, anecdotal).
