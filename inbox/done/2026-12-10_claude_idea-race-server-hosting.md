# Idea check: host the race server so Friend Race shows on the live site

Date: 2026-12-10 · Tool: claude (Opus 5.5), no worker (4 web searches) · Asked by owner after T078: "cant see the multiplayer feature"

## Why Friend Race is hidden

The live site is Vercel static hosting. The game fetches `/race/health`; on Vercel it is 404, so the Friend Race button stays hidden (`src/multiplayer/FriendRace.ts:69-84`). That has been the case on every live version since T042.

## What our race server needs from a host (CONFIRMED FROM SOURCE)

- A long-running Node process with WebSockets (`server/index.mjs` + `server/race-server.mjs`, package `ws`).
- **One instance only**: rooms live in memory (`race-server.mjs:24`), so two friends must reach the same process.
- **Same origin as the game**: the WebSocket only accepts its own site's Origin (`race-server.mjs:122-128`); the client connects to `/race/ws` on the page's own host (`RaceClient.ts:49`).
- **Same build as the game**: the server rejects clients with a different `buildId` (`dist/race-build.json`). Vercel's build already gets a different `buildId` than a local build (seen in T076 and T078), so a separately built server would reject players from the Vercel site.
- Must not sleep: if the host is asleep, the health check fails and the button stays hidden for that visit.

So the simplest fit is **one host that serves both the game files and the race server** (`node server/index.mjs`), with no code change. Keeping the game on Vercel and the server elsewhere needs code changes (race URL setting, origin allowlist, a shared build ID).

## Options checked

| Option | Fits? | Cost | Notes |
|---|---|---|---|
| Vercel WebSockets (beta June 2026, GA reported Oct 2026) | No, without a rewrite | — | Connections end at the function's max duration (about 5 min reported); connections are pinned to separate instances, so in-memory rooms break; Vercel itself suggests external providers beyond single-instance use |
| Render free web service | Trial only | $0 | WebSockets supported; since Feb 2026 stays awake during WebSocket messages, but sleeps after 15 min idle and takes about 1 min to wake |
| **Render Starter** | **Yes** | about $7/month (confirm on render.com/pricing; plans changed April 2026) | Never sleeps; connects to the GitHub repo and redeploys on push, like Vercel today; dashboard, no CLI |
| Fly.io shared-cpu-1x 256 MB | Yes | about $2.19/month + egress | Cheapest always-on, but needs the fly CLI, a Dockerfile and a card |
| Railway Hobby | Probably | $5/month incl. $5 usage | Could not confirm Hobby services never sleep |
| Owner's own server (T014) | Blocked | — | No host details since 2026-11-07 |

## Verdict

- **Verdict:** DO THIS INSTEAD (small): run the whole game + race server on Render from the GitHub repo. Try it on the free tier first (costs nothing, slow first load after idle), then Starter (~$7/month) when friends are really playing.
- **Why:** it is the only way players can see the multiplayer work, with no game-code change and the same "push master = live" routine as Vercel.
- **Best path:** a small ticket: add a `render.yaml` (build `npm ci && npm run build`, start `node server/index.mjs --host 0.0.0.0 --port $PORT`, Singapore region if offered, closest to Nepal), check the server reads Render's port, run the race suites locally. The owner creates the Render account and connects GitHub (Claude does not create accounts). Then decide later whether the Vercel address redirects to the Render one.
- **Cost:** about 1 hour of Claude/worker time + about 10 minutes for the owner; $0 trial, then about $7/month.
- **Open:** the web address changes (for example `thelakherun.onrender.com`) unless a custom domain is added; Render's Singapore region and exact price NOT CHECKED in the dashboard.

## Sources

- Render free tier, spin-down and WebSocket change: https://render.com/docs/free , https://render-www.onrender.com/changelog/free-web-services-now-remain-active-while-receiving-websocket-messages
- Render pricing: https://render.com/pricing
- Fly.io pricing: https://fly.io/docs/pricing/
- Railway plans: https://docs.railway.com/reference/pricing/plans
- Vercel WebSockets: https://vercel.com/docs/functions/websockets , https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections

## Update 2026-12-10 (same day): the owner has a VPS

- **New verdict:** use the owner's VPS instead of Render: no extra cost, already paid for, and it meets every requirement above (one always-on Node process, game and race server on the same site and build).
- **Reuse:** this is ticket T014 ("Stage the game on the owner's server", BLOCKED since 2026-11 waiting for server details). Widen it to: game + race server on the VPS over HTTPS (Caddy or Nginx with WebSocket pass-through, a systemd service that restarts the server, an update script: git pull, npm ci, npm run build, restart).
- **Needed from the owner (no passwords or keys in chat):** VPS operating system; whether other sites or a web server already run on it; a domain or subdomain that can point to it; how the owner logs in (SSH from this laptop?).
- Render stays the fallback if the VPS can't be used.
