# T071 — Phase 3: UI/HUD/UX Polish & `F01–F05` Remediation

**Status:** AUTHORIZED (owner autonomous overnight polish delegation on 2026-12-04; branch `feat/intensive-polish`)
**Milestone:** Phase 3 — UI, HUD & UX Polish
**Dependencies:** `T049`, `T050`, `T051`, `T057`, `T070`
**Read:** `AGENTS.md`, `user_experience_report.md` findings `F01–F05`

## Objective

Resolve UX findings `F01–F05` across compact (`320x568`), phone (`390x844`), short-landscape (`667x375`, `844x390`), and desktop (`1280x800`) viewports while preserving single-CTA Home screen clarity and zero-regression test contracts (`#btn-friend-race` stays hidden on static hosting per `test-delivery.mjs` & `test-home-standoff.mjs`).

## In scope

1. `F01` (Static-hosting Multiplayer Clarity): Reveal an informative `#race-static-note` inside Settings (`index.html`, `src/multiplayer/FriendRace.ts`) whenever `/race/health` is unavailable, while keeping `#btn-friend-race` hidden on the static Home card.
2. `F02` (Tease Risk/Reward Clarity): Update idle tease control copy to `😜 Tease · Dare` with descriptive `title` and `aria-label`, preserve its `.keyboard-hint` child span via DOM caching in `src/main.ts`, and sharpen Step 5 tutorial guidance in `src/ui/ControlsTutorial.ts`.
3. `F03` (`320x568` & `667x375` HUD Fit): Consolidate compact running HUD proportions in `src/ui/mobile.css` (`@media (max-width: 380px)`), hide `.keyboard-hint` on coarse/compact/short-landscape viewports, and prevent `#btn-tease` text wrapping in short landscape (`667x375`).
4. `F04` (Kathmandu Festival Terminology): Update Game Over cause copy in `src/main.ts` (`Festival Timber Barricade`, `Rolling Earthenware Matka`, `Sliding Temple Gate`, `Bazaar Supply Crates`).
5. `F05` (Live Room-Code Uppercase): Enforce live uppercase conversion preserving cursor selection range in `#race-code-input` (`src/multiplayer/FriendRace.ts`).

## Out of scope

- VFX/anime distance outlines/audio/unused asset cleanup (`T072`).
- Editing `docs/10_DECISIONS.md`.

## Acceptance criteria

- [ ] `npm run build` succeeds with zero TypeScript errors.
- [ ] `test-polish.mjs`, `test-hud.mjs`, `test-ui-mobile.mjs`, `test-first-minute.mjs`, `test-settings.mjs`, `test-friend-race.mjs`, `test-escape-race.mjs`, and `test-race-hosting.mjs` all pass with zero layout overlaps or console errors.
