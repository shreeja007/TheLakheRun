# T075 — implementation result

**Implementation state:** COMPLETE for item 6 on `staging`  
**Director review state:** PENDING  
**Date:** 2026-12-11  
**Ticket:** [T075 review follow-ups](../tasks/T075_REVIEW_FOLLOWUPS_RACE_LOADING_CALLOUTS.md)

## Item 6 — Slow-load runway rath hitch

Runway rath GLBs that finish loading during play or the Friend Race countdown wait in memory. The painted fallback remains in use until a non-running state. On catch, pending batches are generated immediately so an instant retry can start before the catch scene renders. Home, pause and game over also allow pending art to attach. The change is limited to model attachment timing. The solo and Friend Race rules, spawning, tuning, collision geometry and artwork retain their existing behavior.

### Changed files

| Path | Change |
|---|---|
| `src/world/RunwayRathManager.ts` | Queue loaded models while attachment is deferred, then instantiate, style and generate the batches when allowed. Reuse the shared GLB request by URL. |
| `src/game/GameManager.ts` | Signal safe attachment on state transitions and defer it through Friend Race preparation and countdown. |
| `scripts/test-environment.mjs` | Case G delays real GLB responses and checks fallback visibility, batch creation, instant retry, race countdown and draw calls. |
| `tasks/T075_REVIEW_FOLLOWUPS_RACE_LOADING_CALLOUTS.md` | Record item 6 implementation and verification status. |
| `reports/T075_RESULT.md` | Record item 6 results. |

### Verification commands and results

- Built the original source with `npm run build` and ran the new case against it. The test exited 1 on the first delayed Ganesh GLB. While the game was still running, the model had attached, the fallback was disabled and PlayCanvas had generated 10 batches. The same assertion passes against the fix.
- `npx tsc --noEmit` passed. The default `npm run build` command hit a Windows sandbox access error in Vite's config loader. The production build passed using the command below and generated a 6,344,646-byte offline snapshot.

  ```powershell
  $env:NODE_OPTIONS = '--import=data:text/javascript,globalThis.__dirname=process.cwd()'
  npx tsc --noEmit && npm run build -- --configLoader runner
  ```

- Served `dist` with `npm run serve:race -- --host 127.0.0.1 --port 4380` and set `UI_TEST_URL=http://127.0.0.1:4380` for browser tests. Evidence directories pointed to the system temp folder.
- `npm run test:environment` passed all seven cases. Case G verified that an active and an inactive variant stayed pending during play and that both had generated batches before same-turn retry. A third variant stayed pending from Friend Race preparation through start and generated its batches on return home.
- `npm run test:street` passed. It recorded zero batch rebuilds over the 900 m run and across catch and retry, with zero page errors.
- `npm run test:race` passed all 13 checks with `UI_TEST_URL=http://127.0.0.1:4381` after starting `npm run serve:race -- --host 127.0.0.1 --port 4381` against the rebuilt bundle. The first attempt timed out because the server on port 4380 still held the original build ID from before the rebuild.

### Supervisor verification (Claude, 2026-12-11)

- Reviewed the source diff: models loaded during RUNNING (or the Friend Race countdown) are kept as `pendingModel` and attached + batched in `setModelAttachmentDeferred(false)`, called from every `setState` outside RUNNING. Download dedupe kept: PlayCanvas `loadFromUrl` reuses RoadView's asset via `getByUrl` (same `assetUrl(...)` string).
- `npx tsc --noEmit` + `npm run build`: PASS (offline snapshot 37 files, 6,344,646 B).
- Full run against `vite preview` with `RACE_TEST_HOOKS=1` (port 4175): **25/25 suites PASS** first try (incl. Case G: home 53 / street 146 / after retry 151 / home 52 draw calls).
- Old-code proof: source changes stashed, rebuilt, `test:environment` FAILED at "Loaded Ganesh must keep its fallback and create no batch group during RUNNING"; fix restored and rebuilt (same snapshot version).
- Not tested: real phone, slow real network, iPhone/Safari. Test screenshots in old evidence folders were reverted.

### Browser and device tests

Headless Chrome with SwiftShader on Windows passed the emulated 390 × 844 phone and 1280 × 800 desktop checks. Physical phones, Safari and real-GPU frame timing remain unverified. The full 25-suite run remains with Claude as specified in the brief.

### Evidence

| Case G render at 390 × 844 | Draw calls |
|---|---:|
| Home with GLB responses held | 53 |
| Street with the active painted fallback after GLB load | 143 |
| Same street fixture with the active GLB after instant retry | 149 |
| Home after the last pending model was batched | 52 |

### Assumptions and limitations

- Friend Race uses `READY` for both preparation and countdown. The attachment hold begins when race preparation completes, before the countdown starts.
- The draw-call samples cover steady rendering. The street samples use the same fixture with unrelated obstacle rows disabled. The existing startup shader warm-up reached 727 draw calls in an initial setup sample and passed its separate Case F check. Roadside procession models in `RoadView` use a separate attachment path.

### Director approvals requested

Item 6 is pending Game Director acceptance. For the phone playtest, start before the rath downloads finish on a throttled connection and check the fallback through play, then try an instant retry after a catch.

### Suggested next ticket

Finish the T075 verification and owner phone check before authorizing a follow-up ticket.
