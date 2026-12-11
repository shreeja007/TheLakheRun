# Idea check: earn income + keep it a showcase (2026-12-11, claude)

Owner goal (chat, 2026-12-11): "D" = a mix: some income from the project, showcase matters too.
Builds on: `reports/T028_RESULT.md` + `reports/evidence/T028/INCOME_AND_GROWTH_PROPOSAL.md` (2026-10-12), `strategy.md` (2026-11-17, its cultural-review gate is outdated by D-017).
Online recheck: 2 web searches (CrazyGames official docs), 2026-12-11.

## Verdict
DO THIS (after the current next step): two homes for the game.
1. **Own site = showcase** (thelakherun.vercel.app): no ads, "made by" credit, best version, Friend Race later (parked VPS idea).
2. **CrazyGames = income test**: Basic Launch (free, 7-21 days, >= 500 plays) gives real player numbers for free; if they pass, Full Launch with SDK ads = ad revenue share.

## Facts rechecked (official CrazyGames docs)
- Basic Launch: 7-21 days, needs >= 7 days and >= 500 plays; SDK optional; **no ads, no income** in this phase.
- Full Launch: invited if metrics meet benchmarks; income = ad revenue share via their SDK only. Split % not published (a 2026 jam listed 60 % ads / 70 % purchases to developer; jam-only figure).
- From 2026-11-23 Basic Launch is judged on 4 metrics (click-through rate added).
- Size: initial download <= 50 MB, <= 20 MB for the mobile homepage; <= 1,500 files. Our offline build ~6.3 MB: fits (file count not yet checked).

## Known work before submitting (from T028 repo scan, not rechecked)
- Root-absolute `/models/` paths and root `/sw.js` service worker: may break when hosted in a portal subfolder/iframe. Needs a small portal-compatibility ticket.
- T075 item 6 (slow-load rath stutter) hurts first-minute play, which portals measure.
- Phone check (Android + iPhone) not done.

## Unknowns / risks
- Payout to Nepal (Tipalti / bank) not verified for this owner. Check before Full Launch.
- Real income likely small at first: T028 math ~8,300 daily players for ~$1,000/month (assumed $2 eCPM). Not a forecast.
- Ads near festival imagery: keep rewarded (opt-in) ads only, never mid-run.
- Owner must create the CrazyGames account and press submit (outward-facing).

## Sources
- https://docs.crazygames.com/resources/basic-launch-metrics/
- https://docs.crazygames.com/faq/
- https://docs.crazygames.com/requirements/technical/
- https://app.cinevva.com/guides/publish-game-crazygames (third party, jam split only)
