# T054 — Smaller first visit and portal-ready paths (T049 P-06, release-readiness paths)

**State:** AUTHORIZED 2026-11-16 under the director's overnight delegation ("fix all audit problems … make the project ready for prod"). **No deployment**: do not upload, push, or touch Vercel/any server.
**Base:** current branch. Do not switch branches, commit or push.
**Source:** `reports/T049_POLISH_AUDIT.md` P-06 and "Release readiness"; measurement script `reports/evidence/T049/scripts/wire-load.mjs`, results `reports/evidence/T049/wire-load.json`.

## Rules

- Read `AGENTS.md` first. Touch `vite.config.ts`, `index.html`, `src/` asset-loading and service-worker registration code, `scripts/pwa-build.mjs`, `scripts/sw-template.js`, race URL construction in `src/multiplayer/*` (paths only), a new `vercel.json` (headers only), tests in `scripts/`, `package.json` (test entry), `reports/T054_RESULT.md`, `reports/evidence/T054/`, the T054 row in the index.
- Do not change models, textures, gameplay or the race server. Offline play, install and the "update waits until tabs close" behaviour must keep working (existing `test:ui` checks).
- The current root deployment (game at `/` on Vercel) must keep working exactly as now.

## Changes

1. **No double download on first visit.** Today the page and the newly installing service worker each fetch the runtime JS/models/textures (11.13 MB). Make the first visit download each runtime file once, e.g. register the worker after the game has loaded and fill the offline cache from responses the page already has (Cache Storage from the page, or let the worker reuse HTTP cache with correct cache headers). Keep the offline snapshot atomic (all-or-nothing) as today.
2. **Load background art later.** Background-only models (rath procession, and any other purely decorative far models) load after the game is playable, not before. Nothing visible may pop in within the first 5 s of a run's view; if it would, keep it eager and say so.
3. **GLB transfer.** Check whether `.glb` responses are compressed by Vite preview and by Vercel's defaults. Add `vercel.json` headers: long immutable cache for hashed assets and models, short cache for `index.html`, `sw.js` and the manifest. Do not add Draco/meshopt in this ticket.
4. **Works under a subpath.** Use relative asset/model/texture/manifest/worker URLs (Vite `base: './'` or equivalent) so the same build works at `/` and under `/some/sub/path/` (needed for game portals). Worker scope, precache list and navigation matching must be relative to where the game is served. Race URLs (`/race/health`, `/race/ws`) resolve relative to the page's location.

## Tests (new `scripts/test-delivery.mjs`, `test:delivery`; must pass)

| Case | T049 value | Required |
|---|---|---|
| Cold first visit, compressed response bytes (T049 wire-load method, 3 runs, worker allowed) | 11,130,734 | ≤ 7,000,000 |
| Duplicate runtime URLs fetched on first visit | many | 0 (ignore the worker script itself and the navigation request) |
| Cold load-to-playable median | 1,221 ms | ≤ 1,400 ms |
| After first visit + reload, offline reload plays (existing offline check) | pass | pass |
| Build served under `/lakhey/test/` by a tiny static server in the test: game reaches playable, a run starts, models load, no 404s, worker registers with that scope | not supported | pass |
| Build served at `/`: same | pass | pass |

## Done means

1. `npm run build` passes.
2. Against a preview (or fallback): `test:delivery`, `test:ui` (all 18 checks), `test:movement`, `test:hud`, `test:first-minute`, `test:hazard-clarity`, `test:audio`, `test:street`, `test:race`, `test:race:hosting`, `test:escape`. Say exactly what you could not run.
3. `reports/T054_RESULT.md` with before/after table and a note on what Vercel headers do (untested on Vercel itself). Index row → REVIEW.
4. Final message under 150 words, no code.

## Worker note (Gemini)

You have **no shell access**: do not run any command (npm, node, git, etc.); any attempt ends your run. Use only file read/search/edit tools. Read the existing code paths fully before editing: `src/ui/HomeScreen.ts` (worker registration), `scripts/pwa-build.mjs`, `scripts/sw-template.js`, `vite.config.ts`, every place that builds a `/models/` or texture URL (search for `'/models/`, `"/models/`, `/textures/`, `/race/`), and `scripts/test-ui-mobile.mjs` (offline/update checks you must not break). Keep changes small and explain each in `reports/T054_RESULT.md`. Write `scripts/test-delivery.mjs` (you may reuse `reports/evidence/T049/scripts/wire-load.mjs`), add `test:delivery` to `package.json`, set the T054 index row to REVIEW, and list tests as "not run by worker". The supervisor runs the build and tests and will send failures back.
