# T086 — Tuku step ripple

**Status:** ACCEPTED by the owner on 2026-12-20 ("this ripple is fine", D-044) after playing it; design approved earlier (D-043). Not committed yet.
**Switch recorded:** D-042 (owner chose B, 2026-12-20). Idea check and worker findings: `inbox/2026-12-20_claude_idea-step-ripple-and-post-2000m.md`.
**Branch (when approved):** `staging`. No commit, push or release.

## Objective
While Tuku runs, each stride leaves a soft ripple ring on the road, so the street feels alive. Cosmetic only.

## Design (Claude's calls, owner can change any of them)
1. **One ring per stride** (every second footstep), placed at Tuku's feet on the road. About 1.7 rings/s at the start, 3.5/s at top speed.
   (Steps are 3.5/s to 7/s; one ring per step would be too busy and cost more.)
2. **Look:** the same warm-amber ring look as Lakhey's stomp rings, but smaller and fainter. Starts about 0.25 m wide, grows to about 0.9 m over about 0.45 s, opacity about 0.35 fading smoothly to 0 (a real fade, no pop). Constants in one place so the owner can tune size, strength and life.
3. **Tint by place:** warm amber on Durbar Alley and Temple Hill; cool pale blue-white on River Causeway (like ripples on water); the Domain keeps amber.
4. **Only when it makes sense:** running on the road. No ring while airborne (jump, dodge hop), falling, caught, paused or in the finish/ending, and none on the timber bridge or in river gaps in this first version.
5. **Own small pool** (about 6 rings) built from the existing ring mesh/texture, so Lakhey's stomp rings are never starved. No allocation per step; reuse entities and materials.
6. **Phone safety:** respects the existing effects/quality setting if there is one; if frame rate is low, halve the rate. Must keep the 390 x 844 draw-call check passing.
7. **Friend Race:** only the local Tuku gets ripples. Race behaviour and multiplayer are unchanged.

## Out of scope
New art or textures, dust puffs, footstep sound changes, any gameplay/collision/speed change, Lakhey changes, post-2,000 m content (that is T087).

## Acceptance criteria
- A ring appears at each stride at Tuku's feet and fades to nothing smoothly; rate rises with speed.
- No ring while airborne, falling, caught, paused, on the bridge or in river gaps; max live Tuku rings never exceeds the pool.
- Lakhey's stomp rings look and count exactly as before.
- Screenshots at 390 x 844 of the street, the River Causeway and Lakhey's Domain, with the ripple visible but not distracting.
- `npx tsc --noEmit` and `npm run build` pass; all existing suites pass (timing suites re-run alone before calling a failure real); the environment draw-call check still passes.
- Owner plays it on a real phone before acceptance.

## Verification requested of the worker
Add one small check (new script or an addition to an existing suite) that ring spawns follow stride count and respect the pool cap. Never loosen an existing check. Evidence in `reports/evidence/T086/`.

## Deliverables and report
Source + test changes and `reports/T086_RESULT.md` (template `reports/REPORT_TEMPLATE.md`). Do not edit `tasks/00_TASK_INDEX.md`, `LOG.md`, `START_HERE.md`, `DECISIONS.md`, `docs/10_DECISIONS.md`, `PARKING.md` or `inbox/` (Claude does).

## Stop / escalation conditions
Stop and ask if the effect needs a change to the shared ring behaviour used by Lakhey, fails the draw-call check, or is unreadable on a phone at night.
