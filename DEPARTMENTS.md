# DEPARTMENTS - one mission, different lenses
> Mission = the Goal in START_HERE.md. Every department serves it.
> Departments are LENSES, not separate brains: decisions -> DECISIONS.md, work -> LOG.md, ideas -> PARKING.md.
> Trigger: start a message with "as <department>:" (e.g. "as marketing: ...") to work in that mode.
>   "as ceo:" / "as cto:" = the head looks at the whole side and picks ONE priority for it.
> Existing research to reuse: `strategy.md`, `user_experience_report.md`, `proj_description.md` (2026-11-17), T028 income research.

## BUSINESS - head: CEO (overall business view)
### marketing   (trigger: "as marketing")
- Owns: players (Nepal, diaspora, web-game portals), store/portal pages, social
- Current priority: none until a release build is accepted
- Done means: claims match the game; never claims cultural authenticity or endorsement (D-017)

### operations   (trigger: "as operations")
- Owns: hosting (Vercel now; owner server T014 blocked), releases, player feedback
- Current priority: merge staging -> master only after T074 review, T075 items 5-6, and phone playtest
- Done means: release checklist (`docs/RELEASE_CHECKLIST.md`) ticked; deploy only with owner approval

### finance   (trigger: "as finance")
- Owns: income options (ads, portals, sponsors), costs
- Current priority: T028 income decisions pending (owner)
- Done means: dated, sourced numbers; owner decision recorded

## IT - head: CTO (overall tech view)
### design   (trigger: "as design")
- Owns: game feel, UI/HUD, characters, art style (anime look D-020)
- Current priority: owner pick between warm and dark anime look
- Done means: owner played it on a phone and approved

### architecture   (trigger: "as architecture")
- Owns: PlayCanvas/TypeScript/Vite code, race server, performance, download size
- Current priority: keep branches merge-ready; no new features before acceptance
- Done means: build + all suites pass; diff reviewed

### qa   (trigger: "as qa")
- Owns: test suites (25), QA reviews, checking AI claims against real runs
- Current priority: real-phone checks for T035–T075 (anime look FPS, Domain harshness); iPhone/Safari never tested
- Done means: observed on a device, not only headless Chrome
