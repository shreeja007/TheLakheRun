# Runtime model provenance: `public/models/tuku_refined_v03.glb`

**Recorded:** 2026-11-18 (T063 C-05/C-07). **Status:** in game, pending Game Director art acceptance.

## Origin (as far as the repository shows)

- First committed in `fd77bca` ("stable v1"), together with `scratch/downloaded_pack/` (README, manifest, example loader, previews, palette).
- The pack README describes it as a "first-pass stylized game-model refinement of `tuku_blockout_v02.glb`, based on the provided Tuku concept turnaround" (the project's own concept art; see `provenance.json` in this folder for the AI-assisted concept images). It keeps all 54 node names and transforms of v02, so the procedural rig in `PlayerController.ts` drives it unchanged.
- The tool and session that produced the GLB are **not recorded** in the repository (the folder name says "downloaded", meaning it was downloaded from an AI tool's output, not from a third-party asset site). No external models, textures or scans are known to be included; treat this as unverified until the owner confirms where the pack came from.

## Change made in T063

- Defect: UVs were exported with a bottom-left origin, so in glTF (top-left origin) every part sampled the dark filler rows of the 8×8 palette, and Tuku rendered almost black.
- Fix: `node scripts/fix-glb-flip-v.mjs scratch/downloaded_pack/tuku_refined_v03.glb public/models/tuku_refined_v03.glb` flips V on all 36 UV accessors (4,239 vertices). Geometry, nodes, material and the embedded 512×512 palette are untouched. After the fix the parts sample the locked D-018 swatches (jacket `#2F7875`, shirt `#E8DDCA`, scarf `#8C414B`, gold `#DEA94B`).
- SHA-256 before (pack copy, unchanged): `7ae27d6e2462156d5e3da431b3c837839f1937eebccd52c7cf3be04141956716`
- SHA-256 after (runtime): `370e5047eb0e6fbfe5774d8b2e57759161c4e177a07adcfd2f8cb1813d29d9b6`

## Differences from v02 the owner should check

- Adds a small hood at the back of the collar (not in the D-018 spec), a face (eyes, brows, nose, mouth), shaped hands, sneakers with cream soles, rounded knee/elbow volumes.
- No ink-outline material (v02 had an inverted-hull outline). One material instead of three.
- 10,918 triangles (v02: 9,536).
