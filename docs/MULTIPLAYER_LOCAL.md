# Private friend race — local testing

This branch adds an experimental two-player race to the existing solo game. It is pending director acceptance. No VPS or live site was changed.

## Live rival ghost (T043)

The opponent now appears as a translucent cyan copy of the existing runner on the course. It reflects their live lane, height, rotation and articulated pose, including jumps, slides and teasing. A floor ring and LIVE FRIEND label distinguish it from your runner and pickups. You can pass through each other; it has no collider and never changes scores or obstacle contacts.

The race-only camera is a little wider/farther back so neighbouring runners fit on a portrait phone. Solo keeps its original camera. A ghost in the same lane stays translucent; a friend outside the camera view gets an ahead/behind cue with their distance gap. Ghosts use a short interpolation buffer, at most 120 ms of visual prediction and fade when pose updates stall. Race distance/results still use the original validated distance reports, not the predicted visual position.

Stop the old local server before rebuilding/restarting, then close/reopen the game on both phones. The build fingerprint rejects mixed old/new game versions. Use your existing LAN IP/port, or the command below with port 4282. No firewall changes are made automatically.

```powershell
npm run build
npm run serve:race -- --host 0.0.0.0 --port 4282
```

Retest different lanes, jump/slide while watching the other phone, overlap in the same lane, and finish/rematch/leave. The ghost should track your friend's actions and disappear when the room ends. Compare readability and frame pacing on both phones before accepting the wider race view.

## Quick start: test the production bundle

Use Node.js 22 or later (verified with 24.11.1). In the repository:

```powershell
npm install
npm run build
npm run serve:race
```

Open **http://127.0.0.1:4280** in two browser windows, side by side. Separate browser profiles/private windows also work. Keep both windows visible; switching to a background tab intentionally cancels an active race. Running two 3D views can be demanding on a weaker PC.

1. Choose **Race a friend** in the first window, then **Create a race**.
2. In the second window choose **Race a friend**, enter the six-character room code and choose **Join race**. Alternatively, open the invite link in that window and choose **Join race**.
3. Both choose **Ready to race**. The course is prepared, followed by a four-second countdown.
4. Each player has their own runner, obstacles, pickups and guardian. Use arrows/WASD, Space to jump, and T/E to tease; phones use swipes and the existing controls.
5. A compact panel shows both distances. Farthest distance wins, rounded to the nearest tenth of a metre. Once a caught player's distance is beaten, the race settles. If both are caught at the same rounded distance it is a tie.
6. Both choose **Ready for a rematch** for a new shared course. One player's rematch vote cannot restart the other player's game.
7. **Back to solo** / **Leave race** closes the room and returns to the ordinary game.

The test race has a five-minute maximum. At the limit the server compares the last received distances. Room results and identities are not saved after the room closes or server restarts.

## PC + phone on the same Wi-Fi/LAN

Start the built server with LAN binding:

```powershell
npm run serve:race -- --host 0.0.0.0
```

Find the PC's IPv4 address with `ipconfig`. Open `http://<PC-IPv4>:4280` on **both** devices. Create the room from that LAN address so its invite link also works on the phone; `localhost` or `127.0.0.1` on the phone refers to the phone itself.

Use a trusted private network. Windows may require allowing Node.js through the firewall for the private network. Wi-Fi client isolation/guest networks may prevent devices connecting. No firewall settings were modified by this ticket. Ordinary LAN HTTP supports gameplay and sockets; clipboard copy may require manually selecting the displayed invite link. PWA installation/service-worker offline support requires a secure context and is not established by an HTTP LAN test.

For a different port:

```powershell
npm run serve:race -- --host 0.0.0.0 --port 4282
```

For development with hot reload, use `npm run dev:race`. For a Vite production preview, use `npm run preview:race` after building. Both use port 4280 and bind to the LAN; run only one of these servers on that port. Reload/rejoin after source edits or a rebuild; rooms are not meant to survive development updates. The standalone `serve:race` command serves only `dist/` and is preferred for review.

## Deliberate failure behavior

- Bad/expired codes and full rooms produce an error without disturbing the existing room.
- Both players must run matching game builds and the same course protocol. Old PWA tabs must be closed and the latest version reopened if the server reports a version mismatch.
- Pausing (P/Escape), hiding a running/countdown tab, leaving, reloading, context loss or disconnecting cancels the race without a winner. No reconnection/resume or forfeit wins are implemented.
- An unready/slow client cannot give its friend a head start. Preparation and start acknowledgement have deadlines.
- Returning to solo keeps the existing personal records/settings and restores the previous solo seed. Race catches can update the existing local personal best, just as solo catches do; the race winner is always decided by distance, not coins/bonuses.
- Solo remains playable if the race service is unavailable, including from an already saved offline game. Multiplayer needs a live connection.

## Implementation and public-production boundary

The browser connects to the same host at `/race/ws` (WSS on HTTPS). The server coordinates rooms, readiness, versioned seeds, countdowns, distance snapshots, live visual poses and results. Rendering and collision handling remain in each browser. Pose updates are capped at 10 Hz and relayed only to the room peer; the normal room snapshots remain at 5 Hz. Visual poses are 98 rounded position/quaternion numbers plus a rig-availability flag, checked for type, size, bounds and quaternion validity. Ghosts reuse one separate dynamic batch group (two batches in the recorded test); no new model download is added. Missing local models use original code-native fallback shapes; a missing remote rig does not collapse the receiver's skeleton. Race mode uses a 120 Hz simulation step, position-based row spacing and no skill hit-stop; solo retains its existing timing and hit-stop rules.

The server uses in-memory rooms, cryptographically random six-character codes, same-origin browser upgrades, a 1 KiB message limit, 30 messages/second/socket, 8 connections/IP, 200 total socket connections, 100 rooms, backpressure limits, heartbeats, 12-second progress deadlines and 15-minute lobby/result expiry. These are bounded prototype limits, not a measured VPS capacity claim. The new `ws` dependency uses the MIT license; no new art/audio was acquired. Vite was patched from 6.4.4 to 6.4.5 after npm audit reported a development-server advisory.

Progress validation rejects backwards/nonfinite distances and implausible speed. It **cannot prove browser collisions or inputs**, prevent a modified client from bypassing obstacles, or make low frame rates/network delays competitively equivalent. Do not use it for prizes, public ranked competition or money-linked outcomes. Public VPS work still needs a separately authorized ticket: HTTPS/reverse-proxy WebSocket configuration, proxy-aware abuse limits, operations/monitoring, realistic latency/load testing, privacy decisions, device testing and the existing cultural/rights release gates. No deployment is included here.

## Automated verification

With the built server running on 4280:

```powershell
npm run test:race:server
npm run test:race
$env:UI_TEST_URL = 'http://127.0.0.1:4280'
$env:UI_TEST_EVIDENCE_DIR = 'reports/evidence/T042/ui'
npm run test:ui
$env:MOVEMENT_EVIDENCE_DIR = 'reports/evidence/T042/movement'
npm run test:movement
$env:OBSTACLE_EVIDENCE_DIR = 'reports/evidence/T042/obstacles'
npm run test:obstacles
```

Server tests start isolated ephemeral HTTP/socket servers. Browser tests require the repository's Chrome/Playwright setup; they use software rendering and do not establish real-phone or network performance. Course endurance checks disable collisions solely to compare generated courses; the race result test uses an actual obstacle contact.

See `../reports/T042_RESULT.md` for commands actually run, final outcomes and evidence.

For T043 ghost evidence, see `../reports/T043_RESULT.md`. Run `npm run test:ghost` against its local default `http://127.0.0.1:4286`, or set `UI_TEST_URL` to your review server. Set `HOSTING_EVIDENCE_DIR` when running hosting checks for another ticket so earlier evidence is preserved.
