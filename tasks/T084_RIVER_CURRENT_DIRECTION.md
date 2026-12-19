# T084 — River current always carries Tuku downstream

**Authorized by:** owner, 2026-12-19: "when tuku is at the left side he gets flown to left side of the river when the river is flowing to the right."
**Branch:** `staging`, on top of uncommitted T082 + T083. No commit, push or release.

## Objective
When Tuku falls into the river (river gap or off the suspension bridge), the current sweeps him to screen right, the way the foam flows, from every lane.

## In scope
`GameManager.catchRunner` RIVER_GAP branch: sweep direction was `x >= 0 ? 1 : -1` (left lanes drifted left, against the flow); now always `+1`.

## Out of scope
Sweep distance, animation, camera, splash, river art, Pulu fly-away direction.

## Acceptance criteria
From the left, middle and right lane, Tuku drifts to +X (screen right). Build passes; river-related suites pass.
