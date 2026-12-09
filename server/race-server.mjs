import { randomBytes, randomInt } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

export const PROTOCOL = 1;
export const COURSE = 'friend-race-v1';
export const RACE_DISTANCE = 1120;
export const RACE_MAX_HEARTS = 3;
export const TIE_TOLERANCE_MS = 50;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const RIVAL_POSE_SIZE = 98;
export function validRivalPose(pose) {
  if (!Array.isArray(pose) || pose.length !== RIVAL_POSE_SIZE ||
    pose.some(value => typeof value !== 'number' || !Number.isFinite(value))) return false;
  if (Math.abs(pose[0]) > 4 || pose[1] < -1 || pose[1] > 6 || Math.abs(pose[2]) > 2) return false;
  for (let i = 0; i < pose.length; i += 7) {
    if (i && pose.slice(i, i + 3).some(v => Math.abs(v) > 4)) return false;
    const q = pose.slice(i + 3, i + 7);
    if (q.some(v => Math.abs(v) > 1.001) || Math.abs(q.reduce((sum, v) => sum + v * v, 0) - 1) > 0.02) return false;
  }
  return true;
}

/** In-memory private matches. Browser physics is NOT authoritative anti-cheat. */
export function attachRaceServer(httpServer, { buildId, countdownMs = 4000,
  idleMs = 15 * 60_000, raceMs = 5 * 60_000, staleMs = 12_000,
  maxRooms = 100, maxClients = 200, tickMs = 200, raceDistance = RACE_DISTANCE,
  // Test-only commands. Never on unless the server process is started with RACE_TEST_HOOKS=1.
  allowTestHooks = process.env.RACE_TEST_HOOKS === '1' } = {}) {
  if (!buildId) throw new Error('Race server requires a game build ID');
  const rooms = new Map();
  const clients = new Set();
  let closed = false;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  const send = (client, message) => {
    if (client.ws.readyState !== WebSocket.OPEN) return;
    if (client.ws.bufferedAmount > 64 * 1024) return client.ws.terminate();
    client.ws.send(JSON.stringify(message));
  };
  const error = (client, message) => send(client, { type: 'error', message });
  const snapshot = (room) => ({ type: 'room', code: room.code, phase: room.phase,
    round: room.round, seed: room.seed, course: COURSE, startAt: room.startAt,
    serverNow: Date.now(), winner: room.winner, reason: room.reason,
    players: room.players.map(p => ({ id: p.id, ready: p.ready, distance: p.distance,
      finished: p.finished, started: p.started, crossedFinish: p.crossedFinish === true,
      finishTime: p.finishTime, hearts: p.hearts ?? RACE_MAX_HEARTS })) });
  const broadcast = room => {
    const state = snapshot(room);
    for (const player of room.players) send(player, state);
  };
  const cancel = (room, reason) => {
    if (!rooms.has(room.code)) return;
    if (room.finishTimer) { clearTimeout(room.finishTimer); room.finishTimer = null; }
    rooms.delete(room.code);
    for (const player of room.players) {
      player.room = null;
      send(player, { type: 'cancelled', reason });
    }
  };
  const leave = client => {
    if (client.room) cancel(client.room, 'A player left or disconnected. No winner was awarded.');
  };
  const finish = (room, timedOut = false) => {
    if (room.finishTimer) { clearTimeout(room.finishTimer); room.finishTimer = null; }
    const [a, b] = room.players;
    const aDistance = Math.round(a.distance * 10);
    const bDistance = Math.round(b.distance * 10);
    room.phase = 'RESULT';
    if (a.crossedFinish || b.crossedFinish) {
      if (a.crossedFinish && b.crossedFinish) {
        const diff = Math.abs((a.finishTime ?? 0) - (b.finishTime ?? 0));
        if (diff <= TIE_TOLERANCE_MS) {
          room.winner = null;
          room.reason = `Photo finish tie! Both completed the race in ${(a.finishTime / 1000).toFixed(2)}s.`;
        } else if (a.finishTime < b.finishTime) {
          room.winner = a.id;
          room.reason = `First to the finish line in ${(a.finishTime / 1000).toFixed(2)}s!`;
        } else {
          room.winner = b.id;
          room.reason = `First to the finish line in ${(b.finishTime / 1000).toFixed(2)}s!`;
        }
      } else if (a.crossedFinish) {
        room.winner = a.id;
        room.reason = `First to the finish line in ${(a.finishTime / 1000).toFixed(2)}s!`;
      } else {
        room.winner = b.id;
        room.reason = `First to the finish line in ${(b.finishTime / 1000).toFixed(2)}s!`;
      }
    } else {
      room.winner = aDistance === bDistance ? null : aDistance > bDistance ? a.id : b.id;
      room.reason = (timedOut ? 'Time limit reached. ' : '') + (aDistance === bDistance
        ? 'A tie to the nearest tenth of a metre.' : 'Farthest distance wins.');
    }
    room.updatedAt = Date.now();
    room.players.forEach(p => { p.ready = false; });
    broadcast(room);
  };
  const maybeFinish = room => {
    if (room.phase !== 'RUNNING' || !room.players.every(p => p.started)) return;
    const [a, b] = room.players;
    if (a.finished && b.finished) {
      if (room.finishTimer) { clearTimeout(room.finishTimer); room.finishTimer = null; }
      return finish(room);
    }
    // Bounded tie-tolerance window (250ms) to allow delayed/reordered photo-finish packets to arrive
    if ((a.crossedFinish || b.crossedFinish) && !room.finishTimer) {
      room.finishTimer = setTimeout(() => {
        room.finishTimer = null;
        if (room.phase === 'RUNNING') finish(room);
      }, 250);
      room.finishTimer.unref();
    }
  };
  const newCode = () => {
    let code;
    do { code = Array.from(randomBytes(6), byte => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join(''); }
    while (rooms.has(code));
    return code;
  };
  const onUpgrade = (request, socket, head) => {
    if (request.url?.split('?')[0] !== '/race/ws') return;
    let sameOrigin = false;
    try {
      const origin = new URL(request.headers.origin);
      sameOrigin = ['http:', 'https:'].includes(origin.protocol) && origin.host === request.headers.host;
    } catch { /* Browsers must send the same site's Origin. */ }
    const ip = socket.remoteAddress;
    if (!sameOrigin || clients.size >= maxClients || [...clients].filter(c => c.ip === ip).length >= 8) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return;
    }
    wss.handleUpgrade(request, socket, head, ws => wss.emit('connection', ws, request));
  };
  httpServer.on('upgrade', onUpgrade);
  wss.on('connection', (ws, request) => {
    const now = Date.now();
    const client = { ws, ip: request.socket.remoteAddress, id: randomBytes(8).toString('hex'),
      room: null, hello: false, connectedAt: now, lastSeen: now, budgetAt: now, messages: 0 };
    clients.add(client);
    ws.on('error', () => { /* close/heartbeat performs cleanup; never throw from socket errors. */ });
    ws.on('pong', () => { client.lastSeen = Date.now(); });
    ws.on('close', () => { leave(client); clients.delete(client); });
    ws.on('message', (data, isBinary) => {
      const now = Date.now();
      if (now - client.budgetAt >= 1000) { client.budgetAt = now; client.messages = 0; }
      if (++client.messages > 30) return ws.close(1008, 'Too many messages');
      let msg;
      try { if (isBinary) throw new Error(); msg = JSON.parse(data.toString()); }
      catch { return ws.close(1008, 'Invalid message'); }
      if (!msg || typeof msg !== 'object' || Array.isArray(msg) || typeof msg.type !== 'string') {
        return ws.close(1008, 'Invalid message');
      }
      client.lastSeen = now;
      if (msg.type === 'hello') {
        if (client.hello) return ws.close(1008, 'Handshake already completed');
        if (msg.protocol !== PROTOCOL || msg.buildId !== buildId || msg.course !== COURSE) {
          error(client, 'Game versions differ. Close all game tabs, reopen the current build, and try again.');
          return ws.close(1008, 'Version mismatch');
        }
        client.hello = true;
        send(client, { type: 'hello', id: client.id, serverNow: now }); return;
      }
      if (!client.hello) return ws.close(1008, 'Handshake required');
      if (msg.type === 'ping') { send(client, { type: 'pong', serverNow: now }); return; }
      if (msg.type === 'leave') { leave(client); return; }
      if (msg.type === 'create' || msg.type === 'join') {
        if (client.room) return error(client, 'Leave your current room first.');
        let room;
        if (msg.type === 'create') {
          if (rooms.size >= maxRooms) return error(client, 'All rooms are busy. Try again shortly.');
          room = { code: newCode(), phase: 'LOBBY', players: [], round: 0, seed: 0,
            startAt: 0, updatedAt: now, winner: null, reason: '' };
          rooms.set(room.code, room);
        } else {
          if (typeof msg.code !== 'string' || !/^[A-HJ-NP-Z2-9]{6}$/.test(msg.code)) {
            return error(client, 'Enter the six-character room code.');
          }
          room = rooms.get(msg.code);
          if (!room) return error(client, 'Room not found or expired. Ask your friend for a new room.');
          if (room.players.length >= 2) return error(client, 'That room already has two players.');
          if (room.phase !== 'LOBBY') return error(client, 'That race has already started.');
        }
        Object.assign(client, { room, ready: false, distance: 0, finished: false, started: false, prepared: false,
          crossedFinish: false, finishTime: undefined, hearts: RACE_MAX_HEARTS });
        room.players.push(client); room.updatedAt = now;
        broadcast(room); return;
      }
      const room = client.room;
      if (!room) {
        // In-flight round packets can arrive just after cancellation; preserve its reason.
        if (['progress', 'prepared', 'started', 'ready', 'abort'].includes(msg.type)) return;
        return error(client, 'Create or join a room first.');
      }
      if (msg.type === 'abort') return cancel(room, 'Race interrupted by a player. No winner was awarded.');
      if (msg.type === 'ready') {
        if (!['LOBBY', 'RESULT'].includes(room.phase) || typeof msg.ready !== 'boolean') return;
        client.ready = msg.ready; room.updatedAt = now;
        if (room.players.length === 2 && room.players.every(p => p.ready)) {
          room.phase = 'PREPARING'; room.seed = randomInt(1, 0x7fffffff); room.round++;
          room.winner = null; room.reason = ''; room.startAt = 0;
          room.players.forEach(p => Object.assign(p, { distance: 0, finished: false, started: false, prepared: false,
            crossedFinish: false, finishTime: undefined, hearts: RACE_MAX_HEARTS, lastProgress: now }));
        }
        broadcast(room); return;
      }
      if (msg.round !== room.round) return; // Ignore late frames from an earlier match.
      if (msg.type === 'prepared' && room.phase === 'PREPARING') {
        client.prepared = true;
        if (room.players.every(p => p.prepared)) {
          room.phase = 'COUNTDOWN'; room.startAt = now + countdownMs; room.updatedAt = now;
          broadcast(room);
        }
        return;
      }
      if (msg.type === 'started' && ['COUNTDOWN', 'RUNNING'].includes(room.phase)) {
        if (now < room.startAt - 150 || now > room.startAt + 3000) return cancel(room, 'The start could not be synchronized. Please try a new race.');
        if (!client.started) { client.started = true; client.startedAt = now; client.lastProgress = now; }
        if (room.players.every(p => p.started)) { room.phase = 'RUNNING'; broadcast(room); }
        return;
      }
      if (msg.type === 'test_time_warp') {
        if (!allowTestHooks || !client.started) return;
        const seconds = typeof msg.seconds === 'number' && Number.isFinite(msg.seconds) ? Math.min(Math.max(msg.seconds, 0), 120) : 55;
        client.startedAt -= seconds * 1000;
        if (typeof msg.distance === 'number' && Number.isFinite(msg.distance) && msg.distance >= client.distance) {
          client.distance = Math.min(msg.distance, raceDistance);
        }
        client.lastProgress = now;
        return;
      }
      if (msg.type === 'progress' && ['COUNTDOWN', 'RUNNING'].includes(room.phase) && client.started && !client.finished) {
        const distance = msg.distance;
        const elapsed = Math.max(0, (now - client.startedAt) / 1000);
        const deltaTime = Math.max(0, (now - client.lastProgress) / 1000);
        if (typeof distance !== 'number' || !Number.isFinite(distance) || distance < client.distance ||
          distance > elapsed * 28 + 3 || distance > client.distance + Math.max(0.25, deltaTime) * 28 + 4 || typeof msg.finished !== 'boolean') {
          return cancel(room, 'A run sent invalid progress. No winner was awarded.');
        }
        if (msg.pose !== undefined && (!validRivalPose(msg.pose) ||
          (msg.hasRig !== undefined && typeof msg.hasRig !== 'boolean'))) {
          return cancel(room, 'A run sent an invalid visual pose. No winner was awarded.');
        }
        if (msg.hearts !== undefined) {
          if (typeof msg.hearts !== 'number' || !Number.isInteger(msg.hearts) || msg.hearts < 0 || msg.hearts > RACE_MAX_HEARTS) {
            return cancel(room, 'A run sent invalid progress. No winner was awarded.');
          }
          client.hearts = msg.hearts;
        }
        client.distance = distance; client.finished = msg.finished; client.lastProgress = now;
        // A finish only counts at the finish distance; the claim flag alone is not trusted.
        if (distance >= raceDistance && !client.crossedFinish) { // clients report exactly the course length
          client.crossedFinish = true;
          client.finished = true;
          const serverFinishTime = Math.max(0, now - room.startAt);
          // Clients time the crossing on their fixed 120 Hz race clock (ms since start), which removes
          // network delay from photo finishes. It can only be earlier than the server's receive time
          // by plausible latency (1.5 s), and not meaningfully later. Not anti-cheat; friend races only.
          if (typeof msg.finishTime === 'number' && Number.isFinite(msg.finishTime) &&
            msg.finishTime <= serverFinishTime + 250 && msg.finishTime >= serverFinishTime - 1500) {
            client.finishTime = msg.finishTime;
          } else {
            client.finishTime = serverFinishTime;
          }
        }
        // Forward only whitelisted, validated visual data to the other player in this room.
        if (msg.pose !== undefined) for (const peer of room.players) if (peer !== client) {
          send(peer, { type: 'rival', round: room.round, playerId: client.id, distance,
            finished: client.finished, sampleTime: now, pose: msg.pose, hasRig: msg.hasRig === true,
            boosted: msg.boosted === true, hearts: client.hearts });
        }
        if (client.finished) broadcast(room);
        maybeFinish(room); return;
      }
    });
  });
  const timer = setInterval(() => {
    const now = Date.now();
    for (const client of clients) {
      if ((!client.hello && now - client.connectedAt > 5000) || now - client.lastSeen > staleMs) { client.ws.terminate(); continue; }
      if (now - client.lastSeen > 3000) client.ws.ping();
    }
    for (const room of rooms.values()) {
      if (['LOBBY', 'RESULT'].includes(room.phase) && now - room.updatedAt > idleMs) {
        cancel(room, 'This room expired. Create a new room to race again.');
      } else if (room.phase === 'PREPARING' && now - room.updatedAt > 12_000) {
        cancel(room, 'A player could not prepare the course. Please try again.');
      } else if (room.phase === 'COUNTDOWN' && now > room.startAt + 3000) {
        cancel(room, 'A player missed the start. No winner was awarded.');
      } else if (room.phase === 'RUNNING') {
        if (room.players.some(p => !p.finished && now - p.lastProgress > staleMs)) {
          cancel(room, 'Progress updates stopped. No winner was awarded.');
        } else if (now - room.startAt > raceMs) {
          // A bounded local test match; compare only distances actually received.
          room.players.forEach(p => { p.finished = true; }); finish(room, true);
        } else broadcast(room);
      }
    }
  }, tickMs);
  timer.unref();
  const close = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer); httpServer.off('upgrade', onUpgrade);
    for (const room of rooms.values()) cancel(room, 'Race server stopped. No winner was awarded.');
    for (const client of clients) client.ws.terminate();
    wss.close();
  };
  httpServer.once('close', close);
  return { close, rooms, clients };
}
