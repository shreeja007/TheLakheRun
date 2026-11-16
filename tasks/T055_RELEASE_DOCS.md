# T055 — Release docs and checklist

**State:** AUTHORIZED 2026-11-17 under the director's overnight delegation ("make the project ready for prod"). Docs only.
**Base:** current branch. Do not switch branches, commit or push.

## Rules

- Read `AGENTS.md` first. **No shell access**: do not run any command; use only file read/search/edit tools.
- Edit only: `docs/00_PROJECT_STATUS.md`, `README.md`, the header paragraph of `tasks/00_TASK_INDEX.md`, and a new `docs/RELEASE_CHECKLIST.md`. Also write `reports/T055_RESULT.md`.
- **Never edit `docs/10_DECISIONS.md`** and never describe anything as director-approved unless `10_DECISIONS.md` says so. Everything from T035 onward is built but **pending director acceptance**.
- Plain, short English. Facts only from the files listed below; no invented numbers.

## Read

`reports/T048_RESULT.md` … `reports/T054_RESULT.md` (especially each "Supervisor verification" section), `reports/T049_POLISH_AUDIT.md` (release-readiness list and provenance items), `tasks/00_TASK_INDEX.md`, `docs/00_PROJECT_STATUS.md`, `README.md`, `package.json` (test scripts).

## Write

1. **`docs/00_PROJECT_STATUS.md`**: new top section "As of 2026-11-17": work branch `claude/staging-work` built on local `staging` (T041–T047), plus T048–T054 overnight polish (one line each, what changed for the player); all automated suites pass on the supervisor's runs; nothing pushed or deployed; live Vercel site still shows the older build. Keep older sections below, marked as earlier history.
2. **`docs/RELEASE_CHECKLIST.md`**: a checklist with checkboxes, grouped:
   - *Automated (done, re-run before release)*: list each `npm run test:*` script and `test-polish.mjs`, and that `test:escape` needs a preview started with `RACE_TEST_HOOKS=1`.
   - *Owner on a real Android phone*: swipe chaining feel (T048), running bounce, Tease/food/2x hints readable, movement buttons hidden by default + settings toggle, sound level not too quiet (T053), Lakhey hidden at rest but clearly visible when closing (T052), hazard signs readable at speed, smoothness/hitches when Lakhey fades or chariots load, vibration.
   - *iPhone / Safari*: never tested.
   - *Rights and culture*: each asset listed in T049 as lacking a provenance record (name them), the four `art-source/comparison_downloaded_*` images, cultural review of Lakhey, Pulu Kisi and raths.
   - *Decisions for the director to record in `10_DECISIONS.md`*: accept/reject T035–T054; T051 defaults (one Play button, touch buttons off by default, hint wording, short retry intro); T052 Lakhey visibility change and sign styles; same-direction swipe rule (T048); engine D-009; whether friend race ships (needs a running server).
   - *Release steps*: merge `claude/staging-work` into `staging`, then into `master`; deploy to Vercel (owner); after deploy check `vercel.json` cache headers, offline install, and that the race button stays hidden without a server; optional later: CrazyGames portal ticket.
3. **`README.md`**: update the "Running locally" section with the full list of test scripts and the `RACE_TEST_HOOKS=1` note; add one line pointing to `docs/RELEASE_CHECKLIST.md`. Update the **Updated/State** lines at the top truthfully.
4. **`tasks/00_TASK_INDEX.md`**: update only the header paragraph ("As of …") to mention T048–T055 and that none is director-accepted yet.
5. **`reports/T055_RESULT.md`**: short, from `reports/REPORT_TEMPLATE.md`.

Final message under 120 words: files changed. No code.
