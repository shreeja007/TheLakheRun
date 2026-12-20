# Idea check: give Lakhey money or things so he leaves you alone for a while
Date: 2026-12-14 | Tool: claude (Opus 5.5), no worker | 3 web searches

## Owner idea
In the tradition, if you give Lakhey money or things, he leaves you for a while. Could the game use this?

## What the project already has (rule 0: reuse first)
- **This is already built.** T046 (Antigravity, 2026-11-08) added the **Samay Baji offering**,
  a brass food platter you pick up on the street.
  Picking it up pushes Lakhey back 3.2 m, he stops chasing for 2.8 s to eat, and you get +120 points.
  - Code: `src/world/BlessingManager.ts` (spawns), `src/game/GameManager.ts:1193` (effect, `OFFERING_DISTRACTION_DURATION = 2.8`)
  - In-run message: "Samay Baji · Lakhey stops for 2.8 s to eat, giving you a lead" (`src/ui/RunFeedback.ts:78`)
  - How to play: "Distracts Lakhey for about 3 seconds and gives you a bigger lead" (`index.html:858`)
  - Spawn rate: one blessing every ~95 m; 45% of them are Samay Baji (the rest are Sel Roti shields).
- The idea is not in PARKING.md, DECISIONS.md or the earlier inbox notes. It has not been checked before.

## What the research says
- People watching from their houses shower the Lakhe with money, and households give offerings
  (OnlineKhabar, Wikipedia "Lakhey"). In the past people gave food, grain and money to support the dancers (Kathmandu Post 2024).
- People offer Lakhey **samay baji** (food), which is tied to good luck and health (Himalayan Times photo caption;
  Google Arts & Culture "Offering of Shamhya Baji").
- So Samay Baji is already the best-supported version of the idea. Money offerings are real too, but they
  are mostly about supporting the dancers. "Pay him to go away" doesn't come up in the sources.
  Per D-017, the game should treat this as a playful interpretation, not as authentic.
- Game design: most runners spend coins between runs, not during them. Spending coins mid-run on a
  save or escape exists (IndieDB "endless runner1") but is rare. It can feel pay-to-win, and it adds a phone button next to Tease.

## Options
1. **Leave it as is (recommended).** The mechanic exists. Check during the planned fresh-player test (3-5 people)
   whether players notice the platter and understand it. Cost: 0.
2. **Make it easier to see (small, later):** for example, Tuku tosses the platter back to Lakhey, Lakhey sits down
   to eat for a visible moment, and the message reads "Offering! Lakhey stops to eat". Only do this if the
   fresh-player test shows people miss it. Cost: one small ticket.
3. **"Offer coins" button (new):** spend about 10 run coins to stop Lakhey for about 2.5 s, with a cooldown, off in
   Friend Race. This changes the coin economy (D-021) and difficulty, and adds a button on phones. Not worth it before real-player data.
4. **Money from windows (new):** rare notes float down from house windows. Collecting them = coins.
   Mostly decoration, and it duplicates the existing coins. Drop.

## Verdict
Verdict:   DO THIS INSTEAD (the idea is already in the game as Samay Baji; don't build anything new now)
Why:       T046 offering = exactly "give Lakhey something, he leaves you for a while". The next step is real-player data, not new mechanics.
Best path: In the fresh-player test, ask "what did the brass platter do?" Make it easier to see (option 2) only if players miss it.
Cost:      0 now; option 2 later = one small ticket
Sources:   https://en.wikipedia.org/wiki/Lakhey · https://english.onlinekhabar.com/?p=477384 · https://kathmandupost.com/bhaktapur/2024/08/08/ranjitkar-community-reviving-lost-lakhe-dance-after-a-century · https://artsandculture.google.com/asset/offering-of-shamhya-baji/QAFTYVyeE-7ivg
