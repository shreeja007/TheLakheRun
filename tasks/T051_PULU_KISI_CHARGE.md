# T051 — Pulu Kisi boss charge and fly-away (character phase 4a)

**Status:** REVIEW — implementation complete; phone feel check pending  
**Authorization:** Owner decisions on the Pulu Kisi revamp (D-019) and the 2026-11-11 phase plan.  
**Branch:** `staging`.

## Scope

1. Sideways crossing: 7% of street rows (was 18% → 15%).
2. Rare charge (street sections only, after 250 m, at most once per 420 m cycle, 10% per street row):
   - Pulu Kisi waits in a lane, searching frantically.
   - It locks onto Tuku's lane 1.3 s before arrival, with a warning callout and its bell.
   - It rears up for 0.35 s, then charges at 7 m/s. It is too tall to jump.
   - After passing, it veers off the road.
3. Dodging the charge from the next lane earns the existing "Pulu Kisi evaded" bonus.
4. Any Pulu Kisi hit (crossing or charge):
   - Tuku is flung clear in a cartoon tumble and lands sitting, dazed, while the camera pans after him.
   - Lakhey stops and watches; there is no scoop.
   - The game-over title is "PULU KISI BUMPED YOU".
   - The Sel Roti shield still blocks it.

## Exclusions

- No new elephant model; same pooled model and batches.
