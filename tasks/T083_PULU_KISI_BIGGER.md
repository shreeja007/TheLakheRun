# T083 — Pulu Kisi bigger, so players dodge instead of jump

**Authorized by:** owner, 2026-12-19 ("I want the pulukisi bigger ... they should feel if they jump they die").
**Why:** fresh-player test: every player tried to jump over Pulu Kisi. Plan: `inbox/done/2026-12-19_claude_idea-timer-place-and-pulu-size.md` part 2.
**Branch:** `staging`, on top of uncommitted T082. No commit, push or release.

## Objective
Pulu Kisi must look too tall to jump, matching its existing 3.2 m charge collider, so players change lanes.

## In scope
1. Scale the Pulu Kisi model **uniformly 1.3x** (one const, easy to tune) in both modes: head-on charge and sideways crossing,
   including its shadow/ground contact so it still stands on the road. About 2.1 m tall and 1.65 m wide; it must stay inside its 2 m lane.
2. **Colliders stay exactly as they are** (charge 1.8 x 3.2 x 2.0 m, sideways 2.1 x 1.85 x 1.3 m); spawn, timing and frequency unchanged.
3. Warning text leads with the action: "Dodge! Pulu Kisi charges" (was "Pulu Kisi charges! Change lanes!"). The crossing sign reads **DODGE**
   (was `Cue_CROSSING`). Calm, short wording like the T079 menus; nonviolent framing.
4. Fly-away ending, joints/animation, D-019 and D-025 behaviour unchanged.

## Out of scope
New models or art files, new mechanics, greying the JUMP button, pop-ups, other hazards, the shield (T082).

## Acceptance criteria
- Model bounds about 1.3x the old size in both modes; feet on the road; animation still plays.
- A jump into Pulu still ends the run as today; changing lanes still escapes; timing checks unchanged.
- New text and DODGE sign show; screenshots at 390 x 844 of a charge and a crossing, next to Tuku.
- `npx tsc --noEmit` and `npm run build` pass.

## Verification requested of Codex
Update `scripts/test-hazard-clarity.mjs` (new cue/text) and `scripts/test-characters.mjs` (scale, jump-apex still hits, adjacent lane escapes).
Never loosen an existing check. Evidence in `reports/evidence/T083/`.

## Deliverables and report
Source + test changes and `reports/T083_RESULT.md` (template `reports/REPORT_TEMPLATE.md`). Do not edit `tasks/00_TASK_INDEX.md`
(Claude adds the row), `LOG.md`, `START_HERE.md`, `DECISIONS.md`, `docs/10_DECISIONS.md`, `PARKING.md` or `inbox/`.

## Stop / escalation conditions
Stop and ask if the bigger model hides the escape lane, clips buildings, breaks the fly-away, or needs a collider change.
