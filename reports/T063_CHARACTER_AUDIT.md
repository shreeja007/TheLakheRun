# T063 — Character and Animation Audit Report

**Date:** 2026-11-18  
**Scope:** In-depth audit of characters (Tuku, Lakhey, Pulu Kisi, Spectators, Rival Ghost) and their procedural animation systems, readability, kinematics, geometry, performance, and code health.  
**Mode:** ANALYZE (Report only; no engine code modified).  
**Evidence Sources:** In-game phone captures (390×844 portrait), multi-angle turnarounds, `sheet-cmp.jpg`, and source code in `src/runner/`, `src/world/`, `src/game/`, and `src/multiplayer/`.

---

## 1. Current Assessment (What Works Well — Keep It)

- **Distinct Stylized Identity:** Characters sit cohesively in the stylized low-poly Kathmandu festival world. The warm, nonviolent guardian chase framing is consistently upheld across gameplay, HUD, and audio.
- **Tuku v02 Readability (D-018):** From the primary gameplay camera (390×844 portrait), Tuku's cropped dusty teal jacket (`#2F7875`), cream longline shirt hem (`#E8DDCA`), short maroon neck wrap (`#8C414B`), and charcoal trousers provide high-contrast readability against dark terracotta and brick cobblestones.
- **Procedural Rig Kinetics:** Eliminating skeletal skinning and clip evaluation saves significant CPU overhead on mobile web. Multi-style animations (3 vaults, 3 slides, 3 dodges, 3 taunts) provide rich variety. The critically damped lateral lane spring ($\omega = 26.0\text{ rad/s}$) uses an analytical solution that remains numerically stable across variable frame rates.
- **Pulu Kisi Hazard Clarity (D-019):** High-contrast woven white cloth shell, crimson Jhula saddle blanket, and resonant neck bell. The search-to-charge telegraph (rearing up, trunk raised, bell ringing) clearly signals the incoming boss charge, and the cartoon fly-away sequence cleanly resolves collisions without violence.
- **Rival Ghost Integration:** Lightweight clone sharing Tuku's mesh, rendered with a single unlit cyan material (`opacity = 0.38`, `depthTest = false`). Smooth snapshot interpolation and floating head-tracking screen labels preserve road visibility.

---

## 2. Supervisor Observations Verification (S1–S7)

| ID | Observation | Status | File & Line Reference | Mechanism & Explanation |
|---|---|---|---|---|
| **S1** | When Lakhey is close (2.1 m), he appears as a cut-off red mass at the right screen edge, turned sideways, and Tuku is completely occluded. | **CONFIRMED** | `src/runner/PlayerController.ts:1649–1657`<br>`src/runner/GuardianController.ts:327–332, 417–420, 437` | **Occlusion & Viewport Clipping:** Camera sits at $Z = \text{playerZ} + 6.6\text{ m}$ looking forward to $Z = \text{playerZ} - 4.5\text{ m}$. Lakhey at 2.1 m follow distance sits at $Z = \text{playerZ} + 2.1\text{ m}$, placing his $2.2\text{ m}$ tall, $1.4\text{ m}$ wide torso directly on the line of sight between the camera and Tuku ($1.0\text{ m}$ tall). Furthermore, the camera follows only 35% of player lateral displacement (`currentX * 0.35`), whereas Lakhey moves toward 100% of player lane $X$. On portrait mobile viewports (390×844, narrow horizontal FOV), an object at $X = 2.0\text{ m}$ and $Z = +2.1\text{ m}$ is pushed to the extreme right bezel, while Lakhey's forward pitch ($16.5^\circ$) and sway yaw ($10.0^\circ$) present him turned sideways. |
| **S2** | Catch sequence camera (`08-catch-b.png`) sits inside Lakhey's arm cloth; composition is unreadable. | **CONFIRMED** | `src/runner/PlayerController.ts:1913–1930`<br>`src/runner/GuardianController.ts:557–559, 617–623` | **Camera Penetration:** During `updateCaught`, the camera sweeps from $Z = \text{playerZ} + 6.6\text{ m}$ to $Z = \text{playerZ} - 4.2\text{ m}$ with $X$ moving from $0.35 \times \text{playerX}$ to $\text{playerX} + 3.1\text{ m}$. At progress $\sim 0.5$, the camera passes within centimeters of Lakhey's position ($Z = \text{playerZ} + 0.38\text{ m}$) while his arms are raised high ($72^\circ$), placing the camera lens directly inside the rigid 5-stripe arm cloth box. |
| **S3** | Lakhey side views: striped arm cloth panels and chāmara sticks protrude like flat cards/sticks; cloth clips through body during stride. | **CONFIRMED** | `scratch/build_lakhey_cartoon_v05.cjs:718–734`<br>`src/runner/GuardianController.ts:456–466`<br>`before/lakhey-90.png` | **Rigid Geometry & Clipping:** The arm cloth consists of 5 adjacent rigid boxes forming a $0.52\text{ m} \times 0.25\text{ m}$ flat slab flared at $9^\circ$. In side orthographic view, it lacks cloth curvature. When the arm swings back during stride (`leftShoulderPitch` swinging back up to $-28^\circ$), the inner edge of this rigid slab penetrates through the flared cone of the lower robe/skirt. |
| **S4** | Tuku v02: visible gaps at elbows/knees between rigid parts during bends (run and slide poses). | **CONFIRMED** | `src/runner/PlayerController.ts:849, 1055, 1084, 1109, 1281`<br>`scratchpad/sheet-cmp.jpg` | **Limb Disconnects:** Tuku's GLB parts are separate rigid meshes without skin weighting. When knees flex up to $-122^\circ$ (rockstar slide) or $-110^\circ$ (dive roll/glide) and elbows flex to $88^\circ$ (sprint pump), the open ends of the calf/forearm cylinders rotate out of the thigh/upper-arm sockets, revealing empty see-through gaps. |
| **S5** | `tuku_refined_v03.glb` renders almost black in-game compared to v02 (see `sheet-cmp.jpg`). | **CONFIRMED** (Art asset) | `scratchpad/sheet-cmp.jpg`<br>`public/models/tuku_refined_v03.glb` | **Asset Palette/UV Defect:** Comparing `a_v02` vs `b_v03` in the comparison sheet, Tuku v03 renders with muddy, dark brown skin and near-black jacket/trousers. The single palette texture UV mapping assigns vertices to near-zero diffuse or incorrect atlas coordinates. The issue is asset-level UV/texture data, not runtime code. |
| **S6** | Lakhey at rest is dropped 0.9 m and 40% opaque (`GuardianController.ts:391–410`); his T060 hops at toranas happen while faded/dropped — are they ever visible? | **CONFIRMED** | `src/runner/GuardianController.ts:403–410`<br>`src/game/GameManager.ts:760–762`<br>`before/02-running.png` | **Submerged Milestone Animation:** At normal follow distance (4.2 m), `dangerRatio = 0`, enforcing `visualYDrop = 0.9\text{ m}` and `visualOpacity = 0.4`. In `GuardianController.ts:410`, `currentY = 0.9 + ... - visualYDrop + hop * 0.3`. Because the hop height (+0.3 m) is smaller than the visual drop (-0.9 m), Lakhey remains $0.6\text{ m}$ below baseline height and 40% opaque. In portrait camera framing, Lakhey stays submerged below the screen bezel; the player never sees the hops. |
| **S7** | Frame-rate dependence: e.g. GameManager per-frame `Math.random() < 0.28` particle spawns and Euler smoothing. | **CONFIRMED** | `src/game/GameManager.ts:470, 492, 515, 544, 802`<br>`src/runner/PlayerController.ts:1857`<br>`src/runner/GuardianController.ts:554, 558` | **Rate & Damping Variation:** Evaluating `Math.random() < P` every frame spawns $4\times$ more particles at 120 FPS than at 30 FPS. Furthermore, caught transitions in `PlayerController.ts:1857` (`x += (gX - x) * min(1, dt * 8)`) and `GuardianController.ts:554, 558` use Euler approximations where damping rate changes with frame time, diverging from analytical exponential decay. |

---

## 3. Findings Table

| ID | Char | Pri | Issue | Evidence | Player-Visible Effect | Proposed Fix | Risk | Effort | Status |
|---|---|---|---|---|---|---|---|---|---|
| **C-01** | Lakhey / Cam | **P0** | Danger proximity framing occludes Tuku and cuts Lakhey off at right edge | `src/runner/PlayerController.ts:1649–1657`<br>`before/06-lakhey-close.png` | In close chase (2.1 m), Tuku is invisible behind Lakhey's body; Lakhey is cropped at right screen edge | When follow distance < 3.2 m, scale camera lateral tracking factor from 0.35 to 0.70, elevate camera Y by 0.5 m, and bias Lakhey's lateral framing | Low | M | **CONFIRMED FROM SOURCE & OBSERVED** |
| **C-02** | Lakhey / Cam | **P0** | Catch camera sweeps through Lakhey's arm cloth | `src/runner/PlayerController.ts:1913–1930`<br>`before/08-catch-b.png` | Mid-catch sequence fills the viewport with an unreadable clipped striped rectangle inside Lakhey's arm | Widen camera sweep arc radius (increase `endCamX` and mid-arc outward bulge from 3.1 m to 4.2 m) to stay outside arm radius | Low | S | **CONFIRMED FROM SOURCE & OBSERVED** |
| **C-03** | Lakhey | **P1** | Torana milestone triple hops execute while Lakhey is dropped 0.9 m and 40% opaque | `src/runner/GuardianController.ts:403–410`<br>`src/game/GameManager.ts:760–762` | Researched milestone hops are completely submerged below the bottom bezel and invisible to the player | During `triggerTripleHop()`, smoothly lerp `visualYDrop` to 0 and `visualOpacity` to 1.0 for the 1.2 s duration | Low | S | **CONFIRMED FROM SOURCE & OBSERVED** |
| **C-04** | All / GM | **P1** | Frame-rate dependent particle spawn rates and Euler smoothing | `src/game/GameManager.ts:470, 492, 515, 544`<br>`src/runner/PlayerController.ts:1857` | Particle density is $4\times$ heavier on 120 FPS screens than 30 FPS phones; catch alignment rate varies by frame rate | Convert per-frame probabilities to dt-scaled rates ($1 - e^{-\lambda \Delta t}$) and Euler lerps to $1 - e^{-k \Delta t}$ | Low | S | **CONFIRMED FROM SOURCE** |
| **C-05** | Tuku | **P1** | Rigid limb separation (open gap voids) at knees and elbows during extreme bends | `src/runner/PlayerController.ts:849, 1055, 1281`<br>`scratchpad/sheet-cmp.jpg` | Open gaps appear at elbows and knees during slides and sprint recovery | Add spherical joint socket caps or overlapping cuff geometry at joint pivots to close gaps during rotation | Med | M | **CONFIRMED FROM SOURCE & OBSERVED** |
| **C-06** | Lakhey | **P1** | Striped arm cloth is a flat rigid box that clips into the lower robe/skirt | `scratch/build_lakhey_cartoon_v05.cjs:718–734`<br>`before/lakhey-90.png` | Cardboard-stiff appearance in side profile; cloth intersects skirt geometry during stride backswing | Add outward flare/pitch clearance on arm backswing or segment cloth into a 2-joint chain | Low | M | **CONFIRMED FROM SOURCE & OBSERVED** |
| **C-07** | Tuku Asset | **P1** | `tuku_refined_v03.glb` renders near-black due to corrupt palette UV coordinates | `scratchpad/sheet-cmp.jpg` (`b_v03` columns) | Unusable asset: Tuku lacks contrast and appears as a dark silhouette against the street | Re-map UV coordinates of `tuku_refined_v03.glb` to match the vibrant diffuse swatches of v02 | Low | S | **OBSERVED** (Asset finding) |
| **C-08** | Tuku | **P1** | Stride frequency mismatch with ground velocity (foot sliding) | `src/runner/PlayerController.ts:773, 1266` | At 10.5 m/s, step length is 3.0 m, causing feet to visibly glide/skate across flagstones | Increase stride cadence frequency multiplier from 1.05 to ~1.35 and increase leg swing amplitude from $34^\circ$ to $42^\circ$ | Low | S | **CONFIRMED FROM SOURCE & INFERRED** |
| **C-09** | Lakhey | **P2** | Excessive polygon budget (35.9k tris) and 9 draw calls on Lakhey model | `public/models/lakhey_blockout_v02.glb`<br>`src/runner/GuardianController.ts:266–277` | High GPU vertex load and batch draw call overhead on low-end mobile devices | Combine Lakhey materials into 1 shared palette atlas; reduce radial segments on mane locks from 12 to 6 | Med | L | **CONFIRMED FROM SOURCE** |
| **C-10** | Spectators | **P2** | Phase-jumping vertical bounce jitter when player passes | `src/world/StreetArt.ts:131–133` | Spectators glitch/pop vertically instead of smoothly accelerating their cheer | Replace instantaneous `time * rate` calculation with an accumulated continuous phase variable `phase += dt * rate` | Low | S | **CONFIRMED FROM SOURCE** |
| **C-11** | Architecture | **P2** | Hardcoded joint name strings and duplicated kinematic math between Tuku and RivalGhost | `src/runner/PlayerController.ts:543–559`<br>`src/multiplayer/RivalGhost.ts:153–163` | Fragility: renaming joint nodes in models breaks multiplayer pose replication silently | Define a shared `RigHierarchy` schema and typed joint enum mapping | Low | M | **CONFIRMED FROM SOURCE** |
| **C-12** | Tuku / Cam | **P2** | Edge stumble reaction flail is partially clipped on outer lanes | `src/runner/PlayerController.ts:1543–1550`<br>`reports/T059_RESULT.md:46` | When bumping outer curb, Tuku's flailing hand moves outside the portrait viewport edge | Bias camera target laterally by 10% toward the bumped lane during the 0.3 s stumble window | Low | S | **CONFIRMED FROM SOURCE** |

---

## 4. Character-by-Character In-Depth Audit

### 4.1 Tuku (The Runner)

#### Readability & Proportions
- **Visual Silhouette:** Strong three-quarter and rear readability on 390×844 screens. The white/cream shirt hem below the teal canvas jacket breaks up the torso and provides a clear vertical orientation cue.
- **Proportions:** 6.8 heads tall, lean young adult athletic proportions matching specification in `docs/04_CHARACTER_TUKU.md`.

#### Motion States & Kinematics (`src/runner/PlayerController.ts`)
1. **Standoff Idle (`L1392–1426`):** Call-and-response rhythm against Lakhey (`phase = idleTime * 2π / 3.2`). Natural knee flex (`-(18° + bounceY * 180°)`), playful waving arm.
2. **Intro Pan (`L595–625, 984–1014, 1427–1464`):**
   - Phase 1 (0.00–0.42 s): Climax tease leap aloft ($Y + 0.26\text{ m}$).
   - Phase 2 (0.42–0.85 s): $180^\circ$ takeoff spin smoothly interpolating yaw ($160^\circ \to 0^\circ$).
   - Phase 3 (0.85–1.45 s): Full sprint acceleration and camera lock.
3. **Sprint Stride (`L772–791, 1261–1391`):**
   - Cadence: `strideTime += dt * (currentSpeed * 1.05)`.
   - Torso counter-twist: $\sin(\text{strideTime}) \times 5.5^\circ$ balances pelvis yaw.
   - Backward knee flexion kicks heel up to $-76^\circ$; forward plant locks at $-14^\circ$.
   - Forward elbow pump flexes $68^\circ \pm 20^\circ$.
   - **Foot Sliding Issue:** At $10.5\text{ m/s}$ forward velocity, cadence yields 3.5 steps/s, meaning each foot covers 3.0 m of ground travel per step. The foot visibly slides across the flagstone surface (C-08).
4. **Lane Switch / Dodge (`L338–370, 658–694`):**
   - Exact analytical solution to critically damped spring ($\omega = 26.0\text{ rad/s}$): $x(t) = targetX + (offset + c \cdot dt) e^{-\omega \cdot dt}$. Truly frame-rate independent.
   - 3 dynamic dodge variations (Skater Carve, Barrel Hop, 360° Pirouette).
5. **Jump Variations (`L408–433, 700–726, 822–983`):**
   - Asymmetric power curve: $\sin(\text{prog} \cdot \pi)^{0.78}$ gives explosive takeoff and buoyant hangtime.
   - 3 styles (Parkour Vault, Front Somersault Flip, Backward Teasing Jump). Landing squash ($0.14\text{ s}$, $-0.08\text{ m}$) provides excellent physical weight.
6. **Slide Variations (`L435–460, 728–764, 1015–1121`):**
   - Low profile clearance ($-0.38\text{ m}$).
   - 3 styles (Flagstone Feet-First, Parkour Dive Roll with $360^\circ$ centered pitch, Rockstar Knee Slide).
   - Smooth camera dip filter: `slideCamOffset += (target - offset) * (1 - exp(-15 * dt))`.
7. **Jump-to-Slide Slam (`L442–453, 758–763`):** Unwinds remaining mid-air pitch/yaw over $0.12\text{ s}$ without visual popping.
8. **Personality Overlays (`L380–395, 1324–1386`):**
   - Look-back ($78^\circ$ over shoulder, $0.75\text{ s}$).
   - Fist pump cheer ($0.55\text{ s}$).
   - Edge stumble flail ($0.30\text{ s}$).
9. **Pulu Kisi Fly-Away (`L1750–1836`):** Tumbling cartwheel (roll $-540^\circ$, pitch $-160^\circ$, height $+3.0\text{ m}$) settling into dazed seated wobble.

#### Geometry & Performance
- Triangles: 9,512 tris, 12 mesh nodes, 3 materials.
- Draw Calls: 3 draw calls via `TukuBatch`.
- Joint Gap Flaw: Lack of spherical cap geometry at knee and elbow joints causes visible gaps during extreme flexions (C-05).

---

### 4.2 Lakhey (The Guardian)

#### Readability & Proportions
- **Visual Silhouette:** Massive, imposing ceremonial presence. Large layered yak-tail mane (27 hanging locks), golden pagoda mukut (crown), bulging eyes, sabre fangs, and flared ceremonial robe.
- **Proportions:** Height $\sim 2.2\text{ m}$, width $\sim 1.4\text{ m}$. Commands authority without horror demon tropes.

#### Motion States & Kinematics (`src/runner/GuardianController.ts`)
1. **Standoff Idle (`L514–535`):** Weight shifting, left arm beckoning gesture, rhythmic breathing sway.
2. **Tracking / Chase Stride (`L291–380, 427–488`):**
   - Dual-sine non-repeating dance sway ($\sin(0.5\theta) \times 0.7 + \sin(1.15\theta + 1.1) \times 0.3$).
   - Dynamic forward charging surge ($\pm 0.36\text{ m}$) on heavy drum beats with landing stomps.
   - Chamara (fly-whisk) fluid wave arcs in right arm; athletic reach surge in left arm.
   - Mane secondary inertia lags body sway by $0.5\text{ rad}$.
   - Proximity tension: Glowing eye flare increases from 0.25 to 1.85 as distance closes from 4.5 m to 2.2 m.
3. **Torana Triple Hop (`L57–69, 344–353, 409–410`):**
   - Researched 3 hops ($0.4\text{ s}$ each, $1.2\text{ s}$ total) with heavy stomps. Arms fling up and out into wings ($135^\circ$ pitch, $-40^\circ$ roll).
   - **Flaw:** Hops are visually lost because Lakhey is dropped 0.9 m at rest (C-03).
4. **Catch Sequence Scoop & Hoist (`L542–663`):**
   - Phase 1: Reaching scoop ($Z$ offset $0.38\text{ m}$, arms wrap under runner).
   - Phase 2: Majestic hoist aloft ($+0.16\text{ m}$ lift, $16^\circ$ celebratory twirl, chamara waves overhead).
   - Phase 3: Grand festival tableau.

#### Geometry & Performance
- Triangles: 35,940 tris, 12 mesh nodes, 9 materials (1.84 MB GLB).
- Draw Calls: 9 draw calls via `LakheyBatch` (1 per material).
- Optimization Potential: 35.9k triangles is disproportionate for a runner asset. Mane locks (currently 16 segments per loft) can be reduced to 8 segments without visual degradation. Materials can be atlas-baked to 1 material (C-09).

---

### 4.3 Pulu Kisi (The White Elephant)

#### Readability & Proportions
- **Visual Silhouette:** Soft, rounded white elephant wicker shell, crimson Jhula saddle cloth, golden brocade trim, bell collar, curved trunk, floppy ears. Immediately distinct from humanoid runners.

#### Motion States & Kinematics (`src/world/ObstacleManager.ts`)
1. **Dynamic Crossing (`L1710–1749`):** Sweeps across 3 lanes at 5.4 m/s. Diagonal trot leg swing ($28^\circ$), ear flap, bobbing head, and periodic Ghangla bell toll.
2. **Boss Lane Charge (`L1762–1908`):**
   - `SEARCH`: Restless sway in lane ($\pm 0.18\text{ m}$), frantic yawing ($\pm 20^\circ$), head/trunk searching swings, ear flaps ($20^\circ$).
   - `WINDUP` ($0.35\text{ s}$ telegraph): Rears up ($+0.12\text{ m}$), pitches back $-14^\circ$, lifts trunk $-70^\circ$, shuffles into Tuku's lane with warning callout.
   - `CHARGE`: Powerful gallop toward player at 7.0 m/s (closing speed 17.5–22.5 m/s). Heavy trot ($32^\circ$), galloping dust clouds, bell tolls.
   - `EXIT`: Veers off toward roadside ($\pm 7.5\text{ m}$) after passing.

#### Geometry & Performance
- Triangles: 5,720 tris, 11 mesh nodes, 8 materials.
- Draw Calls: 8 draw calls. Managed via `PuluKisiBatch_i`. Idle pooled elephants are parked at $Y = -400$ to prevent batch rebuild hitches.

---

### 4.4 Spectators

#### Readability & Animation (`src/world/StreetArt.ts`)
- **Visual Silhouette:** Stylized Kathmandu citizens (3 character model variants) in traditional Newar dress standing behind the street balustrades.
- **Reaction Pass (`L126–142`):**
   - Idle: Gentle rhythmic rising on toes ($0.07\text{ m}$ lift at $3.1\text{ rad/s}$).
   - Reaction: When Tuku passes within 7 m, spectators bounce higher (up to $0.27\text{ m}$ lift) and turn up to $75^\circ$ to watch Tuku sprint past.
   - **Kinematic Flaw:** Line 133 multiplies dynamic rate by absolute time (`time * rate`), causing phase-skipping jitter when Tuku runs past (C-10).

#### Geometry & Performance
- Triangles: $\sim 450$ tris per spectator.
- Draw Calls: Combined into `ProcessionCrowdBatch` (1 draw call per material across entire street). Zero performance impact.

---

### 4.5 Rival Ghost (Multiplayer)

#### Readability & Replication (`src/multiplayer/RivalGhost.ts`)
- **Visual Silhouette:** Exact clone of Tuku, scaled up $3.5\%$, rendered in glowing cyan unlit shader (`diffuse: [0.24, 0.92, 1.0]`, `opacity: 0.38`).
- **Kinematics:** 100 ms interpolation buffer for 12 articulated rig joints (`RIVAL_JOINTS`). Full quaternion SLERP for joint rotations. Foot halo ring and screen-space tracking label maintain clarity.
- **Performance:** 1 draw call via `RivalGhostBatch`. `depthTest = false` ensures local runner and obstacles remain visible through ghost.

---

## 5. Ranked "Top 6 to Build Now"

These six targeted improvements address the highest-impact visual defects and framing gaps with minimal architectural risk:

### 1. Fix Catch Sequence Camera Clipping (C-02)
- **Problem:** Camera lens penetrates inside Lakhey's arm cloth during the celebratory catch sequence (`08-catch-b.png`).
- **Proposed Solution:** In `src/runner/PlayerController.ts:1916–1928`, increase `endCamX` from `currentX + 3.1` to `currentX + 4.2` and introduce an outward radial arc offset so the camera sweeps safely around Lakhey's outstretched arms and chāmara.
- **Verification Idea:** Capture camera sweep trajectory in headless test; assert camera-to-joint distance remains $> 0.8\text{ m}$ throughout progress $0.0 \to 1.0$.

### 2. Fix Danger Proximity Chase Framing (C-01)
- **Problem:** When Lakhey closes to 2.1 m, he occludes Tuku completely and gets cut off at the right screen bezel (`06-lakhey-close.png`).
- **Proposed Solution:** In `src/runner/PlayerController.ts:1649–1657`, when follow distance $< 3.2\text{ m}$, scale camera lateral follow weight from 0.35 up to 0.70 and raise camera $Y$ by $+0.5\text{ m}$. In `src/runner/GuardianController.ts:420`, clamp Lakhey's sway when close so Tuku remains framed in the lower-center thirds.
- **Verification Idea:** Run test with Lakhey at 2.1 m; assert screen-projected bounding boxes of Tuku and Lakhey both sit within $10\%\dots 90\%$ viewport bounds.

### 3. Restore Torana Milestone Hop Visibility (C-03)
- **Problem:** Lakhey's researched 3 hops at toranas occur while dropped 0.9 m and 40% opaque, remaining invisible below the screen edge.
- **Proposed Solution:** In `src/runner/GuardianController.ts:403–410`, when `this.hopTimer > 0`, lerp `visualYDrop` to 0 and `visualOpacity` to 1.0. This brings Lakhey up to full road level and full opacity for the 1.2 s celebration.
- **Verification Idea:** Trigger torana milestone; assert Lakhey's crown and chest are visible on screen ($Y > 0.9$) during the hop cycle.

### 4. Frame-Rate Independent Particle Spawns & Damping (C-04)
- **Problem:** `Math.random() < P` spawns $4\times$ more particles on 120 Hz displays than 30 Hz phones. Euler lerps in `updateCaught` change speed with dt.
- **Proposed Solution:** In `src/game/GameManager.ts:470, 492, 515, 544`, scale random spawn checks by dt ($P_{\text{frame}} = 1 - e^{-\lambda \Delta t}$) or use fixed-rate particle timers. In `PlayerController.ts:1857` and `GuardianController.ts:554, 558`, replace Euler lerps with exact $1 - e^{-k \Delta t}$.
- **Verification Idea:** Step 10 seconds of gameplay at 30 FPS, 60 FPS, and 120 FPS; assert total particle emissions match within $\pm 5\%$.

### 5. Fix Spectator Reaction Phase Jitter (C-10)
- **Problem:** Spectators jitter vertically as Tuku passes due to multiplying instantaneous dynamic rate by absolute time (`time * rate`).
- **Proposed Solution:** In `src/world/StreetArt.ts:126–142`, store an accumulated `phase` on each spectator struct and update it via `figure.phase += dt * rate`.
- **Verification Idea:** Evaluate spectator vertical trajectory over a sprint pass; assert $\Delta Y / \Delta t$ curve is continuous with no discontinuities.

### 6. Plug Rigid Limb Disconnect Gaps (C-05)
- **Problem:** Open triangular gaps appear at elbows and knees during slides and sprint recovery bends.
- **Proposed Solution:** In `src/runner/PlayerController.ts` procedural articulation (or GLB joint mesh origins), add spherical socket cap meshes or adjust joint pivot overlap offsets to cover open tube ends at angles beyond $60^\circ$.
- **Verification Idea:** Render side and three-quarter slide poses at $1280 \times 800$; assert no empty background pixels pass through the knee or elbow joints.

---

## 6. Summary of Audit Metrics

- **Findings Total:** 12 findings (2 P0, 6 P1, 4 P2).
- **Supervisor Hypotheses Confirmed:** 7 of 7 confirmed from source and photographic evidence (S1–S7).
- **Rig Performance:** 0 skinned mesh vertex evaluations (100% procedural transforms on rigid nodes).
- **Batching Health:** Dynamic batching functions correctly; zero mid-run batch rebuilds.

*Report compiled for Game Director review in accordance with `AGENTS.md` and `BRIEF_AUDIT.md`.*
