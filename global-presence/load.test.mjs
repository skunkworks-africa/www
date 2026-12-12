import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

// Deliberately bounded, loopback-only static delivery smoke test. Not a CDN benchmark.
const assets = [
  ['/global-presence/', 'index.html', 'text/html; charset=utf-8', 32],
  ['/global-presence/presence.css', 'presence.css', 'text/css', 12],
  ['/global-presence/presence.mjs', 'presence.mjs', 'text/javascript', 32],
  ['/global-presence/panels.mjs', 'panels.mjs', 'text/javascript', 16],
  ['/global-presence/panel-i18n.mjs', 'panel-i18n.mjs', 'text/javascript', 12],
  ['/global-presence/map-math.mjs', 'map-math.mjs', 'text/javascript', 8],
  ['/global-presence/markets.mjs', 'markets.mjs', 'text/javascript', 12],
  ['/global-presence/world-geography.json', 'world-geography.json', 'application/json', 256],
];
const workers = 8;
const rounds = 2;
const percentile = (sorted, fraction) => sorted[Math.ceil(sorted.length * fraction) - 1];

test('global presence assets meet size budgets and survive bounded concurrent delivery', { timeout: 30000 }, async t => {
  const routes = new Map();
  let scriptBytes=0;
  for (const [route, filename, type, budgetKiB] of assets) {
    const file = new URL(filename, import.meta.url);
    const body = await readFile(file);
    assert.ok(body.length > 0 && body.length <= budgetKiB * 1024, `${filename}: ${body.length} bytes exceeds budget or is empty`);
    routes.set(route, { file, body, type });
    if(filename.endsWith('.mjs'))scriptBytes+=body.length;
    t.diagnostic(`${filename}: ${body.length} raw bytes; ${gzipSync(body).length} gzip estimate; ${budgetKiB} KiB raw budget`);
  }
  assert.ok(scriptBytes<=56*1024,'Combined map modules exceed 56 KiB');
  t.diagnostic('Combined map modules: '+scriptBytes+' raw bytes; 56 KiB aggregate budget');
  const server = createServer(async (req, res) => {
    const asset = routes.get(req.url);
    if (req.method !== 'GET' || !asset) { res.writeHead(404).end(); return; }
    try {
      const body = await readFile(asset.file);
      res.writeHead(200, { 'Content-Type': asset.type, 'Content-Length': body.length });
      res.end(body);
    } catch { res.writeHead(500).end(); }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const durations = [];
  let bytes = 0;
  const started = performance.now();
  try {
    const outcomes = await Promise.allSettled(Array.from({ length: workers }, async (_, worker) => {
      for (let i = 0; i < assets.length * rounds; i++) {
        const route = assets[(i + worker) % assets.length][0];
        const expected = routes.get(route);
        const before = performance.now();
        const response = await fetch(origin + route, { signal: AbortSignal.timeout(5000), redirect: 'error' });
        assert.equal(response.status, 200, route);
        assert.equal(response.headers.get('content-type'), expected.type, route);
        assert.equal(Number(response.headers.get('content-length')), expected.body.length, route);
        const actual = Buffer.from(await response.arrayBuffer());
        assert.ok(actual.equals(expected.body), `${route}: response bytes differ`);
        durations.push(performance.now() - before);
        bytes += actual.length;
      }
    }));
    const failures = outcomes.filter(outcome => outcome.status === 'rejected');
    assert.equal(failures.length, 0, failures.map(failure => String(failure.reason)).join('\n'));
    assert.equal(durations.length, workers * rounds * assets.length);
    durations.sort((a, b) => a - b);
    const elapsed = performance.now() - started;
    t.diagnostic(`${durations.length} successful requests, ${workers} workers, ${bytes} bytes; p50=${percentile(durations, .5).toFixed(1)}ms p95=${percentile(durations, .95).toFixed(1)}ms; ${(durations.length * 1000 / elapsed).toFixed(1)} requests/s (loopback only)`);
  } finally {
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
  }
});
