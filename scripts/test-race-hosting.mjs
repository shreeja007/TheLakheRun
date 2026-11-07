import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { resolve } from 'node:path';
import WebSocket from 'ws';

const evidence = resolve(process.env.HOSTING_EVIDENCE_DIR || 'reports/evidence/T042');
mkdirSync(evidence, { recursive: true });
const results = [];
for (const mode of ['built', 'dev', 'preview']) test(`${mode} serves the game and connects the matching private-room service`, async t => {
  const reserve = createServer(); reserve.listen(0, '127.0.0.1'); await once(reserve, 'listening');
  const port = reserve.address().port; await new Promise(resolve => reserve.close(resolve));
  const args = mode === 'built' ? ['server/index.mjs', '--port', String(port)]
    : ['node_modules/vite/bin/vite.js', ...(mode === 'preview' ? ['preview'] : []), '--host', '127.0.0.1', '--port', String(port), '--strictPort'];
  const child = spawn(process.execPath, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = ''; child.stdout.on('data', chunk => { output += chunk; }); child.stderr.on('data', chunk => { output += chunk; });
  t.after(async () => {
    if (child.exitCode === null) { const closed = once(child, 'close'); child.kill(); await closed; }
  });
  const origin = `http://127.0.0.1:${port}`;
  let response;
  for (let i = 0; i < 100; i++) {
    try { response = await fetch(origin); if (response.ok) break; } catch {}
    if (child.exitCode !== null) throw new Error(output);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(response?.ok, output);
  assert.match(await response.text(), /btn-friend-race/);
  let buildId;
  if (mode === 'dev') {
    // Vite 6 installs development defines through its environment module.
    const source = await (await fetch(origin + '/@vite/env')).text();
    buildId = source.match(/__RACE_BUILD__["']?\s*:\s*["']([a-f0-9]{16})["']/)?.[1];
    assert.ok(buildId, source.split('\n').filter(line => /RACE_BUILD/.test(line)).join('\n'));
  } else {
    buildId = (await (await fetch(origin + '/race-build.json')).json()).buildId;
    assert.equal(buildId, JSON.parse(readFileSync('dist/race-build.json', 'utf8')).buildId);
  }
  const socket = new WebSocket(origin.replace('http:', 'ws:') + '/race/ws', { origin });
  await once(socket, 'open');
  const hello = once(socket, 'message');
  socket.send(JSON.stringify({ type: 'hello', protocol: 1, course: 'friend-race-v1', buildId }));
  assert.equal(JSON.parse((await hello)[0]).type, 'hello');
  const room = once(socket, 'message'); socket.send(JSON.stringify({ type: 'create' }));
  assert.match(JSON.parse((await room)[0]).code, /^[A-HJ-NP-Z2-9]{6}$/);
  const closed = once(socket, 'close'); socket.close(); await closed;
  if (mode === 'built') {
    for (const path of ['/server/index.mjs', '/AGENTS.md', '/.env', '/..%2fAGENTS.md', '/%2e%2e%5cAGENTS.md']) {
      assert.equal((await fetch(origin + path)).status, 404, path);
    }
    assert.equal((await fetch(origin, { method: 'POST' })).status, 405);
    assert.equal((await fetch(origin + '/sw.js')).headers.get('cache-control'), 'no-cache');
    const head = await fetch(origin, { method: 'HEAD' });
    assert.equal(head.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(await head.text(), '');
  }
  results.push({ mode, buildId, http: 'passed', websocketRoom: 'passed', sourceIsolation: mode === 'built' ? 'passed' : 'development tools intentionally serve source' });
  writeFileSync(resolve(evidence, 'hosting-verification.json'), JSON.stringify(results, null, 2));
});
