import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import WebSocket from 'ws';
import { attachRaceServer, COURSE, PROTOCOL, RIVAL_POSE_SIZE, validRivalPose, RACE_DISTANCE, RACE_MAX_HEARTS, TIE_TOLERANCE_MS } from '../server/race-server.mjs';

async function fixture(t, options = {}) {
  const server = createServer((_, res) => res.end('race test'));
  const race = attachRaceServer(server, { buildId: 'test-build', countdownMs: 160, tickMs: 20, ...options });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const sockets = [];
  t.after(async () => { sockets.forEach(ws => ws.terminate()); race.close(); server.close(); await once(server, 'close'); });
  async function client({ handshake = true, version = 'test-build' } = {}) {
    const ws = new WebSocket(origin.replace('http:', 'ws:') + '/race/ws', { origin }); sockets.push(ws);
    const inbox = [];
    ws.on('message', data => inbox.push(JSON.parse(data)));
    await once(ws, 'open');
    const send = msg => ws.send(JSON.stringify(msg));
    const wait = async (predicate, timeout = 2000) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        const index = inbox.findIndex(predicate);
        if (index >= 0) return inbox.splice(index, 1)[0];
        await new Promise(resolve => setTimeout(resolve, 5));
      }
      throw new Error(`Timed out waiting for message; inbox ${JSON.stringify(inbox)}`);
    };
    const result = { ws, send, wait, inbox };
    if (handshake) {
      send({ type: 'hello', protocol: PROTOCOL, buildId: version, course: COURSE });
      if (version === 'test-build') result.id = (await wait(m => m.type === 'hello')).id;
    }
    return result;
  }
  async function pair() {
    const a = await client(), b = await client();
    a.send({ type: 'create' });
    const room = await a.wait(m => m.type === 'room');
    b.send({ type: 'join', code: room.code });
    await a.wait(m => m.type === 'room' && m.players.length === 2);
    await b.wait(m => m.type === 'room');
    return { a, b, code: room.code };
  }
  async function start(a, b, afterRound = 0) {
    a.send({ type: 'ready', ready: true }); b.send({ type: 'ready', ready: true });
    const room = await a.wait(m => m.type === 'room' && m.phase === 'PREPARING' && m.round > afterRound);
    a.send({ type: 'prepared', round: room.round }); b.send({ type: 'prepared', round: room.round });
    const countdown = await a.wait(m => m.type === 'room' && m.phase === 'COUNTDOWN' && m.round === room.round);
    await new Promise(resolve => setTimeout(resolve, Math.max(0, countdown.startAt - Date.now())));
    a.send({ type: 'started', round: room.round }); b.send({ type: 'started', round: room.round });
    await a.wait(m => m.type === 'room' && m.phase === 'RUNNING' && m.round === room.round);
    return room.round;
  }
  return { client, pair, start, race, origin };
}

test('private room, capacity, invalid code and build mismatch', async t => {
  const f = await fixture(t);
  const { code } = await f.pair();
  const c = await f.client();
  c.send({ type: 'join', code });
  assert.match((await c.wait(m => m.type === 'error')).message, /two players/);
  c.send({ type: 'join', code: '../bad' });
  assert.match((await c.wait(m => m.type === 'error')).message, /six-character/);
  c.send({ type: 'join', code: 'ZZZZZZ' });
  assert.match((await c.wait(m => m.type === 'error')).message, /not found/);
  const mismatch = await f.client({ version: 'old-build' });
  assert.match((await mismatch.wait(m => m.type === 'error')).message, /versions differ/);
});

test('ready/prepared/start/progress, survivor continues after early catch, and mutual rematch isolate rounds', async t => {
  const f = await fixture(t);
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  a.send({ type: 'progress', round, distance: 0.5, finished: true, hearts: 0 });
  b.send({ type: 'progress', round, distance: 0.7, finished: false, hearts: 2 });
  // Survivor b must keep running after a is caught; no premature RESULT packet.
  await new Promise(resolve => setTimeout(resolve, 120));
  assert.equal(a.inbox.some(m => m.type === 'room' && m.phase === 'RESULT'), false);
  const running = await a.wait(m => m.type === 'room' && m.phase === 'RUNNING' && m.players[0].finished && m.players[1].hearts === 2);
  assert.equal(running.players[0].hearts, 0);
  assert.equal(running.players[1].hearts, 2);
  b.send({ type: 'progress', round, distance: 0.9, finished: true, hearts: 0 });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, b.id);
  assert.equal(result.players[0].distance, 0.5);
  a.send({ type: 'ready', ready: true });
  const waiting = await a.wait(m => m.type === 'room' && m.phase === 'RESULT' && m.players[0].ready);
  assert.equal(waiting.round, round); assert.equal(waiting.players[1].ready, false);
  const nextRound = await f.start(a, b, round);
  assert.equal(nextRound, round + 1);
  const resetRoom = await a.wait(m => m.type === 'room' && m.phase === 'RUNNING' && m.round === nextRound);
  assert.equal(resetRoom.players[0].hearts, RACE_MAX_HEARTS);
  assert.equal(resetRoom.players[1].hearts, RACE_MAX_HEARTS);
  a.send({ type: 'progress', round, distance: 999999, finished: true });
  a.send({ type: 'progress', round: nextRound, distance: 0.55, finished: true });
  b.send({ type: 'progress', round: nextRound, distance: 0.59, finished: true });
  const tie = await a.wait(m => m.type === 'room' && m.phase === 'RESULT' && m.round === nextRound);
  assert.equal(tie.winner, null);
});

test('disconnect during countdown cancels both sides without a winner and releases room', async t => {
  const f = await fixture(t);
  const { a, b } = await f.pair();
  a.send({ type: 'ready', ready: true }); b.send({ type: 'ready', ready: true });
  await a.wait(m => m.type === 'room' && m.phase === 'PREPARING');
  b.ws.close();
  assert.match((await a.wait(m => m.type === 'cancelled')).reason, /No winner/);
  assert.equal(f.race.rooms.size, 0);
  a.send({ type: 'create' }); assert.equal((await a.wait(m => m.type === 'room')).phase, 'LOBBY');
});

test('forged/nonfinite/regressing progress cancels a casual race', async t => {
  for (const distance of [999999, null, -1]) {
    const f = await fixture(t);
    const { a, b } = await f.pair(); const round = await f.start(a, b);
    a.send({ type: 'progress', round, distance, finished: true });
    assert.match((await b.wait(m => m.type === 'cancelled')).reason, /invalid progress/);
  }
});

test('origin, binary, oversized payload, missing handshake and message flood rejected', async t => {
  const f = await fixture(t);
  const badOrigin = new WebSocket(f.origin.replace('http:', 'ws:') + '/race/ws', { origin: 'https://elsewhere.example' });
  assert.match((await once(badOrigin, 'error'))[0].message, /403/);
  for (const kind of ['binary', 'oversized', 'handshake', 'flood', 'malformed']) {
    const c = await f.client({ handshake: kind !== 'handshake' });
    const closed = once(c.ws, 'close');
    if (kind === 'binary') c.ws.send(Buffer.from('x'));
    if (kind === 'oversized') c.ws.send('x'.repeat(2000));
    if (kind === 'handshake') c.send({ type: 'create' });
    if (kind === 'flood') for (let i = 0; i < 40; i++) c.send({ type: 'ping' });
    if (kind === 'malformed') c.ws.send('{oops');
    const [code] = await closed;
    assert.ok([1008, 1009].includes(code), `${kind}: ${code}`);
  }
});

test('idle expiry, resource cap and explicit interruption are bounded', async t => {
  const f = await fixture(t, { idleMs: 100, maxRooms: 1 });
  const a = await f.client(), b = await f.client();
  a.send({ type: 'create' }); await a.wait(m => m.type === 'room');
  b.send({ type: 'create' }); assert.match((await b.wait(m => m.type === 'error')).message, /busy/);
  assert.match((await a.wait(m => m.type === 'cancelled')).reason, /expired/);
  const pair = await f.pair();
  pair.a.send({ type: 'abort' });
  assert.match((await pair.b.wait(m => m.type === 'cancelled')).reason, /No winner/);
  assert.equal(f.race.rooms.size, 0);
});

test('live sockets cannot hide stalled race progress behind heartbeat messages', async t => {
  const f = await fixture(t, { staleMs: 600 });
  const { a, b } = await f.pair(); const round = await f.start(a, b);
  const heartbeat = setInterval(() => { a.send({ type: 'ping' }); b.send({ type: 'ping' }); }, 100);
  t.after(() => clearInterval(heartbeat));
  a.send({ type: 'progress', round, distance: 0.2, finished: false });
  b.send({ type: 'progress', round, distance: 0.2, finished: false });
  assert.match((await b.wait(m => m.type === 'cancelled')).reason, /Progress updates stopped/);
});

test('race time cap settles only reported progress and identifies the time limit', async t => {
  const f = await fixture(t, { raceMs: 800 });
  const { a, b } = await f.pair(); const round = await f.start(a, b);
  a.send({ type: 'progress', round, distance: 0.5, finished: false });
  b.send({ type: 'progress', round, distance: 0.7, finished: false });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, b.id); assert.match(result.reason, /Time limit reached/);
});

test('separate private rooms do not receive another race’s result', async t => {
  const f = await fixture(t);
  const one = await f.pair(), two = await f.pair();
  const round = await f.start(one.a, one.b);
  one.a.send({ type: 'progress', round, distance: 0.1, finished: true });
  one.b.send({ type: 'progress', round, distance: 0.2, finished: true });
  await one.a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(f.race.rooms.get(two.code).phase, 'LOBBY');
  assert.equal(two.a.inbox.some(m => m.phase === 'RESULT'), false);
});

test('an early start cancels rather than granting a head start', async t => {
  const f = await fixture(t, { countdownMs: 1000 });
  const { a, b } = await f.pair();
  a.send({ type: 'ready', ready: true }); b.send({ type: 'ready', ready: true });
  const room = await a.wait(m => m.type === 'room' && m.phase === 'PREPARING');
  a.send({ type: 'prepared', round: room.round }); b.send({ type: 'prepared', round: room.round });
  await a.wait(m => m.type === 'room' && m.phase === 'COUNTDOWN');
  a.send({ type: 'started', round: room.round });
  assert.match((await b.wait(m => m.type === 'cancelled')).reason, /synchronized/);
});

// T043: visual payloads must be bounded, isolated to the peer and harmless to outcomes.
const validPose = () => Array.from({ length: RIVAL_POSE_SIZE }, (_, i) => i % 7 === 6 ? 1 : 0);
test('live pose forwards only to the room peer, preserves distance and fits the payload budget', async t => {
  const f = await fixture(t);
  const { a, b } = await f.pair(); const other = await f.pair();
  const round = await f.start(a, b);
  const pose = validPose(); pose[0] = 2; pose[1] = 2.1;
  a.send({ type: 'progress', round, distance: 0.2, finished: false, pose, playerId: 'forged-id' });
  const rival = await b.wait(m => m.type === 'rival');
  assert.equal(rival.playerId, a.id); assert.equal(rival.distance, 0.2); assert.deepEqual(rival.pose, pose);
  assert.equal(a.inbox.some(m => m.type === 'rival'), false);
  assert.equal(other.a.inbox.some(m => m.type === 'rival'), false);
  assert.ok(Buffer.byteLength(JSON.stringify({ type: 'progress', round, distance: 123456.789, finished: false,
    pose: pose.map((value, index) => index % 7 < 3 ? -3.999 : -0.999) })) < 1024);
  a.send({ type: 'progress', round, distance: 0.3, finished: true, hearts: 0, pose });
  b.send({ type: 'progress', round, distance: 0.5, finished: false, hearts: 2, pose: validPose() });
  const forwarded = await b.wait(m => m.type === 'rival' && m.finished);
  assert.equal(forwarded.hearts, 0);
  b.send({ type: 'progress', round, distance: 0.7, finished: true, hearts: 0, pose: validPose() });
  assert.equal((await a.wait(m => m.type === 'room' && m.phase === 'RESULT')).winner, b.id);
});

test('survivor keeps running after early catch until crossing finish line', async t => {
  const f = await fixture(t, { raceDistance: 1.2 });
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  a.send({ type: 'progress', round, distance: 0.4, finished: true, crossedFinish: false, hearts: 0 });
  b.send({ type: 'progress', round, distance: 0.8, finished: false, hearts: 1 });
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(b.inbox.some(m => m.type === 'room' && m.phase === 'RESULT'), false);
  await new Promise(resolve => setTimeout(resolve, 60));
  b.send({ type: 'progress', round, distance: 1.2, finished: true, crossedFinish: true, hearts: 1 });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, b.id);
  assert.match(result.reason, /First to the finish line/);
});

test('invalid hearts values cancel race without a winner', async t => {
  for (const hearts of [-1, 4, 1.5, '3']) {
    const f = await fixture(t);
    const { a, b } = await f.pair();
    const round = await f.start(a, b);
    a.send({ type: 'progress', round, distance: 0.2, finished: false, hearts });
    assert.match((await b.wait(m => m.type === 'cancelled')).reason, /invalid progress/);
  }
});

test('invalid pose shapes, values, transforms and quaternions are rejected without a winner', async t => {
  assert.equal(validRivalPose(validPose()), true);
  const badX = validPose(); badX[0] = 10;
  const badHeight = validPose(); badHeight[1] = 7;
  const badQuaternion = validPose(); badQuaternion[6] = 0;
  const badJoint = validPose(); badJoint[14] = 9;
  const badType = validPose(); badType[20] = '1';
  const nonfinite = validPose(); nonfinite[30] = Infinity;
  for (const pose of [null, {}, [], validPose().slice(1), badX, badHeight, badQuaternion, badJoint, badType, nonfinite]) {
    assert.equal(validRivalPose(pose), false);
  }
  const f = await fixture(t); const { a, b } = await f.pair(); const round = await f.start(a, b);
  a.send({ type: 'progress', round, distance: 0.2, finished: false, pose: badQuaternion });
  assert.match((await b.wait(m => m.type === 'cancelled')).reason, /invalid visual pose/);
});

test('late pose packets after cancellation cannot overwrite the cancellation reason', async t => {
  const f = await fixture(t); const { a, b } = await f.pair(); const round = await f.start(a, b);
  a.send({ type: 'abort' }); await a.wait(m => m.type === 'cancelled');
  a.send({ type: 'progress', round, distance: 0.1, finished: false, pose: validPose() });
  a.send({ type: 'prepared', round }); a.send({ type: 'ping' });
  await a.wait(m => m.type === 'pong');
  assert.equal(a.inbox.some(m => m.type === 'error'), false);
});

// T044: Finish-line comparison, tie detection, speed envelopes and race outcomes.
test('crossing finish line awards first-to-finish with finish time and reason', async t => {
  const f = await fixture(t, { raceDistance: 1.2 }); // short course for a fast test
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  await new Promise(r => setTimeout(r, 80));
  a.send({ type: 'progress', round, distance: 1.5, finished: true, crossedFinish: true });
  b.send({ type: 'progress', round, distance: 1.0, finished: false });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, a.id);
  assert.match(result.reason, /First to the finish line/);
  assert.equal(result.players[0].crossedFinish, true);
});

test('photo finish tie detection when both finish within tie tolerance', async t => {
  const f = await fixture(t, { raceDistance: 1 }); // short course for a fast test
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  await new Promise(r => setTimeout(r, 60));
  a.send({ type: 'progress', round, distance: 1.5, finished: true, crossedFinish: true });
  b.send({ type: 'progress', round, distance: 1.5, finished: true, crossedFinish: true });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, null);
  assert.match(result.reason, /Photo finish tie/);
});

test('finisher beats caught player regardless of distance difference', async t => {
  const f = await fixture(t, { raceDistance: 1 }); // short course for a fast test
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  a.send({ type: 'progress', round, distance: 0.5, finished: true, crossedFinish: false });
  b.send({ type: 'progress', round, distance: 1.0, finished: true, crossedFinish: true });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, b.id);
  assert.match(result.reason, /First to the finish line/);
});

test('speed boost progress up to 26 m/s is accepted within speed envelope', async t => {
  const f = await fixture(t);
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  await new Promise(r => setTimeout(r, 150));
  a.send({ type: 'progress', round, distance: 2.5, finished: false, boosted: true, pose: validPose() });
  const rival = await b.wait(m => m.type === 'rival');
  assert.equal(rival.boosted, true);
  assert.equal(rival.distance, 2.5);
});

// T047: finishes need the finish distance, test hooks are off by default, and client race clocks decide photo finishes.
test('a finish claim short of the finish distance does not count', async t => {
  const f = await fixture(t);
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  a.send({ type: 'progress', round, distance: 1.5, finished: true, crossedFinish: true });
  b.send({ type: 'progress', round, distance: 1.0, finished: true });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.players.find(p => p.id === a.id).crossedFinish, false);
  assert.equal(result.winner, a.id);
  assert.match(result.reason, /Farthest distance wins/);
});

test('test_time_warp is ignored unless test hooks are enabled', async t => {
  const f = await fixture(t, { allowTestHooks: false });
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  a.send({ type: 'test_time_warp', round, seconds: 60, distance: 1100 });
  a.send({ type: 'progress', round, distance: 1110, finished: false });
  const cancelled = await b.wait(m => m.type === 'cancelled');
  assert.match(cancelled.reason, /invalid progress/);
});

test('photo finish uses the clients race clocks, not packet arrival order', async t => {
  const f = await fixture(t, { raceDistance: 1 });
  const { a, b } = await f.pair();
  const round = await f.start(a, b);
  await new Promise(r => setTimeout(r, 60));
  a.send({ type: 'progress', round, distance: 1.2, finished: true, finishTime: 120 });
  await new Promise(r => setTimeout(r, 30));
  b.send({ type: 'progress', round, distance: 1.2, finished: true, finishTime: 40 });
  const result = await a.wait(m => m.type === 'room' && m.phase === 'RESULT');
  assert.equal(result.winner, b.id);
});
