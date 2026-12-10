Startup/loading **6** · Home **21** · Add to home screen dialog **16** · How to play **43**.  
Settings **16** · Bazaar **49** · Pause **24** · Game Over **65** · Friend Race Home/Settings **2**. Counts are text rows, including markup defaults and runtime variants.  
**UNSURE:** The live site was outside this read-only, no-network audit. The source hides the Friend Race Home button when its health check fails and shows the Settings note in that same case. The font used by native controls can also vary by browser.

## Startup/loading

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:14` | `head > title` | `Lakhey Run` | Browser tab throughout the game |
| `index.html:818` | `#startup-panel h2` | `Lakhey Run` | Startup or startup failure |
| `index.html:819` | `#startup-status` | `Opening the alley…` | Initial loading |
| `index.html:820` | `#startup-retry` | `Reload game` | Revealed on startup failure |
| `index.html:822` | `.startup-message` | `Lakhey Run needs JavaScript and WebGL. Enable JavaScript, then reload.` | JavaScript disabled |
| `index.html:1100` | `#startup-status` | `Couldn’t open the game. Reconnect and reload. If WebGL is unavailable, try another browser or device.` | Startup error before `lakhey-ready` |

## Home

The title card appears in `READY`. The top-right menu tools also appear while paused and at Game Over. The Home tease bubble is hidden in short landscape and on very small screens. See `src/main.ts:871–887`, `src/ui/mobile.css:183–202`, and `src/multiplayer/race.css:72`.

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:816` | `#application-canvas` | `Lakhey Run game. Use arrow keys to change lanes, jump and slide.` | Shared game canvas `aria-label`, including on Home |
| `index.html:898` | `#btn-settings` | `Settings` | `aria-label` and `title` for the gear button |
| `index.html:899` | `#btn-settings span` | `⚙` | Visible gear, `aria-hidden` |
| `index.html:902`, `src/main.ts:352` | `#audio-icon` | `🔊` | Unmuted |
| `src/main.ts:352` | `#audio-icon` | `🔇` | Muted |
| `index.html:903`, `src/main.ts:353` | `#audio-label` | `Sound on` | Unmuted |
| `src/main.ts:353` | `#audio-label` | `Sound off` | Muted |
| `index.html:901`, `src/main.ts:355` | `#btn-audio-toggle` | `Mute sound` | `aria-label` when unmuted |
| `src/main.ts:355` | `#btn-audio-toggle` | `Unmute sound` | `aria-label` when muted |
| `index.html:907` | `#btn-bazaar` | `🛍️ Bazaar` | Top-right button |
| `index.html:908` | `#btn-help` | `How to play` | Top-right button |
| `index.html:909` | `#btn-home-screen` | `Add to home screen` | Top-right button unless already installed |
| `index.html:917` | `.tease-avatar` | `🏃` | Tease bubble |
| `index.html:919` | `.tease-speaker` | `Tuku:` | Tease bubble |
| `index.html:920` | `.tease-quote` | `"Catch me if you can, Lakhey Dai! 👹"` | Tease bubble, including the quote marks |
| `index.html:923` | `.menu-eyebrow` | `THE GUARDIAN'S CHALLENGE` | Above title |
| `index.html:924` | `#ready-banner h1` | `Lakhey Run` | Main title |
| `index.html:925` | `#ready-banner > p` | `Stay ahead of Lakhey. Find your path.` | Below title |
| `index.html:927` | `#btn-play` | `Play` | Main action |
| `index.html:930`, `src/main.ts:164` | `#home-controls-hint` | `Arrow keys or WASD · Space to jump` | Markup default and non-touch hint |
| `src/main.ts:164` | `#home-controls-hint` | `Swipe to dodge, jump and slide` | Touch hint |

### Add to home screen dialog

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:1087` | `#home-screen-dialog .menu-eyebrow` | `READY WHEN YOU ARE` | Dialog eyebrow |
| `index.html:1088` | `#home-screen-title` | `Keep a shortcut` | Dialog title |
| `index.html:1090` | `#offline-status` | `Online play is available.` | Markup default before `HomeScreen` sets status |
| `index.html:1092` | `#home-screen-close` | `Back to game` | Close action |
| `index.html:1093` | `#btn-install` | `Install` | Browser supplies a deferred install prompt and app is not installed |
| `src/ui/HomeScreen.ts:36` | `#install-instructions` | `Open this game in Safari. Tap Share, then Add to Home Screen. If shown, enable Open as Web App.` | iOS or iPadOS detected |
| `src/ui/HomeScreen.ts:37` | `#install-instructions` | `Use Install when it’s available, or look for Install app / Add to Home screen in your browser menu. You can always play in this tab.` | Other platforms |
| `src/ui/HomeScreen.ts:75` | `#install-instructions` | `Installation dismissed. You can keep playing here, or use your browser’s install menu later.` | Player dismisses browser prompt |
| `src/ui/HomeScreen.ts:78` | `#install-instructions` | `The install prompt wasn’t available. Use your browser menu to add the game to your home screen, or keep playing here.` | Prompt throws an error |
| `src/ui/HomeScreen.ts:40` | `#offline-status` | `Development preview: offline saving is disabled.` | Non-production build |
| `src/ui/HomeScreen.ts:42`, `src/ui/HomeScreen.ts:99` | `#offline-status` | `Saving the game for offline play… Keep this tab open until saving finishes.` | Initial offline save pending |
| `src/ui/HomeScreen.ts:56` | `#offline-status` | `Online play is available. Home-screen installation and offline saving need HTTPS or localhost in a supporting browser.` | Missing service-worker support or secure context |
| `src/ui/HomeScreen.ts:94` | `#offline-status` | `Offline saving failed. You can still play online; reconnect and reload to try again.` | Save failed with no active worker |
| `src/ui/HomeScreen.ts:96`, `src/ui/HomeScreen.ts:106` | `#offline-status` | `An update is saved. Close all game tabs and reopen to use it. Your current run won’t be interrupted.` | Update is saved and waiting |
| `src/ui/HomeScreen.ts:98` | `#offline-status` | `Game saved for offline play on this browser. Browser storage can be cleared or evicted; reconnect if a later launch fails.` | Worker active and no update waiting |
| `src/ui/HomeScreen.ts:118` | `#offline-status` | `Offline saving is unavailable. You can still play online.` | Worker registration or setup throws |

## How to play

Opening via **How to play** shows all five steps. The first-run rehearsal shows steps 1–4 and starts the run when finished or skipped. Step 5 hides the practice pad, including the `😜` assigned to `#tutorial-symbol`. See `src/ui/ControlsTutorial.ts:54`, `:84–104`, `:135–142`, and `:157–164`.

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:1008` | `#tutorial-progress` | `Controls · 1 / 4` | Markup default |
| `src/ui/ControlsTutorial.ts:143` | `#tutorial-progress` | `Controls · ${this.step + 1} / ${this.stepCount}` | Every step after rendering |
| `index.html:1011`, `src/ui/ControlsTutorial.ts:142` | `#tutorial-pad` | `Swipe practice area` | Default and touch `aria-label`, steps 1–4 |
| `src/ui/ControlsTutorial.ts:142` | `#tutorial-pad` | `Controls practice area` | Non-touch `aria-label`, steps 1–4 |
| `index.html:1013`, `src/ui/ControlsTutorial.ts:132` | `#tutorial-pad-label` | `SWIPE HERE` | Default and touch label, steps 1–4 |
| `src/ui/ControlsTutorial.ts:131` | `#tutorial-keyboard` | `${current.keyboard} · or choose Next to review` | Touch support line, steps 1–4 |
| `src/ui/ControlsTutorial.ts:131` | `#tutorial-keyboard` | `Press the key above · or drag inside the box` | Non-touch support line, steps 1–4 |
| `index.html:1016` | `#tutorial-feedback` | `Practise here. Your run hasn’t started.` | Markup default, replaced before the dialog opens |
| `src/ui/ControlsTutorial.ts:152` | `#tutorial-feedback` | `Practise here. Gameplay stays still.` | Initial feedback on steps 1–4 |
| `src/ui/ControlsTutorial.ts:151` | `#tutorial-feedback` | `High-risk dare: Tease pulls Lakhey closer—clear the next hazard fast!` | Step 5 |
| `src/ui/ControlsTutorial.ts:113` | `#tutorial-feedback` | `Try ${hint.toLowerCase()}` | Wrong movement input on steps 1–4 |
| `index.html:1018` | `#tutorial-skip` | `Skip tutorial` | All steps |
| `index.html:1019`, `src/ui/ControlsTutorial.ts:154` | `#tutorial-next` | `Next` | Markup default and steps before the last |
| `src/ui/ControlsTutorial.ts:154` | `#tutorial-next` | `Let’s run` | Last step of first-run rehearsal |
| `src/ui/ControlsTutorial.ts:154` | `#tutorial-next` | `Done` | Last step when opened from How to play |
| `index.html:1012`, `src/ui/ControlsTutorial.ts:10` | `#tutorial-symbol` | `←` | Step 1 symbol, `aria-hidden` |
| `index.html:1009`, `src/ui/ControlsTutorial.ts:11` | `#tutorial-title` | `Find your lane` | Step 1 title |
| `index.html:1010`, `src/ui/ControlsTutorial.ts:12` | `#tutorial-hint` | `Swipe left to change lanes.` | Step 1 touch hint and markup default |
| `src/ui/ControlsTutorial.ts:13` | `#tutorial-hint` | `Press Left arrow or A to change lanes.` | Step 1 non-touch hint |
| `src/ui/ControlsTutorial.ts:14` | `#tutorial-pad-label` | `PRESS ← OR A` | Step 1 non-touch pad |
| `src/ui/ControlsTutorial.ts:15` | `#tutorial-keyboard` | `Left arrow or A` | Step 1 insertion for `${current.keyboard}` on touch |
| `src/ui/ControlsTutorial.ts:19` | `#tutorial-symbol` | `→` | Step 2 symbol, `aria-hidden` |
| `src/ui/ControlsTutorial.ts:20` | `#tutorial-title` | `Make room to run` | Step 2 title |
| `src/ui/ControlsTutorial.ts:21` | `#tutorial-hint` | `Swipe right to change lanes.` | Step 2 touch hint |
| `src/ui/ControlsTutorial.ts:22` | `#tutorial-hint` | `Press Right arrow or D to change lanes.` | Step 2 non-touch hint |
| `src/ui/ControlsTutorial.ts:23` | `#tutorial-pad-label` | `PRESS → OR D` | Step 2 non-touch pad |
| `src/ui/ControlsTutorial.ts:24` | `#tutorial-keyboard` | `Right arrow or D` | Step 2 insertion for `${current.keyboard}` on touch |
| `src/ui/ControlsTutorial.ts:28` | `#tutorial-symbol` | `↑` | Step 3 symbol, `aria-hidden` |
| `src/ui/ControlsTutorial.ts:29` | `#tutorial-title` | `Over the hurdle` | Step 3 title |
| `src/ui/ControlsTutorial.ts:30` | `#tutorial-hint` | `Swipe up to jump over low obstacles.` | Step 3 touch hint |
| `src/ui/ControlsTutorial.ts:31` | `#tutorial-hint` | `Press Up arrow, W, or Space to jump over low obstacles.` | Step 3 non-touch hint |
| `src/ui/ControlsTutorial.ts:32` | `#tutorial-pad-label` | `PRESS ↑ / SPACE` | Step 3 non-touch pad |
| `src/ui/ControlsTutorial.ts:33` | `#tutorial-keyboard` | `Up arrow, W or Space` | Step 3 insertion for `${current.keyboard}` on touch |
| `src/ui/ControlsTutorial.ts:37` | `#tutorial-symbol` | `↓` | Step 4 symbol, `aria-hidden` |
| `src/ui/ControlsTutorial.ts:38` | `#tutorial-title` | `Under the beam` | Step 4 title |
| `src/ui/ControlsTutorial.ts:39` | `#tutorial-hint` | `Swipe down to slide under overhead obstacles.` | Step 4 touch hint |
| `src/ui/ControlsTutorial.ts:40` | `#tutorial-hint` | `Press Down arrow or S to slide under overhead obstacles.` | Step 4 non-touch hint |
| `src/ui/ControlsTutorial.ts:41` | `#tutorial-pad-label` | `PRESS ↓ OR S` | Step 4 non-touch pad |
| `src/ui/ControlsTutorial.ts:42` | `#tutorial-keyboard` | `Down arrow or S` | Step 4 insertion for `${current.keyboard}` on touch |
| `src/ui/ControlsTutorial.ts:135` | `#tutorial-title` | `Tease: take a dare` | Step 5 title |
| `src/ui/FirstMinuteHints.ts:6`, `src/ui/ControlsTutorial.ts:136` | `#tutorial-hint` | `Lakhey comes closer — clear the next hazard within ${GameManager.TEASE_CHALLENGE_WINDOW} s for a speed burst` | Step 5 hint. The current window is `4.5` seconds (`src/game/GameManager.ts:121`) |
| `src/ui/ControlsTutorial.ts:138` | `#tutorial-keyboard` | `Tap Tease during a run` | Step 5 touch support line |
| `src/ui/ControlsTutorial.ts:138` | `#tutorial-keyboard` | `T, E or tap Tease during a run` | Step 5 non-touch support line |

## Settings

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:1023` | `#settings-dialog .menu-eyebrow` | `YOUR GAME, YOUR WAY` | Dialog eyebrow |
| `index.html:1024` | `#settings-title` | `Settings` | Dialog title |
| `index.html:1026` | `label[for="setting-music"]` | `Music volume` | Music slider label |
| `index.html:1027` | `#setting-music-value` | `100%` | Markup default |
| `src/ui/SettingsPanel.ts:58` | `#setting-music-value` | `${music}%` | Current music volume |
| `index.html:1031` | `label[for="setting-effects"]` | `Sound effects volume` | Effects slider label |
| `index.html:1032` | `#setting-effects-value` | `100%` | Markup default |
| `src/ui/SettingsPanel.ts:59` | `#setting-effects-value` | `${effects}%` | Current effects volume |
| `index.html:1035` | `.setting-toggle` for `#setting-shake` | `Reduce screen shake` | Toggle label |
| `index.html:1036` | `.setting-toggle` for `#setting-buttons` | `Show on-screen buttons` | Toggle label |
| `index.html:1037` | `.setting-toggle` for `#setting-tap-steer` | `Tap left/right screen edges to steer` | Toggle label |
| `index.html:1038` | `.setting-toggle` for `#setting-vibration` | `Vibration` | Toggle label |
| `index.html:1039`, `src/ui/SettingsPanel.ts:18–19` | `#setting-vibration-note` | `This browser can’t vibrate (iPhone and iPad browsers don’t support it). Sound and screen feedback still work.` | Vibration unsupported |
| `index.html:1040`, `src/ui/SettingsPanel.ts:22`, `:45`, `:49` | `#settings-status` | `Saved on this device.` | Default and successful storage |
| `src/ui/SettingsPanel.ts:23`, `:46`, `:50` | `#settings-status` | `This browser is blocking storage, so these settings reset when the game closes.` | Storage unavailable or save fails |
| `index.html:1043` | `#settings-done` | `Done` | Close action |

## Bazaar

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:1049` | `#bazaar-dialog .menu-eyebrow` | `INDRA JATRA REWARDS` | Dialog eyebrow |
| `index.html:1050` | `#bazaar-title` | `Festival Bazaar` | Dialog title |
| `index.html:1053` | `#bazaar-wallet-val` | `🪙 0` | Markup default |
| `src/ui/BazaarPanel.ts:46` | `#bazaar-wallet-val` | `🪙 ${wallet}` | Current wallet balance |
| `index.html:1054`, `src/game/ProgressionManager.ts:224` | `#bazaar-rank-val` | `Alley Challenger` | Default and under 420 m |
| `src/game/ProgressionManager.ts:223` | `#bazaar-rank-val` | `Valley Loop Runner (420m+)` | Best rank distance 420 to under 1,120 m |
| `src/game/ProgressionManager.ts:222` | `#bazaar-rank-val` | `Festival Torana Master (1,120m+)` | Best rank distance 1,120 to under 2,000 m |
| `src/game/ProgressionManager.ts:221` | `#bazaar-rank-val` | `Guardian Legend (2,000m+)` | Best rank distance at least 2,000 m |
| `index.html:1058` | `.bazaar-section h3` | `Active Run Missions` | Missions heading, displayed uppercase by CSS |
| `src/game/ProgressionManager.ts:70`, `src/ui/BazaarPanel.ts:97` | `.mission-chip span` | `Vault 3 hurdles` | When mission is active. Initially active |
| `src/game/ProgressionManager.ts:71`, `src/ui/BazaarPanel.ts:97` | `.mission-chip span` | `Collect 20 Brass Coins in one run` | When mission is active. Initially active |
| `src/game/ProgressionManager.ts:72`, `src/ui/BazaarPanel.ts:97` | `.mission-chip span` | `Slide under 3 overhead hazards` | When mission is active. Initially active |
| `src/game/ProgressionManager.ts:73`, `src/ui/BazaarPanel.ts:97` | `.mission-chip span` | `Win 1 Tease Dare speed burst` | When this mission rotates in |
| `src/game/ProgressionManager.ts:74`, `src/ui/BazaarPanel.ts:97` | `.mission-chip span` | `Gather 2 Festival Blessings` | When this mission rotates in |
| `src/game/ProgressionManager.ts:75`, `src/ui/BazaarPanel.ts:97` | `.mission-chip span` | `Sprint 350m in a single run` | When this mission rotates in |
| `src/ui/BazaarPanel.ts:101` | `.mission-chip strong` | `Done (+${m.def.rewardCoins}🪙)` | Completed mission |
| `src/ui/BazaarPanel.ts:102` | `.mission-chip strong` | `${val}/${m.def.target} (+${m.def.rewardCoins}🪙)` | Incomplete mission |
| `index.html:1062` | `.bazaar-section h3` | `Tuku Runner Outfits` | Outfits heading, displayed uppercase by CSS |
| `src/game/ProgressionManager.ts:19`, `src/ui/BazaarPanel.ts:71` | `.bazaar-skin-meta strong` | `Patan Teal` | Default outfit card |
| `src/game/ProgressionManager.ts:20`, `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `Original Newar alley runner weave` | Tagline for the locked-card template. Patan Teal is always owned in normal play |
| `src/game/ProgressionManager.ts:29`, `src/ui/BazaarPanel.ts:71` | `.bazaar-skin-meta strong` | `Rato Crimson` | Outfit card |
| `src/game/ProgressionManager.ts:30`, `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `Chariot-vermilion jacket with gold trim` | Locked Rato Crimson tagline |
| `src/game/ProgressionManager.ts:39`, `src/ui/BazaarPanel.ts:71` | `.bazaar-skin-meta strong` | `Himalayan Indigo` | Outfit card |
| `src/game/ProgressionManager.ts:40`, `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `Midnight sky dye with marigold scarf` | Locked Himalayan Indigo tagline |
| `src/game/ProgressionManager.ts:49`, `src/ui/BazaarPanel.ts:71` | `.bazaar-skin-meta strong` | `Saffron Champion` | Outfit card |
| `src/game/ProgressionManager.ts:50`, `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `Sunlit festival gold & deep plum silk` | Locked Saffron Champion tagline |
| `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `Equipped` | Outfit being worn |
| `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `Owned · Tap to wear` | Owned outfit that is not equipped |
| `src/ui/BazaarPanel.ts:73` | `.bazaar-skin-meta small` | `🪙 ${skin.cost} · ${skin.tagline}` | Locked outfit. Prices are 40, 80, and 140 (`src/game/ProgressionManager.ts:31`, `:41`, `:51`) |
| `src/ui/BazaarPanel.ts:81` | `#bazaar-status` | `${skin.name} equipped!` | Outfit selected or purchased |
| `src/game/ProgressionManager.ts:276`, `src/ui/BazaarPanel.ts:83` | `#bazaar-status` | `Unknown skin` | Defensive error branch. The normal UI supplies catalog IDs |
| `src/game/ProgressionManager.ts:283`, `src/ui/BazaarPanel.ts:83` | `#bazaar-status` | `Need ${def.cost - this.state.walletCoins} more coins` | Outfit purchase rejected. Unaffordable cards are normally disabled |
| `index.html:1067` | `.bazaar-charm-row strong` | `🛡️ Sel Roti Head-Start Charm` | Charm name |
| `index.html:1068` | `#bazaar-charm-owned` | `Carried: 0 / 3` | Markup default |
| `src/ui/BazaarPanel.ts:48` | `#bazaar-charm-owned` | `Carried: ${charms} / 3` | Current charm count |
| `index.html:1070` | `#btn-buy-charm` | `Buy Charm · 🪙 20` | Markup default |
| `src/ui/BazaarPanel.ts:50` | `#btn-buy-charm` | `Buy Charm · 🪙 ${STARTER_CHARM_COST}` | Fewer than three carried. Current cost is 20 (`src/game/ProgressionManager.ts:84`) |
| `src/ui/BazaarPanel.ts:50` | `#btn-buy-charm` | `Max carried (3)` | At carrying limit |
| `src/ui/BazaarPanel.ts:22` | `#bazaar-status` | `Sel Roti Head-Start ready for your next solo run!` | Charm bought |
| `src/ui/BazaarPanel.ts:23` | `#bazaar-status` | `Cannot buy charm.` | Fallback when a purchase fails without a reason |
| `src/game/ProgressionManager.ts:294`, `src/ui/BazaarPanel.ts:23` | `#bazaar-status` | `Max 3 charms carried` | Defensive purchase error at capacity. Button normally disabled |
| `src/game/ProgressionManager.ts:297`, `src/ui/BazaarPanel.ts:23` | `#bazaar-status` | `Need ${STARTER_CHARM_COST - this.state.walletCoins} more coins` | Defensive purchase error for insufficient coins. Button normally disabled |
| `index.html:1073` | `.bazaar-section h3` | `Festival Field Guide` | Guide heading, displayed uppercase by CSS |
| `index.html:1075` | `.guide-grid > div` | `🥨 Sel Roti · Absorbs 1 crash (extra grants +5🪙).` | Sel Roti guide entry |
| `index.html:1076` | `.guide-grid > div` | `🍲 Samay Baji · Lakhey pauses 2.8s to feast.` | Samay Baji guide entry |
| `index.html:1077` | `.guide-grid > div` | `🎏 Lung-ta Flags · Soft graze only — slide underneath!` | Flag guide entry |
| `index.html:1078` | `.guide-grid > div` | `🐘 Pulu Kisi · Sacred charging elephant — dodge lane!` | Pulu Kisi guide entry |
| `src/ui/BazaarPanel.ts:34` | `#bazaar-status` | `Earn Brass Coins from runs & missions. Pure skill & festival style!` | Every time the dialog opens |
| `index.html:1083` | `#bazaar-close` | `Close` | Close action |

## Pause

The first 12 rows are inside the Pause panel. The remaining rows are shared controls that stay visible alongside it under the conditions listed. The `small` movement captions are hidden by `src/ui/mobile.css:35`.

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:934` | `#pause-panel .menu-eyebrow` | `TAKE A BREATHER` | Paused |
| `index.html:935` | `#pause-title` | `Run paused` | Paused |
| `index.html:936` | `#pause-panel > p` | `Your run is waiting right here.` | Paused |
| `index.html:938` | `#btn-resume` | `Resume run` | Main pause action |
| `src/main.ts:209`, `:870` | `#pause-missions-row .mission-pill` | `✓ ${m.def.label} (+${m.def.rewardCoins}🪙)` | Completed active mission |
| `src/main.ts:210`, `:870` | `#pause-missions-row .mission-pill` | `${m.def.label}: ${v}/${m.def.target}` | Incomplete active mission |
| `src/game/ProgressionManager.ts:70` | `#pause-missions-row .mission-pill` | `Vault 3 hurdles` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:71` | `#pause-missions-row .mission-pill` | `Collect 20 Brass Coins in one run` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:72` | `#pause-missions-row .mission-pill` | `Slide under 3 overhead hazards` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:73` | `#pause-missions-row .mission-pill` | `Win 1 Tease Dare speed burst` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:74` | `#pause-missions-row .mission-pill` | `Gather 2 Festival Blessings` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:75` | `#pause-missions-row .mission-pill` | `Sprint 350m in a single run` | `${m.def.label}` when active |
| `src/main.ts:904` | `#btn-toggle-run` | `▶ Resume` | Secondary resume action while paused |
| `index.html:983` | `#btn-left span` | `⬅ LEFT` | On-screen movement buttons enabled |
| `index.html:987` | `#btn-jump span` | `⬆ JUMP` | On-screen movement buttons enabled |
| `index.html:991` | `#btn-slide span` | `⬇ SLIDE` | On-screen movement buttons enabled |
| `index.html:995` | `#btn-right span` | `➡ RIGHT` | On-screen movement buttons enabled |
| `index.html:1000`, `src/main.ts:521` | `#btn-tease` | `😜 Tease · Dare` | Idle Tease button while paused |
| `index.html:1000`, `src/main.ts:466` | `#btn-tease .keyboard-hint` | ` (T)` | Idle suffix with leading space. Hidden on coarse pointers or small viewports |
| `index.html:1000` | `#btn-tease` | `Dare Lakhey: brings him closer — clear next hazard for speed burst` | Button `title` |
| `index.html:1000` | `#btn-tease` | `Tease Lakhey: risky dare that brings him closer for a speed burst (T)` | Button `aria-label` |
| `src/main.ts:509` | `#btn-tease` | `⚡ DARE! ${teaseInfo.timer.toFixed(1)}s` | If paused with the dare active |
| `src/main.ts:513` | `#btn-tease` | `🚀 BOOST! ${teaseInfo.timer.toFixed(1)}s` | If paused with the boost active |
| `src/main.ts:517` | `#btn-tease` | `⏳ ${teaseInfo.timer.toFixed(1)}s` | If paused during cooldown |

## Game Over

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:942` | `#gameover-modal` | `Run results` | Modal region `aria-label` |
| `index.html:943` | `.gameover-badge` | `CHALLENGE CONCLUDED` | All results |
| `index.html:944`, `src/main.ts:841` | `.gameover-title` | `GUARDIAN CAUGHT UP` | Markup default and standard catch |
| `src/main.ts:831` | `.gameover-title` | `DAZED BY PULU KISI · CAUGHT!` | Pulu stand-stun catch |
| `src/main.ts:833` | `.gameover-title` | `TOSSED ALOFT INTO LAKHEY!` | Pulu launch catch |
| `src/main.ts:835` | `.gameover-title` | `BOWLED INTO LAKHEY’S ARMS!` | Pulu barrel-roll catch |
| `src/main.ts:836` | `.gameover-title` | `PULU KISI BUMPED YOU` | Other Pulu crossing ending |
| `src/main.ts:838` | `.gameover-title` | `SWEPT BY THE HIMALAYAN RIVER!` | River gap |
| `src/main.ts:840` | `.gameover-title` | `RATH PROCESSION PAUSE` | Rath procession |
| `index.html:945` | `#gameover-cause` | `A spirited festival dare! Lakhey respectfully ended the run.` | Hidden markup default, replaced when results open |
| `src/main.ts:845` | `#gameover-cause` | `Pulu Kisi bumped Tuku dizzy in ${laneName}, and Lakhey rushed up behind to scoop the stunned runner joyfully!` | Pulu stand-stun catch |
| `src/main.ts:847` | `#gameover-cause` | `Pulu Kisi playfully flipped Tuku skyward in ${laneName}, landing straight into Lakhey's catching arms!` | Pulu launch catch |
| `src/main.ts:849` | `#gameover-cause` | `Pulu Kisi sent Tuku barrel-rolling down the stones in ${laneName}, right into Lakhey's festive scoop!` | Pulu barrel-roll catch |
| `src/main.ts:850` | `#gameover-cause` | `Pulu Kisi, searching for its master, bumped the runner clear in ${laneName}. A soft landing, and a lesson: give the white elephant room!` | Other Pulu crossing ending |
| `src/main.ts:852` | `#gameover-cause` | `Bumped the road edge again in ${laneName} while Lakhey was close. He scooped up the runner with friendly guardian pride!` | Road-edge catch |
| `src/main.ts:856` | `#gameover-cause` | `The turquoise Himalayan current swept Tuku downstream in ${laneName}! Watch for the glowing river lip and JUMP cleanly across (or land on the single-lane bridge)!` | River gap |
| `src/main.ts:859` | `#gameover-cause` | `Paused in reverence at the ${rathName} haul ropes in ${laneName}. Vault the ropes or take the coin-lined escape lane!` | Rath haul rope |
| `src/main.ts:860` | `#gameover-cause` | `Paused in reverence before the sacred ${rathName} in ${laneName}. Lakhey scooped up the runner joyfully along the parade route!` | Other Rath procession catch |
| `src/main.ts:861` | `#gameover-cause` | `Caught on ${obsLabel} in ${laneName}. Lakhey scooped up the runner with friendly guardian pride!` | Generic obstacle catch |
| `src/main.ts:799` | `#gameover-cause` | `Kumari Rath` | `${rathName}` for Kumari |
| `src/main.ts:801` | `#gameover-cause` | `Bhairab Rath` | `${rathName}` for Bhairab |
| `src/main.ts:802` | `#gameover-cause` | `Ganesh Rath` | Default `${rathName}` |
| `src/main.ts:805` | `#gameover-cause` | `Pulu Kisi crossing` | Defined as `${obsLabel}`. The Pulu-specific cause bypasses this label |
| `src/main.ts:807` | `#gameover-cause` | `${rathName} procession` | Defined as `${obsLabel}`. The Rath-specific causes bypass this label |
| `src/main.ts:809` | `#gameover-cause` | `Festival Timber Barricade (jump or dodge)` | `${obsLabel}` for low barrier |
| `src/main.ts:811` | `#gameover-cause` | `Rolling Earthenware Matka (jump or dodge)` | `${obsLabel}` for rolling matka |
| `src/main.ts:813` | `#gameover-cause` | `Sliding Temple Gate` | `${obsLabel}` for sliding gate |
| `src/main.ts:815` | `#gameover-cause` | `Low Timber Passage (slide or dodge)` | `${obsLabel}` for overhead beam |
| `src/main.ts:817` | `#gameover-cause` | `Two-tier River Timber Hurdle` | `${obsLabel}` for ghat steps |
| `src/main.ts:819` | `#gameover-cause` | `Suspension Bridge Cable` | `${obsLabel}` for bridge rope |
| `src/main.ts:821` | `#gameover-cause` | `Rushing Himalayan River Channel (jump across)` | Defined as `${obsLabel}`. The river-specific cause bypasses this label |
| `src/main.ts:823` | `#gameover-cause` | `Himalayan Prayer Flag Gale` | `${obsLabel}` for prayer flag gale |
| `src/main.ts:824` | `#gameover-cause` | `Bazaar Supply Crates (dodge)` | Fallback `${obsLabel}` |
| `src/main.ts:449`, `:825` | `#gameover-cause` | `LEFT (-1)` | `${laneName}` for left lane |
| `src/main.ts:450`, `:825` | `#gameover-cause` | `CENTER (0)` | `${laneName}` for center lane |
| `src/main.ts:451`, `:825` | `#gameover-cause` | `RIGHT (+1)` | `${laneName}` for right lane. With no lane supplied, the insertion is empty |
| `index.html:947`, `src/main.ts:788` | `#new-record-badge` | `🏆 NEW PERSONAL BEST!` | Hidden markup default and new distance record |
| `src/main.ts:789` | `#new-record-badge` | `🏆 NEW BEST SCORE: ${data.totalScore}!` | New score record without a new distance record |
| `index.html:951` | `#modal-distance-val` | `0.0m` | Markup default |
| `src/main.ts:755` | `#modal-distance-val` | `${data.finalDistance.toFixed(1)}m` | Final distance |
| `index.html:952` | `.summary-lbl` | `Distance` | Stat label, displayed uppercase |
| `index.html:955` | `#modal-total-score-val` | `0` | Markup default |
| `src/main.ts:759` | `#modal-total-score-val` | `${data.totalScore}` | Final score |
| `index.html:956` | `.summary-lbl` | `Score` | Stat label, displayed uppercase |
| `src/main.ts:764` | `#modal-bonus-sub` | `+${data.bonusScore} skill` | Positive bonus score |
| `index.html:960` | `#modal-coins-val` | `0` | Markup default |
| `src/main.ts:782` | `#modal-coins-val` | `${data.coins}` | Run coin total |
| `index.html:961` | `.summary-lbl` | `🪙 Coins` | Stat label, displayed uppercase |
| `index.html:964` | `#modal-best-val` | `0.0m` | Markup default |
| `src/main.ts:772` | `#modal-best-val` | `${data.bestDistance.toFixed(1)}m` | Best distance |
| `index.html:965` | `.summary-lbl` | `Best Distance` | Stat label, displayed uppercase |
| `index.html:966` | `#modal-best-score-sub` | `Best score: 0` | Markup default |
| `src/main.ts:777` | `#modal-best-score-sub` | `New best score: ${data.bestTotalScore}` | New score record without a new distance record |
| `src/main.ts:778` | `#modal-best-score-sub` | `Best score: ${data.bestTotalScore}` | Other results |
| `src/main.ts:209`, `:863` | `#modal-missions-row .mission-pill` | `✓ ${m.def.label} (+${m.def.rewardCoins}🪙)` | Completed active mission |
| `src/main.ts:210`, `:863` | `#modal-missions-row .mission-pill` | `${m.def.label}: ${v}/${m.def.target}` | Incomplete active mission |
| `src/game/ProgressionManager.ts:70` | `#modal-missions-row .mission-pill` | `Vault 3 hurdles` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:71` | `#modal-missions-row .mission-pill` | `Collect 20 Brass Coins in one run` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:72` | `#modal-missions-row .mission-pill` | `Slide under 3 overhead hazards` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:73` | `#modal-missions-row .mission-pill` | `Win 1 Tease Dare speed burst` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:74` | `#modal-missions-row .mission-pill` | `Gather 2 Festival Blessings` | `${m.def.label}` when active |
| `src/game/ProgressionManager.ts:75` | `#modal-missions-row .mission-pill` | `Sprint 350m in a single run` | `${m.def.label}` when active |
| `index.html:972` | `#btn-modal-retry` | `🔄 CHALLENGE AGAIN` | Retry action |
| `index.html:973` | `#btn-gameover-bazaar` | `🛍️ Bazaar & Missions` | Opens Bazaar. Source encodes `&` as `&amp;` |
| `index.html:975` | `.gameover-hint` | `Press Space, Enter, or tap to retry` | Below the actions |

## Friend Race on Home and in Settings

| file:line | element id/class | exact current text | when shown |
|---|---|---|---|
| `index.html:928`, `src/multiplayer/FriendRace.ts:75–85` | `#btn-friend-race` | `Race a friend ↗` | **Hidden on live site.** The Home button starts hidden and is revealed only if `/race/health` returns `ok: true` |
| `index.html:1041`, `src/multiplayer/FriendRace.ts:75–85` | `#race-static-note` | `2-player Friend Race unlocks automatically when hosted with a race server (local Wi-Fi or LAN).` | Friend Race is **hidden on live site**. This Settings note starts hidden, then appears if the health check fails or does not report `ok: true` |

## Fonts, uppercase, and letter spacing

The `font-family` table includes every declaration found in `index.html` and `src` so shared styles and selectors outside the menu text scope are identifiable.

| file:line | selector | declared family | where it applies |
|---|---|---|---|
| `index.html:28` | `html, body` | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` | Base inherited stack across all screens, including startup and Pause headings, body copy, and Game Over title and labels |
| `index.html:91` | `.hud-stats` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Developer diagnostics |
| `index.html:136` | `.score-number` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Shared HUD distance, also visible behind the menus |
| `index.html:176` | `.coin-badge` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Shared HUD coins |
| `index.html:206` | `.shield-badge` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Shared HUD shield badge |
| `index.html:346` | `.multiplier-val` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Running multiplier HUD |
| `index.html:377` | `.fly-score-digit` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Flying score feedback |
| `index.html:612` | `.summary-val` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Game Over distance, score, coins, and best-distance values |
| `index.html:751` | `.input-log` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Developer input log |
| `index.html:785` | `.hint-pill` | `ui-monospace, SFMono-Regular, monospace` | Legacy selector with no matching markup found |
| `src/ui/mobile.css:47` | `#ready-banner h1` | `Georgia, serif` | Home title |
| `src/ui/mobile.css:141` | `.mobile-dialog h2` | `Georgia, serif` | How to play, Settings, Bazaar, and Add to home screen dialog titles |
| `src/ui/mobile.css:149` | `#tutorial-symbol` | `Georgia, serif` | How to play practice arrows |
| `src/multiplayer/race.css:24` | `#race-code-input` | `ui-monospace, monospace !important` | Friend Race join dialog room-code input |

Friend Race also sets font families through the `font` shorthand. Its Home entry button and Settings note have no Friend Race–specific family declaration.

| file:line | selector | family or inheritance | where it applies |
|---|---|---|---|
| `src/multiplayer/race.css:11` | `#race-title` | `Georgia, serif` | Friend Race dialog title |
| `src/multiplayer/race.css:13` | `#race-dialog button, #race-dialog input` | `inherit` | Friend Race dialog controls |
| `src/multiplayer/race.css:29` | `#race-room-code` | `ui-monospace, monospace` | Friend Race lobby room-code display |
| `src/multiplayer/race.css:36` | `.race-seat b` | `Georgia, serif` | Friend Race seat distances |
| `src/multiplayer/race.css:41` | `#race-countdown` | `Georgia, serif` | Friend Race pre-start countdown |

| file:line | selector | uppercase and letter spacing | where it applies |
|---|---|---|---|
| `index.html:508` | `.tease-text` | `letter-spacing: 0.2px` | Home tease speaker and quote |
| `index.html:573–574` | `.gameover-badge` | `letter-spacing: 1px`, `text-transform: uppercase` | Game Over challenge badge |
| `index.html:621` | `.summary-lbl` | `text-transform: uppercase` | Game Over stat labels |
| `src/ui/mobile.css:50` | `.menu-eyebrow` | `letter-spacing: 1.8px`, `text-transform: uppercase` | Home, How to play progress, Settings, Bazaar, Pause, and Add to home screen |
| `src/ui/mobile.css:147` | `#tutorial-pad` | `letter-spacing: 2px` | How to play practice pad, inherited by its label and symbol |
| `src/ui/mobile.css:245` | `.bazaar-section h3` | `letter-spacing: 0.8px`, `text-transform: uppercase` | Bazaar section headings |
| `src/multiplayer/race.css:9` | `.race-eyebrow` | `letter-spacing: 1.6px` | Friend Race dialog and lobby eyebrow |
| `src/multiplayer/race.css:11` | `#race-title` | `letter-spacing: -.6px` | Friend Race dialog title |
| `src/multiplayer/race.css:24`, `src/multiplayer/FriendRace.ts:86` | `#race-code-input` | `letter-spacing: 3px`, `text-transform: uppercase` | Friend Race join code. The input handler also uppercases the value at `src/multiplayer/FriendRace.ts:90–92` |
| `src/multiplayer/race.css:29`, `:71` | `#race-room-code` | `letter-spacing: 4px`, or `2px` at widths up to 400px | Friend Race lobby code display |
| `src/multiplayer/race.css:34` | `.race-seat span` | `letter-spacing: 1.5px` | Friend Race lobby seat labels |

## Exact-text checks in `scripts/*.mjs`

| file:line | exact text checked | check |
|---|---|---|
| `scripts/test-first-minute.mjs:94` | `Play` or `▶ Play` | Anchored accessible-name expression `/^(?:▶ )?Play$/` must match one button on Home |
| `scripts/test-first-minute.mjs:99` | `Add to home screen` | Exact accessible button name must be visible |
| `scripts/test-first-minute.mjs:100` | `Home screen` | Negative check. No button may have this exact old name |
| `scripts/test-home-standoff.mjs:104` | `Play` | Exact accessible button name must match once |
| `scripts/test-settings.mjs:84–85` | `40%`, `65%`, `Saved on this device.` | Deep equality for both volume readouts and the storage status |
| `scripts/test-hud.mjs:98–101` | Runtime distance string | Game Over distance text must exactly equal the HUD distance text |

The scripts also check fragments of the tutorial, install, startup, Settings, and Game Over cause copy. For example, `scripts/test-movement.mjs:313` checks `/road edge/`. The Friend Race Home-button tests locate it by ID, while the exact `Joined · not ready` checks in `scripts/test-friend-race.mjs:40` and `scripts/test-escape-race.mjs:52` target the race lobby.

## Same thing, different names

| What the wording refers to | Current wording |
|---|---|
| A solo attempt | `CHALLENGE` in `THE GUARDIAN'S CHALLENGE`, `CHALLENGE CONCLUDED`, and `CHALLENGE AGAIN`. `run` in `Your run is waiting right here.`, `Active Run Missions`, and `Run results`. `dare` in the default Game Over subtitle also describes the attempt |
| Start, resume, and retry actions | `Play` and `Let’s run` start a run. `Resume run` and `▶ Resume` continue a paused run. `CHALLENGE AGAIN` and `retry` refer to starting another run after Game Over |
| Lakhey | `Lakhey`, `Lakhey Dai`, and `guardian`, including `GUARDIAN CAUGHT UP` and `friendly guardian pride` |
| Tuku | `Tuku` and `the runner` in Game Over causes. `Tuku Runner Outfits` names the same character in the Bazaar |
| In-game currency | `Brass Coins`, `Coins`, `coins`, and the standalone `🪙` used with balances, prices, and rewards |
| Bazaar | `🛍️ Bazaar`, `Festival Bazaar`, and `🛍️ Bazaar & Missions` |
| Purchasable head start | `Sel Roti Head-Start Charm`, `Sel Roti Head-Start`, `Charm`, and `charms`. The guide's `Sel Roti` names the related protection pickup |
| Tease action and its reward | `Tease`, `Tease · Dare`, `Dare Lakhey`, and `Tease Dare`. Its reward is a `speed burst` in the tutorial and missions and `BOOST!` on the shared button |
| Lateral movement | `change lanes`, `dodge`, `dodge lane`, and `steer` |
| Clearing a low obstacle | `jump` and `vault`. The copy calls obstacles `hurdles`, `low obstacles`, `Festival Timber Barricade`, and `Two-tier River Timber Hurdle` in different contexts |
| Pulu Kisi | `Pulu Kisi`, `white elephant`, and `Sacred charging elephant` |
| Personal record | `NEW PERSONAL BEST!` and `Best Distance` refer to distance. `NEW BEST SCORE`, `New best score`, and `Best score` refer to score |
| Shortcut or installation | `Add to home screen`, `Add to Home Screen`, `Keep a shortcut`, `Install`, `Install app`, and `Open as Web App` |
| Friend Race | `Race a friend` on Home and `2-player Friend Race` in Settings |