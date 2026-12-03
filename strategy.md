# Strategy for Lakhey Run

## 1. Project Orientation

### 2-Sentence Summary
Lakhey Run is a code-first, stylized 3D browser endless runner and local two-player escape race game built with PlayCanvas, Vite, and WebSockets, inspired by the living atmosphere and Newar traditions of Kathmandu's Indra Jatra festival [Section 2, 4]. It serves casual mobile and desktop web gamers seeking instant, culturally rich action without app installation, operating within the hyper-casual web gaming and cultural edutainment software market [Section 2, 3, 8].

### Market Category
Casual Browser 3D Gaming / Web-First Hyper-Casual Runner / Cultural Indie Digital IP.

### Relevant Leadership Team
- **Chief Executive Officer (CEO) / Product Owner:** Directs commercial vision, publishing strategy (owned-site vs. web gaming portals), business model transition from zero monetization to revenue generation, and publisher/sponsorship negotiations [Section 2, 8].
- **Chief Technology Officer (CTO):** Directs client-side PlayCanvas WebGL performance, PWA offline reliability, multiplayer WebSocket architecture, portal SDK integrations, and backend hosting infrastructure [Section 4, 5, 6].
- **Game Director / Head of Product:** Directs game design, difficulty curves, obstacle readability, progression systems, power-up balance, and the 1,120m Escape Race competitive loop [Section 4, 5].
- **Head of Growth & Community:** Directs player acquisition channels across domestic Nepali social media, diaspora cultural groups, and casual web game portal communities [Section 3, 8].
- **Head of Cultural Integrity & Legal Compliance:** Directs formal consultation with Kathmandu Valley Newar cultural custodians (e.g. Majipa Lakhey guthis), verifies visual and narrative folklore authenticity, audits asset copyright provenance, and ensures adherence to local and international gaming standards [Section 3, 10.2].
- **Head of Finance & Monetization:** Directs ad network mediation (Google H5 Games Ads), portal revenue-share contracts (CrazyGames, Poki), Nepal-compliant international payout remittance (wire transfer via AdSense / Tipalti), and cost accounting [Section 8].

---

## 2. Evidence From `proj_description.md`

### Named Features
- **3-Lane Endless Runner Loop:** 1.8m lane width, spring-damper lateral interpolation (0.16s), variable jump arc, low-profile slide, and edge-bump stumble penalties [Section 4, 5.1].
- **Nine Themed Obstacles:** `LOW_BARRIER`, `HIGH_CRATE`, `OVERHEAD_BEAM`, `PULU_KISI_CROSSING`, `ROLLING_MATKA`, `SLIDING_GATE`, `GHAT_STEPS`, `BRIDGE_ROPE`, and `PRAYER_FLAG_GALE` [Section 5.1].
- **Dynamic Guardian Chase & Friendly Catch:** Lakhey pursuing at 4.5m baseline; stumbles trigger `surgeCloser()`; proximity catch sequence (< 1.2m) hoists Tuku aloft with nonviolent guardian pride [Section 2, 5.1].
- **Tease Risk/Reward Dare:** 4-second risk state bringing Lakhey 2.6m closer; clearing a hazard cleanly unlocks a 3.5-second Speed Burst (25.0 m/s) and pushes Lakhey back 4.0m [Section 2, 5.1].
- **Traditional Blessings (Power-Ups):** Sel Roti Prasad Shield (1-hit crash absorption with 1.2s grace) and Samay Baji Offering (+3.2m lead, 2.8s pacification) [Section 5.1].
- **Atmospheric Festival Biomes:** 4 interpolated biomes: Durbar Evening, Market Alley, Riverside Ghat, and Festival Night [Section 5.1].
- **Multiplayer Friend Race:** 2-player private rooms (6-character code), synchronized 4-second countdown, live translucent cyan rival ghost (`RivalGhost.ts`), 1,120m course to a 3D Torana Victory Gate, and 50ms photo-finish tie detection [Section 4, 5.2].
- **Procedural Web Audio Engine:** Zero external audio downloads; procedural synthesis of Dhimay drums, Bhusyah cymbals, Basuri flute, and Ghungroo running bells [Section 5.3].
- **Progressive Web App (PWA):** Atomic offline cache snapshot (31 files, 6.9 MB total transfer footprint) with local storage fallback [Section 5.4, 7].

### User Types
- **Casual Web Player (Mobile / Desktop):** Plays unauthenticated in-browser sessions via direct URL [Section 3].
- **Private Room Competitors:** Two friends playing synchronously over local Wi-Fi / direct IP [Section 5.2].

### Technical Architecture & Integrations
- Standalone PlayCanvas Engine (`playcanvas` ^2.23.2), Vite 6.4.5, Node.js WebSocket library `ws` 8.22.1 [Section 4, 6].
- Client-side browser execution, WebGL rendering clamped to `maxPixelRatio = 1.75` [Section 4, 11].
- No current external database, analytics SDK, ad network, or payment gateway integrated [Section 6, 8].

### Constraints & Missing Critical Information
- **Zero Live Revenue / Monetization:** No ad SDKs, paywalls, or in-app purchases exist in the code [Section 8].
- **Hosting Disconnect:** The game is live on Vercel (<https://thelakherun.vercel.app/>), but Vercel's serverless architecture cannot support the persistent WebSocket server, forcing the "Race a friend" button to remain hidden in production [Section 5.2, 10.1].
- **Unperformed Cultural Sign-Off:** Depictions of sacred festival masks and chariots lack documented review by Newar cultural custodians [Section 10.2].
- **Lack of Analytics:** Zero tracking of daily active users, session length, retention, or bounce rates [Section 3, 6].

---

## 3. SWOT Analysis

### Strengths
- **Instant, Frictionless Accessibility:** Zero install, fast cold load (< 1s), and lightweight footprint (~6.9 MB total) enable immediate play on mobile or desktop browsers [Section 5.4, 7].
- **Authentic, Differentiated Cultural Identity:** Highly distinctive Newar art direction, Durbar architecture, and procedural Dhimay percussion stand out dramatically in a sea of generic hyper-casual clones [Section 2, 5.1, 5.3].
- **Extremely Tight Core Loop & Snappy Retry:** 0.40-second instant restart eliminates post-failure friction, creating high natural replayability [Section 5.1].
- **Zero Third-Party Licensing Overhead:** 100% procedural audio synthesis and in-house procedural 3D art generators eliminate ongoing music royalties or external license fees [Section 5.3, 6].
- **Robust Offline PWA Resilience:** Full standalone playability without server dependence guarantees reliable performance in low-connectivity environments [Section 5.4, 11].

### Weaknesses
- **Zero Monetization Infrastructure:** Currently burning 100% of player attention without capturing a single cent of commercial value [Section 8].
- **Zero Behavioral Telemetry:** The absence of analytics (Google Analytics, PostHog, or custom event tracking) leaves leadership blind to actual retention, drop-off points, and session lengths [Section 3, 6].
- **Fragmented Multiplayer Deployment:** The headline two-player Friend Race is inaccessible to public players on the live Vercel site due to missing persistent WebSocket infrastructure [Section 5.2, 10.1].
- **Unverified Cultural Approvals:** Lack of documented formal blessing from Kathmandu guthi custodians leaves the project vulnerable to public accusations of cultural commodification [Section 10.2].
- **Untested Physical iOS Performance:** Relies on emulated Chromium tests; physical iPhone Safari Web Audio gesture handling and WebGL context limits remain uncertified [Section 10.3].

### Opportunities
- **Global Web Casual Portals (Poki / CrazyGames):** Submitting to curated web portals provides access to 50M+ monthly active casual gamers with turnkey ad monetization [Section 8].
- **Diaspora & Festival Community Virality:** Capitalizing on the annual Indra Jatra festival window and Nepali diaspora communities across the US, UK, Australia, and Middle East for zero-CAC organic distribution [Section 3, 8].
- **Corporate Cultural Sponsorship:** Partnering with prominent Nepali brands (telecom providers like Ncell/NTC, digital wallets like eSewa/Khalti, or Nepal Tourism Board) for branded seasonal events or landing page sponsorships [Section 8].
- **Expansion to Public Multiplayer Matchmaking:** Upgrading the WebSocket server from private LAN codes to global public matchmaking and leaderboards to dramatically increase session length and organic competition [Section 5.2, 10.1].

### Threats
- **Payment Remittance Friction in Nepal:** Lack of direct domestic Stripe support requires reliance on AdSense international bank wire transfers or third-party payout processors (Tipalti), subject to high FX conversion fees and banking delays [Section 8].
- **Community Cultural Sensitivity Backlash:** Traditionalist criticism if commercial ads appear alongside sacred cultural iconography (e.g. Kumari Rath, sacred masks) [Section 10.2].
- **Portal Rejection or Exclusivity Lock-in:** Poki's standard 5-year web exclusivity requirement would permanently block owned-domain hosting or alternative portal monetization [Section 8].
- **Ad Blocker Penetration on Web:** High desktop/mobile ad-blocker usage (often 30–40% in tech-savvy markets) eroding potential display ad revenue [Section 8].

### Biggest 12-Month Kill Risk
**Deploying commercial interstitial ads across the game without prior cultural sign-off or ad-placement sensitivity, triggering community backlash from Newar cultural custodians that destroys the game's reputation before platform distribution scale is achieved.**

---

## 4. Business Model Critique

### Current Revenue Model
**Confirmed from repository: Exactly non-existent ($0.00).** The game currently operates as a 100% free, unmonetized demonstration. There are zero ad placements, no in-app store, no subscription tiers, and no donation links [Section 8].

### Recommended Revenue Model
A **Dual-Track Web Monetization Model**:
1. **Track A (Global Casual Web Portals — CrazyGames / Poki):** Integrate portal SDKs for non-intrusive rewarded ads (e.g. "Watch ad to revive once via Sel Roti Shield" or "Double collected brass coins") and natural break interstitials between runs (frequency capped at at most once every 3–4 runs).
2. **Track B (Owned Domain — thelakherun.com):** Integrate Google H5 Games Ads / AdSense with strict placement constraints:
   - High-impact rewarded video ads for an optional run continue.
   - Restrained post-run interstitial ads (minimum 90 seconds between ad breaks; never interrupt live running).
   - Dedicated non-intrusive banner sponsorship space on the Home Screen for domestic brand partners.

### Pricing
*(All figures labeled as **TEST ASSUMPTIONS** based on T028 scenario research [Section 8])*
- **Consumer Entry Price:** Free-to-Play ($0.00). Web casual runner conversion drops by >98% if gated behind an upfront paywall.
- **Estimated Net Creator eCPM (Test Assumption):**
  - Nepal Domestic Traffic: **$0.40 – $0.80 net eCPM**.
  - Nepali Diaspora & Global Traffic (Tier 1: US, UK, EU): **$2.50 – $4.50 net eCPM**.
  - Blended Target eCPM: **$1.80 net eCPM**.
- **Ad Frequency (Test Assumption):** 1.5 paid impressions per session; average 2.2 sessions per daily active user (DAU).
- **Target Commercial Milestone (Test Assumption):** $1,000 / month gross revenue requires approximately **8,500 Daily Active Users (DAU)** at $1.80 blended eCPM.
  - *Data to validate/reject:* First 30 days of Google H5 Ads / CrazyGames pilot reporting actual impressions, fill rates, and country-level eCPMs.

### Fastest Path to First Revenue
**Submit the existing production build to the CrazyGames Developer Portal under their non-exclusive "Basic Launch" tier within 30 days.**
- *Reasoning:* CrazyGames accepts non-exclusive submissions, handles global hosting, provides turnkey SDK integration for midroll/rewarded ads, and automatically routes payouts via Tipalti once earnings exceed €100 [Section 8]. This bypasses the need for custom ad server agreements, domestic merchant banking setup, or self-funded user acquisition.

---

## 5. Go-To-Market Strategy

### First Customer
**"The Nostalgic Diaspora Gamer"**: A 18–35 year old Nepali living in the US, UK, Canada, or Australia who owns a smartphone, engages with Nepali culture on TikTok/Instagram/Facebook, misses festival celebrations back home, and shares relatable indie cultural content within diaspora social circles.
- *Why first:* High affinity for the theme, zero acquisition cost via organic diaspora sharing, and resides in high-eCPM advertising markets ($2.50+ eCPM) that subsidize platform hosting and development costs.

### Supply-Side vs. Demand-Side Priority
**Demand-Side (Player Liquidity) Priority.**
- As a casual browser game, content supply is fixed (the single-player runner and local race loop). Success depends entirely on driving rapid, low-friction user demand and high replay session density [Section 2, 5.1].

### Acquisition Channels

| Channel | Target Audience | Core Message | Call to Action | Project Fit |
|---|---|---|---|---|
| **Organic TikTok & Instagram Reels Gameplay Clips** | Nepali youth & global indie game enthusiasts | "Can you escape the Lakhey? Kathmandu's fastest festival runner playable right in your browser!" | "Tap link in bio to play instantly — no download needed!" | Highlights visual juice: 3D Durbar street, Lakhey surge, marigold petal bursts, and procedural Dhimay drums [Section 5.1, 5.3]. |
| **Diaspora Facebook & Reddit Communities (r/Nepal, Nepali Student Assns)** | Nepali diaspora living abroad | "A tribute to Indra Jatra: play Lakhey Run with your friends over Wi-Fi." | "Play directly in your mobile browser at thelakherun.vercel.app" | Taps into cultural nostalgia; drives high-value Tier-1 ad impressions [Section 8]. |
| **Web Gaming Portals (CrazyGames Basic Launch)** | Global casual gamers searching for 3D runners | "Fast-paced 3D urban obstacle chase with dynamic guardian surges." | "Click to Play Instantly" | Bypasses local marketing; instantly surfaces the game to millions of active desktop/mobile web players [Section 8]. |
| **Local Kathmandu Tech & Culture Press / Influencers** | Tech-savvy urban youth in Kathmandu | "Nepal's first 3D browser runner celebrating Indra Jatra folklore without app store friction." | "Share your best distance with friends" | Builds local civic pride and authentic grassroots credibility ahead of festival season [Section 3]. |

---

## 6. Execution Roadmap

### Phase 1: NOW (0–30 Days) — Commercial Readiness & Cultural Protection
- **Goal:** Transform the repository from an unmonetized technical demo into a culturally certified, analytics-instrumented commercial candidate.
- **Required Actions:**
  1. Convene formal cultural review with 2 knowledgeable Newar tradition custodians (Majipa Lakhey guthi members); document feedback in `docs/10_DECISIONS.md` [Section 10.2].
  2. Integrate privacy-compliant client analytics (Plausible or Google Analytics 4) tracking session length, distance milestones, retry counts, and Tease usage [Section 3, 6].
  3. Deploy persistent WebSocket server on a dedicated low-cost VPS (e.g. Railway, Render, or DigitalOcean $6/mo droplet) with SSL reverse proxy, unlocking the Friend Race button for public players [Section 5.2, 10.1].
  4. Conduct physical device testing across 3 physical Android phones and 2 iPhones (Safari Web Audio, touch response, context loss) [Section 10.3].
  5. Apply for CrazyGames Developer Portal account and verify Tipalti payout eligibility for Nepal [Section 8].
- **Owner:** CEO (Cultural review & CrazyGames) / CTO (Analytics & WebSocket VPS).
- **Measurable Milestone:** Cultural sign-off logged in decisions; persistent WebSocket server running with Friend Race active in production; 100% test pass on physical iPhone.
- **What NOT to Build Yet:** No in-app cosmetics shop, no complex user account database, no native app store wrappers.

### Phase 2: NEXT (30–90 Days) — Monetization Pilot & First Revenue
- **Goal:** Earn the first $100 in verified ad revenue and validate core retention metrics.
- **Required Actions:**
  1. Integrate CrazyGames HTML5 SDK (interstitial between every 3rd run; rewarded ad to activate Sel Roti shield on crash) [Section 8].
  2. Launch non-exclusive CrazyGames Basic Launch pilot; monitor 7–21 day evaluation metrics (target: > 60% 1-minute retention, > 8-minute average session) [Section 8].
  3. Integrate Google H5 Games Ads on the owned domain (<https://thelakherun.vercel.app/> or custom domain) with strict interstitial rate limiting [Section 8].
  4. Launch diaspora social media acquisition campaign across Instagram/TikTok using short gameplay clips [Section 5].
- **Owner:** Finance & Monetization (Ad mediation) / Growth (Social acquisition).
- **Measurable Milestone:** First $100 earned and verified in publisher dashboard; average daily sessions > 2.0 per user; Day-1 retention > 15%.
- **What This Phase Unlocks:** Empirical eCPM data by country, proof of payout pipeline into Nepal bank account, and commercial leverage for sponsor negotiations.

### Phase 3: LATER (90+ Days) — Scale, Multiplayer Matchmaking & Sponsorships
- **Goal:** Scale to $1,000+/month recurring gross revenue via domestic brand sponsorships and global multiplayer matchmaking.
- **Required Actions:**
  1. Upgrade Friend Race from private room codes to an open public queue / global daily leaderboard with anti-cheat validation [Section 5.2, 10.1].
  2. Pitch customized seasonal festival sponsorships to Nepali corporate brands (eSewa, Khalti, Ncell) featuring branded Torana banners and home screen supporter credits [Section 8].
  3. Evaluate Poki publishing offer if CrazyGames metrics prove strong; weigh exclusivity trade-offs against owned-domain reach [Section 8].
  4. Explore seasonal festival event modes (e.g. Indra Jatra festival week live challenge) [Section 5.1].
- **Owner:** CEO (Sponsorship contracts) / CTO (Public matchmaking & anti-cheat).
- **Measurable Milestone:** Reaching 8,500+ average DAU; securing at least one $1,500 seasonal brand sponsorship; achieving positive monthly cash flow after server costs.
- **Scaling Logic:** Once unit economics (ad revenue per user > hosting/server cost per user) are proven, reinvest 40% of ad proceeds into creator-driven social acquisition.

---

## 7. Roles Per Phase

| Leadership Role | Phase 1: NOW (0–30 Days) | Phase 2: NEXT (30–90 Days) | Phase 3: LATER (90+ Days) |
|---|---|---|---|
| **CEO / Product Owner** | Lead cultural custodian review; secure legal asset sign-offs | Manage portal publishing relationship; evaluate contract terms | Negotiate corporate festival sponsorships |
| **CTO** | Deploy WebSocket race server to public VPS; integrate analytics | Integrate CrazyGames SDK & Google H5 Ads; monitor latency | Build public matchmaking queue and anti-cheat |
| **Game Director** | Tune difficulty curve from physical device feedback | Balance rewarded ad revive mechanics to preserve fairness | Design seasonal festival events and leaderboard rewards |
| **Head of Growth** | Prepare gameplay video creative assets for social launch | Run organic TikTok/Instagram and diaspora distribution | Manage influencer partnerships and community tournaments |
| **Head of Cultural Integrity** | Document Newar guthi consultation and resolve depiction feedback | Monitor player reviews for cultural concerns | Audit seasonal festival updates and sponsor assets |
| **Head of Finance** | Set up Tipalti and AdSense banking channels for Nepal wire transfer | Reconcile first ad revenue reports; monitor eCPMs | Manage revenue-share disbursements and tax compliance |

### Decision Governance
- **Decisions Requiring Full-Team Agreement:** Cultural portrayal changes, signing publisher exclusivity contracts (e.g. Poki 5-year lock-in), introducing pay-to-win mechanics.
- **Decisions One Person Can Own and Ship Alone:** CTO: server hosting provider selection and shader performance tweaks; Game Director: obstacle spawn distance tuning; Head of Growth: social media ad creative variations.
- **Decisions That Should Be Delayed:** Building player account registration systems, converting the game into a native iOS/Android binary, implementing blockchain or NFT features.

---

## 8. Department Conflicts and Decisions

### Conflict 1: Interstitial Ad Frequency vs. Player Retention
- **Head of Finance Position:** Trigger a fullscreen interstitial ad after every single run to maximize ad impressions and accelerate first revenue.
- **Game Director Position:** Post-run retries take only 0.4 seconds; inserting ads after every run will instantly kill player flow, cause massive rage-quits, and destroy Day-1 retention.
- **Risk:** Rapid churn of the first audience cohort before viral sharing takes hold.
- **Final Decision:** **Cap interstitial ads to at most once every four runs or a minimum of 120 seconds between ads.** Offer optional rewarded ads for a single run revive (Sel Roti shield) to let players choose ad engagement.
- **Reason:** Long-term player lifetime value (LTV) and word-of-mouth growth heavily outweigh short-term pennies from aggressive interstitial spamming.

### Conflict 2: Web Exclusivity (Poki) vs. Multi-Platform Owned Domain
- **Head of Growth Position:** Accept an exclusive partnership with Poki to guarantee massive day-one player volume and immediate platform promotion.
- **CEO / Cultural Integrity Position:** An exclusive deal prohibits hosting the game on Nepali community domains, festival microsites, or partner portals, stripping local ownership of the cultural product.
- **Risk:** Signing away distribution rights for 5 years without knowing if Poki's algorithm will feature the game.
- **Final Decision:** **Launch first on non-exclusive terms (CrazyGames Basic Launch + owned site). Only negotiate exclusivity if a platform guarantees minimum revenue and contractual promotional guarantees.**
- **Reason:** Preserves independence, allows local cultural distribution, and tests actual market performance before surrendering rights.

### Conflict 3: WebSocket Server Hosting Cost vs. Pure Static Hosting
- **Head of Finance Position:** Keep the game on free Vercel static hosting and permanently disable multiplayer to eliminate ongoing server hosting costs.
- **CTO Position:** Friend Race is the game's greatest viral retention hook and social differentiator; running a lightweight Node.js WebSocket instance costs less than $10/month.
- **Risk:** Subsidizing server costs indefinitely without player revenue to cover them.
- **Final Decision:** **Deploy the race server on a low-cost $5–$7/month VPS (e.g. Render / DigitalOcean) for 60 days. If multiplayer accounts for > 20% of sessions, retain it; otherwise, pause.**
- **Reason:** The minimal infrastructure cost is justified as an R&D experiment to test whether multiplayer drives viral user acquisition.

---

## 9. What Will Kill This Project

### Failure Mode 1: Public Cultural Backlash Over Unapproved Commercialization
- **Why It Happens:** Publishing the game on global portals with aggressive ads alongside sacred Newar festival symbols without prior consultation, leading to online accusations of exploiting sacred traditions for commercial gain [Section 10.2].
- **Warning Signal:** Negative comments or call-outs from cultural organizations or diaspora members on social media reels.
- **Concrete Fix:** Complete formal review with Newar cultural custodians immediately (Phase 1). Add an educational "About the Culture" modal in the game crediting the living tradition of Majipa Lakhey and clarifying the game's respectful, nonviolent intent [Section 2, 3].

### Failure Mode 2: Premature Ad Congestion Causing Immediate Player Abandonment
- **Why It Happens:** Forcing jarring 30-second unskippable video ads into a 60-second runner loop, causing bounce rates to exceed 80% on the second run [Section 8].
- **Warning Signal:** Analytics showing 70%+ of users dropping off after their first ad impression; average sessions per user dropping below 1.3.
- **Concrete Fix:** Strictly enforce a 3-run / 120-second minimum cooldown on interstitial ads. Emphasize opt-in rewarded ads (e.g. revive with Sel Roti Prasad) that reward rather than interrupt the player [Section 5.1, 8].

### Failure Mode 3: Multiplayer Friction on Public Cellular Networks
- **Why It Happens:** Launching Friend Race over high-latency 4G/5G mobile connections where socket timeouts, NAT firewalls, and carrier disconnects cause room joins to fail repeatedly [Section 10.3].
- **Warning Signal:** Support logs showing > 25% of race rooms aborted during the 4-second countdown.
- **Concrete Fix:** Add connection quality pre-checks before race entry; display clear latency indicators; provide single-player fallback if network jitter exceeds 200ms [Section 5.2].

---

## 10. The Only 5 Things That Matter Right Now

```text
Ranked by Direct Revenue and Survival Impact:
```

1. **`NOW` — Secure Formal Newar Cultural Review & Approvals**
   - *Owner:* CEO / Head of Cultural Integrity
   - *Why it matters:* Protects the project from fatal cultural backlash and reputational destruction before commercial distribution begins.
   - *Measurable outcome:* Written consultation notes and signed approval logged in `docs/10_DECISIONS.md`.

2. **`NOW` — Integrate Client-Side Analytics (Plausible / GA4)**
   - *Owner:* CTO
   - *Why it matters:* Flying completely blind without metrics makes it impossible to measure retention, drop-off, or pitch publishers.
   - *Measurable outcome:* Live dashboard tracking daily sessions, median run distance, retry rate, and button click events.

3. **`NOW` — Deploy Public WebSocket Race Server on Managed VPS**
   - *Owner:* CTO
   - *Why it matters:* Unlocks the headline two-player Friend Race for public players, enabling viral peer-to-peer sharing and group play.
   - *Measurable outcome:* `/race/health` returns HTTP 200 on production domain; "Race a friend" button visible and joinable over cellular data.

4. **`NEXT` — Integrate CrazyGames SDK for Non-Exclusive Monetization Pilot**
   - *Owner:* Head of Monetization / CTO
   - *Why it matters:* The fastest, lowest-overhead path to generating the project's first dollar in publisher ad revenue without ad network approval friction.
   - *Measurable outcome:* Working rewarded and interstitial ad calls verified in CrazyGames staging sandbox.

5. **`NEXT` — Launch Diaspora-Targeted Short-Form Gameplay Campaign**
   - *Owner:* Head of Growth
   - *Why it matters:* Drives high-eCPM ($2.50+) initial traffic to validate ad revenue assumptions and seed organic sharing loops.
   - *Measurable outcome:* 10,000+ organic video views; 1,000+ unique web player visits; > 15% Day-1 return rate.

---

## 11. Assumptions That Must Be Validated

| Assumption | Why It Matters | How to Test It | What Result Confirms It | What Result Kills It |
|---|---|---|---|---|
| **Blended Net eCPM is at least $1.50** | Underpins all revenue viability and breakeven projections ($1,000/mo at 8.5k DAU) [Section 8]. | Run a 14-day CrazyGames / Google H5 ad pilot with 1,000 unique players. | Dashboard reports blended net eCPM >= $1.50 across all traffic. | Blended eCPM falls below $0.50, requiring 25,000+ DAU to break even. |
| **Newar Cultural Authorities Approve the Representation** | Protects project from public boycotts and cultural misappropriation controversies [Section 10.2]. | Present character models, animations, and nonviolent catch lore to 2 guthi members. | Reviewers validate the nonviolent guardian framing and grant verbal/written consent. | Reviewers request removal of Lakhey imagery or sacred rath assets. |
| **Players Find the "Tease" Risk/Reward Compelling** | Differentiates Lakhey Run from standard Subway Surfers clones; drives competitive depth [Section 2, 5.1]. | Track telemetry on % of runs where Tease is triggered and subsequent player survival rate. | > 40% of returning players use Tease during competitive runs. | < 5% of players use Tease, or players abandon game immediately after dying to a Tease surge. |
| **Physical iOS Safari Runs at 30+ FPS Without Audio Glitches** | iOS accounts for 40%+ of high-value diaspora traffic; broken audio destroys game feel [Section 10.3]. | Test on physical iPhone 11 and iPhone 15 over 10-minute continuous play sessions. | Stable 30–60 FPS, Web Audio unlocks on first tap, no memory crash. | Audio fails to initialize, or WebGL context crashes after 3 minutes. |
| **Two-Player Friend Race Drives Organic Viral Invitation** | The primary hypothesis for low-cost organic user acquisition via word-of-mouth [Section 5.2]. | Measure share-link click-through and room join completion rates via analytics. | At least 15% of players create a room and successfully invite an opponent. | < 2% of players attempt Friend Race; code sharing is abandoned. |

---

## Final Executive Conclusion

Lakhey Run possesses a technically impressive, highly responsive 3D WebGL core, exceptional procedural audio engineering, and a culturally distinctive thematic identity that stands far above typical generic web clones. 

**However, as of November 17, 2026, Lakhey Run is NOT yet ready to operate as a commercial business.** It is currently an unmonetized technical alpha without analytics, without public multiplayer infrastructure, without physical iOS certification, and without formal cultural sign-off.

**The shortest path to commercial viability is clear:**
1. Secure formal cultural custodian blessing within 14 days.
2. Deploy the WebSocket race server on a $6/mo VPS and add analytics.
3. Submit a non-exclusive build to CrazyGames Basic Launch to activate turnkey ad monetization and validate real-world eCPMs within 45 days.
