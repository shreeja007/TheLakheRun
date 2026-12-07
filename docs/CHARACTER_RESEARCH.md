# Character research notes (D-017)

Public sources behind the character designs. Collected on 2026-11-11 from web pages; sources are mostly encyclopedia, news and travel sites, not scholarly work, and accounts vary. The game is a stylized, playful interpretation: it does not claim to be an authentic reenactment, and no community has endorsed it. Photos found during research are reference only and are not copied into the game.

## Lakhey (Majipa Lakhey)

| Finding | How the game uses it | Sources |
|---|---|---|
| A ferocious red mask with bulging eyes and protruding fangs (described as "sabre-toothed") | Red mask with big round eyes and long upward fangs; the face reads at phone size from the front (intro and catch) | Wikipedia "Lakhey"; Google Arts & Culture story; The Wonder Nepal |
| A mane of red, white or black hair made from yak tails, brushed and fitted to the mask | Long layered strands that fall over the shoulders and back, instead of a single ball; red outer layer with darker layers underneath | Wikipedia "Lakhey"; Google Arts & Culture story |
| Brightly colored batik cloth attached to the arms | Striped cloth panels hanging from both arms that swing during the stride | Google Arts & Culture story |
| Very heavy costume (mask and costume up to about 50 kg; about 24 m of cloth), yet danced "easily and gracefully" | Big, layered silhouette; a heavy-but-springy stride | Wikipedia "Majipa Lakhey" |
| Wild, crouching, unpredictable movements to thumping music (dhime drum and bhusya cymbals); jumps three times at major crossroads | Crouched stride with side-to-side sway; three hops when Tuku passes a torana milestone | Wikipedia "Lakhey"; Google Arts & Culture story; Shanker Hotel blog |
| Regarded as a protector of children; a boy dressed as Jhyalincha teases the Lakhey into chasing him and always slips away, which helps children lose their fear | Fits the game's existing friendly chase and tease dare. The catch is a playful scoop-up, not an attack. Tuku stays an original character, not Jhyalincha | Wikipedia "Majipa Lakhey"; Google Arts & Culture story; Wikipedia "Lakhey" |

## Pulu Kisi

| Finding | How the game uses it | Sources |
|---|---|---|
| The white elephant (Airavata) of Indra; performed by two people in an elephant costume | White elephant with a gentle face | Nepal Traveller; Shanker Hotel blog; Republica |
| It runs through the old city searching for its master Indra, with "sudden turns, forceful charges, and restless swaying"; onlookers are warned to give it space | A rare charge down one lane with frantic, searching head swings, and a bell that warns of its approach (D-019) | Nepal Traveller; Shanker Hotel blog |

## Tuku

Tuku remains an original contemporary Kathmandu character (D-006, D-018). The improvements are animation and expression only (glancing back at Lakhey, a grin after a near miss, an edge stumble). No research claims are attached to Tuku.

## Spectators

Reported crowds surge closer as performers pass. Background spectators may react (cheer, raise arms) as Tuku runs past; no specific costumes or ritual gestures are copied.

## Places: Swayambhu and Sagarmatha

Public research accessed 2026-12-07 (D-017, D-023). The two landmarks appear in a stylized, playful game landscape. The sources describe the places and their customs. The keep/change recommendations are design inferences from that research.

### Swayambhu (Swayambhunath)

- Swayambhunath is a hilltop Buddhist stupa west of central Kathmandu in the Kathmandu Valley. Swayambhu is one of the monument groups in UNESCO’s Kathmandu Valley World Heritage property. The stupa is an important Newar Buddhist ritual center, and both Buddhists and Hindus visit the complex, which includes shrines to deities of both traditions. [S1, S2, S3]
- A pair of painted eyes faces out from each of the four sides of the harmika, the gilded block above the dome. The eyes are commonly read as the Buddha’s wise, compassionate gaze. The Rubin Museum’s study of Swayambhu also records a ritual association with the sun and moon. It traces the nose-like curl to the Buddha’s *urna* (a tuft of hair between the brows) and the light it emits. [S2]
- Devotees walk clockwise around the stupa, often turning prayer wheels. Strings of prayer flags are documented descending from the spire. Tibetan prayer flags carry a devotional meaning, with the wind understood to spread the blessings of the prayers. Keeping the monument and its flags off the collision course respects that setting. If circumambulation ever appears in a scene, depict it clockwise. [S2, S4, S5, S6]

### Sagarmatha (Mount Everest)

- Sagarmatha is the Nepali name for Mount Everest, the highest mountain above sea level. Chomolungma is its Tibetan name. The summit lies on the Nepal–China border. On the Nepal side the mountain is part of Sagarmatha National Park, established in 1976 and inscribed as a UNESCO natural World Heritage property in 1979. [E1, E2, E3]
- The park includes glaciated Himalayan terrain and other peaks such as Nuptse and Lhotse. Everest holds sacred significance for Sherpa communities, and Nepal’s park management plan describes the wider Khumbu landscape as a sacred homeland. A distant vista fits that context. Avoid turning the mountain into a target or framing a future callout around conquest. [E1, E3, E4, E5]

### In-game depiction and recommendations

Code references are to `src/world/RoadView.ts` unless otherwise indicated. Both landmarks are scenery rendered outside the playable obstacle system. The source review found no player-visible text naming either place. The location banner uses the biome names `Himalayan Temple Hill` and `River Causeway` (`RoadView.ts:1982–2013`, `src/game/GameManager.ts:1847–1849`, `src/ui/RunFeedback.ts:56–69`).

| In-game element | Keep / change | Reason |
|---|---|---|
| Swayambhu hilltop stupa (`1512–1515`, `1671–1732`). On open-hill tile 12, a raised platform and steps sit left of the road, with a cream dome, gilded harmika, and a simplified gold spire of four cylinders and a cone. | **Keep** off the running lanes as a landmark. | The dome, harmika and rising spire echo the documented form. Background placement keeps a place of worship and clockwise pilgrimage clear of crash mechanics. [S2, S3, S4] |
| Painted eyes (`390`, `1708–1714`, `2734–2804`). A procedural texture with paired eyes, a brow mark and a curl is assigned to the harmika box. | **Keep** the motif. **Change** the numeral explanation in the source comments if this asset is next revised. Describe a nose-like curl associated with the *urna* and its light. | The painted pairs belong on all four outward faces. The Rubin Museum supports the curl description. The current comments call it a Nepali “1”. [S2] |
| Swayambhu prayer flags (`331–345`, `1734–1748`). Four inclined, solid-colored strips fan out high around the spire and are merged into the stupa scenery. | **Keep** the elevated flag detail as scenery. | References show strings of flags descending from the spire. The code’s strips are a simplified representation of devotional flags. [S2, S5, S6] |
| Sagarmatha summit, snow and side ridges (`184`, `2867–2901`). Cones form foothills, a central rock massif and snowcap, a spur, and flanking ridges named Nuptse and Lhotse in code. | **Keep** the stylized skyline. | The sources describe a glaciated high-mountain landscape and document the neighboring peaks. Treat the silhouette as a visual reference. [E1, E4, E5] |
| Sagarmatha horizon placement (`2069–2089`). Enabled over the river and open hill, hidden in Durbar and the cave, and positioned 115 world units ahead of the player. | **Keep** as a non-interactive vista. | A distant view suits a mountain and landscape with sacred significance for Sherpa communities. [E3, E4] |
| Player-facing biome labels (`1999–2011`, `src/ui/RunFeedback.ts:56–69`). | **Keep** the existing labels. | The game combines scenery from different regions. The generic labels avoid identifying the route as the Kathmandu Valley monument or the protected park. [S1, E1, E2] |

**Noted, out of scope:** River Causeway stone chaityas (`1080–1117`) and far-bank shrine pavilion (`1122–1169`), cave shrine alcoves and chaityas (`1636–1664`), pagoda temple silhouettes (`731–732`, `809–865`, `2388–2448`, `2687–2732`), and the torana gateway with a temple bell (`1752–1864`). The separate `Prayer Flag Gale` hazard is outside this review of the Swayambhu flag strips.

## Sources

- Wikipedia, "Lakhey": https://en.wikipedia.org/wiki/Lakhey
- Wikipedia, "Majipa Lakhey": https://en.wikipedia.org/wiki/Majipa_Lakhey
- Google Arts & Culture, "Infamous but Captivating Lakhe Dance of Nepal": https://artsandculture.google.com/story/7wVxVo4jDR4cLA
- The Himalayan Times, "Day of reverence of Majipa Lakhey": https://thehimalayantimes.com/kathmandu/day-of-reverence-of-the-majipa-lakhey-the-protector-of-the-children
- Kathmandu Post, "I will treasure my time as the Lakhey": https://kathmandupost.com/visual-stories/2021/10/02/i-will-treasure-my-time-as-the-lakhey-while-i-can
- The Wonder Nepal, "Majipa Lakhey Naach": https://www.thewondernepal.com/articles/majipa-lakhey-naach-the-dance-of-the-masked-demon-kathmandus-living-heritage-on-the-brink
- Shanker Hotel blog, "Legend of Majipa Lakhey": https://www.shankerhotel.com.np/blog/legend-of-majipa-lakhey
- Nepal Traveller, "Pulukisi: The Elephant That Still Searches Through Kathmandu's Streets": https://nepaltraveller.com/sidetrack/pulukisi-the-elephant-that-still-searches-through-kathmandus-streets
- Shanker Hotel blog, "Elements of Indra Jatra part II": https://www.shankerhotel.com.np/blog/2021/9/25/elements-of-indra-jatra-part-ii
- Republica, "Pulu Kishi, Lord Indra's vehicle on earth": https://myrepublica.nagariknetwork.com/news/pulu-kishi-lord-indras-vehicle-on-earth
- S1 · UNESCO World Heritage Centre, “Kathmandu Valley” (accessed 2026-12-07) — https://whc.unesco.org/en/list/121
- S2 · Alexander von Rospatt, Rubin Museum of Himalayan Art, “The Svayambhu Chaitya of Kathmandu” (accessed 2026-12-07) — https://rubinmuseum.org/projecthimalayanart/essays/the-svayambhu-chaitya-of-kathmandu/
- S3 · Nepal Tourism Board, “Swayambhunath Stupa” (accessed 2026-12-07) — https://ntb.gov.np/en/swayambhunath
- S4 · The Kathmandu Post, “The Swayambhupurana: Restoring the Shantipur murals” (accessed 2026-12-07) — https://kathmandupost.com/art-entertainment/2017/08/06/the-swayambhupurana-restoring-the-shantipur-murals
- S5 · Nepal Tourism Board, *World Heritage Sites of Nepal*, Swayambhunath entry (accessed 2026-12-07) — https://trade.ntb.gov.np/wp-content/uploads/2023/04/world-heritage-sites-booklet.pdf#page=15
- S6 · Rubin Museum of Himalayan Art, “Written on the Wind” (accessed 2026-12-07) — https://rubinmuseum.org/exhibitions/written-on-the-wind/
- E1 · UNESCO World Heritage Centre, “Sagarmatha National Park” (accessed 2026-12-07) — https://whc.unesco.org/en/list/120/
- E2 · National Geographic Society, “Mount Everest” (accessed 2026-12-07) — https://education.nationalgeographic.org/resource/mount-everest/
- E3 · National Geographic Society, “Trash and Overcrowding at the Top of the World” (accessed 2026-12-07) — https://education.nationalgeographic.org/resource/trash-and-overcrowding-top-world/
- E4 · Government of Nepal, *Management Plan for Sagarmatha National Park and its Buffer Zone 2016–2020* (accessed 2026-12-07) — https://www.snp.gov.np/uploads/download/1597001947.pdf
- E5 · The Himalayan Journal, “Nuptse,” vol. 23 (accessed 2026-12-07) — https://himalayanclub.org/hj/23/1/nuptse/
