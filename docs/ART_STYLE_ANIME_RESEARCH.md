# Anime art style research (Jujutsu Kaisen–inspired look)

**Status:** research only, 2026-11-19. Nothing here is approved. The art-style change needs a Game Director decision (proposed D-020) before any ticket starts.

**Question from the owner:** can Lakhey Run look like the anime *Jujutsu Kaisen* (JJK), in its environment and characters?

**Short answer:** yes for the *style*: cel shading, ink outlines, dramatic light, anime-style effects. Other 3D games already do this, including on phones. We must not copy JJK's characters, designs, effects or images, and the dark, violent tone has to be adapted to the game's friendly festival framing (D-005).

Sources were collected from public web pages on 2026-11-19. Many are commentary, forum posts or tutorials, not studio documentation. Where a claim is weak, this doc says so. Images and videos linked here are **reference only** and must not be copied into the game (AGENTS.md asset rule).

---

## 1. What makes the JJK look

The owner's reference shows these ingredients. Critics describe them in different ways and disagree on details, so treat this as a working list, not facts from the studio (MAPPA).

| Ingredient | What viewers see | Source notes |
|---|---|---|
| Strong ink linework | Thick, confident outlines around characters; Season 2 uses thinner lines and flatter shading than Season 1 | Sportskeeda, Dexerto, leaked-preview report: commentary only |
| High contrast and colour as mood | Bright, high-contrast scenes; colour shifts per arc (blue summer tones, grey/blue fights, muted tones with bursts of colour) | Dexerto, Southwest Shadow: commentary |
| Flat colour blocks with hard shadows | Two-tone skin and cloth: lit or in shadow, with little in between | General anime technique; matches Guilty Gear's "lit or not" rule below |
| Limited animation saved for key moments | Held poses, then a burst of very fluid motion on big moments | Commentary describing MAPPA's approach as conserving detail for key moments |
| Impact frames | A hit shown as a 1–2 frame flash, often with inverted colours or black-and-white ink | No studio source found; widely recognised in anime. Dexerto reports the TV broadcast dimmed these flashes and the Blu-ray restored them |
| 2D effects on 3D shots | Hand-drawn-looking energy, sparks and speed lines over CGI camera moves | Commentary praising the CGI/2D blend |

**What we take for Lakhey Run:** bold lines, two-tone shading, dramatic rim light, colour-as-mood per biome, impact flashes, speed lines, held anticipation poses.
**What we leave out:** cursed-spirit horror, gore, black-and-red violence palette, any JJK character, technique or symbol.

---

## 2. Proof that anime-look 3D games work

These shipped games or films use the techniques we would need. Watching their trailers is the quickest way to judge "how it will look."

| Reference | Why it matters for us | Source |
|---|---|---|
| **Guilty Gear Xrd** (Arc System Works, 2014) and later Guilty Gear Strive | The best-known "3D that looks like 2D anime." The team tried vector art and high-res sprites, then chose cel-shaded 3D. GDC 2015 talk and slides are public | GDC Vault talk; Arc System Works pages; Game Developer article |
| **Hi-Fi Rush** (Tango Gameworks, 2023) | The whole game, characters *and* environment, is toon-shaded, running at 60 FPS at native resolution. GDC 2024 talk covers toon light, comic shader and face shadows | 80.lv write-up; GDC 2024 listing |
| **Genshin Impact / Zenless Zone Zero** (HoYoverse) | Anime-style 3D that runs on phones. ZZZ is a modern anime city, close to our "street at dusk" setting | Community shader recreations; ZZZ articles (no official tech docs found) |
| **Spider-Man: Into the Spider-Verse** (Sony, 2018) | 3D animated "on twos" (each pose held for 2 frames) so it feels hand-drawn | CG Spectrum, Bloop Animation, AWN |
| **three.js toon examples** (browser) | Proof that toon shading and outlines run in WebGL in a browser | three.js `webgl_materials_toon` example; three.js OutlineEffect docs |

**Honest limit:** JJK is hand-drawn 2D. A small 3D web runner cannot match a TV anime frame for frame. Cel-shaded 3D (Guilty Gear, Hi-Fi Rush) is the realistic target.

---

## 3. How the anime look is built: techniques

### 3.1 Toon lighting (cel shading)
- Replace smooth light falloff with **2–3 hard bands** (lit / shade / optional deep shade). A ramp texture or a `smoothstep` with a tiny width makes this tunable. three.js uses a 3-step gradient map for classic cel shading.
- Guilty Gear's lesson: the surface is "either lit, or not," so **small surface noise turns into ugly blotches**. Clean, smooth normals matter more than in normal 3D.
- Guilty Gear gives **each character its own light**, separate from the scene, so faces always read well. For us: keep a character key light independent of the biome lighting.
- The **MToon** standard (VRM avatars) is a good parameter checklist: lit colour, shade colour, shade shift, toony-ness (0 = smooth, 1 = hard), rim light, outline width.

### 3.2 Rim light
- A thin bright edge on the side away from the light. Common anime cue; strongly helps characters stand out against a busy street. Cheap: one extra term in the shader.

### 3.3 Ink outlines
Two main methods:

| Method | How it works | Good | Bad |
|---|---|---|---|
| **Inverted hull** (Arc System Works uses this in every 3D fighting game since Xrd) | Draw the mesh a second time, back faces only, pushed outward along normals, in black | Cheap per pixel; artist control of line width; works on WebGL | One extra draw per outlined object; misses some inner edges; needs smooth normals |
| **Post-process edge detection** | Find edges in depth/normal buffers after rendering | Catches all edges, fixed cost | Runs on every pixel; depth reads can be slow on mobile GPUs; can flicker; WebGL cannot read stencil |

Arc System Works' details for clean inverted-hull lines:
- **Vertex colour alpha = line width** (0 = no line, 0.5 = standard, 1 = double). Thin lines on hair and small details, thick on big shapes.
- **Vertex colour blue = push the hull away from the camera**, so only the outer contour shows.
- A **separate set of outline normals** (they stored it in the tangent slot) so hard edges don't break the line.
- **Scale width with camera distance and FOV** (`width ∝ distance × tan(FOV/2)`) so lines look the same thickness on screen.
- Set width near 0 in **valleys** (cloth folds, eyelids) to stop floating lines.

### 3.4 Clean shading on faces
- **Custom (edited) normals** smooth out the face so the cel shadow falls in simple shapes. Free Blender add-ons exist for this.
- **Face shadow threshold map (SDF):** a hand-painted texture that decides where the face shadow falls for each light angle, so the nose and cheek never get broken shadows. Genshin-style shaders use this; the shader needs the face's forward/right vectors.
- For our small, fast-moving characters, simpler options may be enough: a face that is always fully lit, or edited normals only.

### 3.5 Anime motion
- **Animating on twos:** hold each pose for 2 frames (≈12 poses/second), switching back to full rate for big moments. Spider-Verse does this. Gameplay movement must stay smooth; only the *character pose* updates stepped.
- **Held anticipation poses** before big actions (Lakhey's lunge, Tuku's jump).
- **Smear/stretch** on fast moves.

### 3.6 Screen effects
- **Speed lines:** radial lines from the screen centre (polar coordinates in a full-screen shader, or a textured quad). Many free shader examples exist (Godot Shaders, Unity projects) for reference.
- **Impact frame:** 1–2 frames of inverted or ink-only colour on a big moment. A manga-style "hit impact" post-process exists as a Godot reference.

### 3.7 Anime environments
- **Painted textures:** soft colour transitions, visible brush strokes, hand-painted detail over simple shapes. Trim sheets reuse one painted strip across all wood or brick parts of buildings.
- **Simple lighting, strong sky:** anime backgrounds rely on a dramatic sky gradient and big shapes, not small detail. Our T064 dusk sky is already a good base.
- Fog colour shifts per biome = "colour as mood" (JJK uses this per arc).

---

## 4. What this means for our code (PlayCanvas 2.23.2)

Checked in the local engine (`node_modules/playcanvas`, version 2.23.2) and our `src/`:

| Finding | Meaning |
|---|---|
| All our street and prop materials are `StandardMaterial` (≈30 in `src/world/RoadView.ts`, plus sky, obstacles, characters) | One shared "make this material toon" helper can convert everything without rewriting each model |
| The engine's diffuse light is a single shader chunk, `lightDiffuseLambertPS` (`max(dot(normal, -lightDir), 0.0)`) | Overriding that one chunk per material (via `material.getShaderChunks().set(...)`) with a hard band gives toon lighting to every light. This is the cheapest possible toon change |
| Shadow maps are already **off** for every light (`src/main.ts`) | Good for toon: no shadow-map cost and no soft shadows to fight. Shading bands come only from light direction |
| Engine has `OutlineRenderer` (`extras/renderers/outline-renderer.js`) | Made for selection highlights (glow-like edge in a separate pass), not anime ink lines. Probably not the right tool; an inverted hull is closer to the look |
| No built-in inverted-hull outline | Needs a small custom `ShaderMaterial`: front-face culling, push vertices along normals, flat black. Skinned characters need the skinning chunks included |
| Characters load from GLB: `tuku_refined_v03.glb`, `lakhey_blockout_v02.glb`, `pulu_kisi.glb` | A first test can apply toon + outline to the *current* models. Full anime faces would need new Blender work later |
| PlayCanvas forum toon examples are old (older `chunks` API) | Use them only as ideas; 2.x changed the chunk API. Test against 2.23.2 |
| The engine keeps separate GLSL (WebGL) and WGSL (WebGPU) chunk sets (`getShaderChunks(language)`) | If the game ever runs on WebGPU, the toon chunk needs a WGSL copy too; on WebGL only the GLSL one is needed |

### Phone cost (estimates, must be measured)

| Feature | Expected cost | Plan |
|---|---|---|
| Toon light bands + rim light | ~Free (a few shader instructions) | Everything |
| Inverted-hull outlines | +1 draw call per outlined mesh | Characters, Pulu Kisi, obstacles only; not every building |
| Post-process outline | Full-screen pass, depth reads | Avoid on phones |
| Speed lines / impact frame | One full-screen quad, only while active | Short bursts only |
| Painted textures | Same as current textures if sizes stay the same | Keep atlas sizes |

The start-up draw-call spike fixed in commit `58f4dca` means outline draws must be checked in the existing performance tests.

---

## 5. Rules we must keep

1. **Copyright.** An art style is generally not protected by copyright, but specific characters, designs and artwork are (Creative Commons; legal commentary; *Avatar: The Last Airbender* is the usual example of an anime-like style that copies no specific anime). So: no JJK characters (or look-alikes), no JJK techniques, symbols or logos, no traced frames. This is general guidance, not legal advice; ask an IP lawyer before any commercial release.
2. **Asset rule (AGENTS.md).** No online images, models or textures in the game without a verified licence. Every reference link here is for looking only.
3. **Tone (D-005).** Lakhey stays a friendly guardian. JJK-style drama is fine (bold poses, lighting, effects); horror and violence are not. The catch stays a playful scoop-up.
4. **Culture (D-017).** Lakhey's mask, mane and costume keep following `docs/CHARACTER_RESEARCH.md`. Anime styling changes *how it is drawn* (lines, shading), not *what it is* (no "cursed spirit" redesign).
5. **Locked outfit (D-018).** An anime Tuku keeps the locked v0.2 outfit; proportions and face can change only if the owner approves.

---

## 6. Ideas for a festival-anime look

- **"Festival dusk anime":** keep the warm saturated dusk (marigold, saffron, brick red) and add JJK-style contrast: deep purple-blue shade colour, bright rim light from lanterns.
- **Two-tone Lakhey:** red mask with a hard shade band and a white rim light; the mane drawn with thick outer lines and thin inner lines (vertex-colour widths).
- **Speed lines** when the speed tier rises and on near-misses (fits T045 near-miss juice).
- **Impact frame on the catch:** a 2-frame ink flash plus a freeze pose, then the friendly scoop-up and score. Dramatic but not violent.
- **Pulu Kisi charge:** radial speed lines from its lane plus a held "anticipation" frame before the charge, like an anime entrance.
- **Torana milestone:** a brief anime "title card" flash with the distance.
- **Newar painting link (to verify):** some sources describe heavier outlines in the Bhaktapur painting tradition and flat fills in paubha. That could make ink lines feel local, not borrowed. The sources are weak (commercial sites), so this needs better research before any claim is made in game text.

---

## 7. Proposed plan (each step needs owner approval; nothing started)

| Step | Proposed ticket | What it proves | Size |
|---|---|---|---|
| 1 | **T065 – Anime look spike** | Toon bands + rim light on all `StandardMaterial`s, inverted-hull outlines on Tuku, Lakhey, Pulu Kisi and obstacles, behind an on/off switch (URL flag). Before/after screenshots per biome, FPS on desktop and the owner's Android phone, draw-call count | Small: code only, no new art |
| 2 | T066 – Anime screen effects | Speed lines, impact frame on catch, Pulu Kisi anticipation frame; reduced-motion setting turns them off | Small–medium |
| 3 | T067 – Anime character pass (Blender) | Tuku and Lakhey re-modelled with anime proportions and faces, outline-width vertex colours, edited normals, optional face shadow map; stepped "on twos" animation option | Large: art |
| 4 | T068 – Painted environment pass | Hand-painted trim sheets and atlas for buildings and road; per-biome shade colours | Medium–large: art |

Step 1 is the "solid proof" step: it shows *our* game in the anime style with *our* models, on a real phone, before any big art spending.

## 8. Questions for the Game Director

1. Approve exploring an anime (cel-shaded) art direction as proposed D-020?
2. Mood: **warm festival anime** (recommended, fits D-005) or **dark JJK-like contrast**?
3. OK to start with the T065 spike (code only, existing models, switchable)?
4. Later: may Tuku's proportions and face change to an anime style while the D-018 outfit stays?
5. Speed lines and impact flashes: welcome, or too much on small phone screens?

---

## Sources

**JJK style commentary**
- Sportskeeda – JJK Season 2 art style debate: https://www.sportskeeda.com/anime/jujutsu-kaisen-season-2-s-latest-mahito-moment-fans-debating-new-art-style-really-different-better
- Sportskeeda – Season 2 leaked preview, new art style: https://sportskeeda.com/anime/jujutsu-kaisen-season-2-leaked-preview-fans-gushing-the-new-art-style
- Dexerto – Season 1 vs Season 2 art style: https://deploy-preview-623--dexerto-com.netlify.app/anime/jujutsu-kaisen-season-1-vs-season-2-which-has-a-better-art-style-2205595
- Southwest Shadow – Shibuya Incident review: https://southwestshadow.com/ae/jujutsu-kaisen-shibuya-incident-lives-up-to-high-anticipations
- Dexerto – Blu-ray undimmed Black Flash: https://dexerto.pages.dev/posts/jujutsu-kaisen-season-2-blu-rays-undimmed-black-flashes-are-absolutely-stunning
- An Analysis of the MAPPA Anime Style: https://eathealthy365.com/an-analysis-of-the-mappa-anime-style/

**Anime 3D game techniques**
- GDC Vault – Guilty Gear Xrd's Art Style: The X Factor Between 2D and 3D: https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The
- Arc System Works – GDC 2015 talk page: https://www.arcsystemworks.com/?p=812
- Motomura handout (PDF; server refused connection during research): https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf
- Arc System Works – Guilty Gear Toon Line Control Techniques (ENG): https://image.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng
- Game Developer – Guilty Gear Xrd art deconstructed at GDC 2015: https://gamedeveloper.com/art/see-i-guilty-gear-xrd-i-s-striking-2d-3d-art-deconstructed-at-gdc-2015
- 80.lv – The making of Hi-Fi Rush's 3D toon rendering style: https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style
- GDC Vault – 3D Toon Rendering in Hi-Fi RUSH: https://gdcvault.com/play/1034251/3D-Toon-Rendering-in-Hi
- Epic Games Japan – Stylized Rendering Insights from Japan (Unreal Fest 2023): https://www.docswell.com/s/EpicGamesJapan/5DEVPV-2023-12-01-082936
- Anime Shading Plus – Face shadow map workflow: https://erichu33.github.io/ASPDocs/en/articles/face-shadow-map-creation-and-baking-workflow.html
- NoiRC256 – URP Simple Genshin Shaders: https://github.com/NoiRC256/URPSimpleGenshinShaders
- Godot Shaders – Anime-style face shader: https://godotshaders.com/?p=12040
- VirtualCast wiki – What is MToon: https://wiki.virtualcast.jp/wiki/en/unity/shader/mtoonreference
- 80.lv – Custom normals add-on for Blender: https://80.lv/articles/achieve-clean-stylized-rendering-with-custom-normals-add-on-for-blender
- Blender manual – glTF 2.0 exporter: https://docs.blender.org/manual/sl/latest/addons/import_export/scene_gltf2.html

**Outlines and performance**
- Kodeco – Unreal Engine 4 Toon Outlines Tutorial: https://www.kodeco.com/92-unreal-engine-4-toon-outlines-tutorial
- Unreal forum – Ink outline for mobile: https://forums.unrealengine.com/t/ink-outline-for-mobile/63580
- Godot forum – Stencil outline on mobile GPUs: https://forum.godotengine.org/t/how-does-stencil-outline-work-and-is-it-efficient-on-mobile-gpus/133096
- Babylon.js forum – outline thread: https://forum.babylonjs.com/t/a-great-outline-thread-problem/58082
- three.js – OutlineEffect docs: https://threejs.org/docs/pages/OutlineEffect.html

**PlayCanvas**
- PlayCanvas – Shaders manual: https://developer.playcanvas.com/user-manual/graphics/shaders/
- PlayCanvas – Shader chunk migrations: https://developer.playcanvas.com/user-manual/graphics/shader-chunk-migrations/
- PlayCanvas forum – Toon shader for render component: https://forum.playcanvas.com/t/toon-shader-for-render-component/25198
- PlayCanvas forum – Object with outline: https://forum.playcanvas.com/t/object-with-outline/13091
- PlayCanvas forum – Full outlines as a post process: https://forum.playcanvas.com/t/how-to-render-full-outlines-as-a-post-process-tutorial/16956

**Motion and effects**
- CG Spectrum – How Spider-Verse got its look: https://www.cgspectrum.com/blog/spider-man-into-the-spider-verse-how-they-got-that-mind-blowing-look
- Bloop Animation – Spider-Verse: 2D or 3D?: https://www.bloopanimation.com/spiderman-into-the-spider-verse-2d-or-3d/
- AWN – Creating the stylized universe of Spider-Verse: https://www.awn.com/animationworld/creating-stylized-universe-sonys-spider-man-spider-verse
- Godot Shaders – Radial Speedlines: https://godotshaders.com/shader/radial-speedlines/
- Godot Shaders – Manga hit-impact post-process: https://godotshaders.com/?p=15932
- Mirza Beig – anime speed lines (Unity): https://github.com/mirzabeig/anime-speed-lines

**Environments**
- 80.lv – Ghibli-inspired 3D house: https://80.lv/articles/okino-s-residence-creating-a-studio-ghibli-inspired-3d-house
- 80.lv – Anime-style shaded city in Blender EEVEE: https://80.lv/articles/detailed-anime-style-shaded-city-in-blender-eevee
- 80.lv – Stylized fantasy town (trim sheets): https://80.lv/articles/making-a-stylized-fantasy-town-in-blender-substance-3d-unreal-engine

**Copyright**
- Creative Commons – The complex world of style, copyright and generative AI: https://creativecommons.org/2023/03/23/the-complex-world-of-style-copyright-and-generative-ai/
- Authors Alliance – Ghibli, copyright and style: https://authorsalliance.substack.com/p/ghibli-ghiblification-copyright-and
- OpenGameArt forum – Are animation styles protected by copyright?: https://opengameart.org/forumtopic/are-animation-styles-protected-by-copyright

**Newar painting (weak sources, verify before use)**
- Wikipedia – Paubha: https://Www.wikipedia.org/wiki/Paubha
- Enlightenment Thangka – Paubha style: https://enlightenmentthangka.com/blogs/thangka/paubha-painting-a-rare-art-form-of-nepal-that-is-different-from-tibetan-art
- Buddhistdoor – Contemporary Newar art movement: https://www.buddhistdoor.net/features/the-contemporary-newar-art-movement-of-the-kathmandu-valley/
