import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPairServer } from '../src/platform/wa/pairServer.js';

const KEY = 'test-pair-key-1234567890';

function fakeSession(state = 'awaiting-pair', qr = '2@abcdef,token,token,1,') {
  return { state, qr, fatal: null, registered: false };
}

async function withServer(fn) {
  const pair = createPairServer({ key: KEY, log: () => {} });
  await pair.listen(0);
  const port = pair.server.address().port;
  const base = 'http://127.0.0.1:' + port;
  try { await fn(pair, base); }
  finally { await pair.close(); }
}

test('attach() makes the live session QR visible on /pair/snap', async () => {
  await withServer(async (pair, base) => {
    // Before attach (src/wa.js boots the server before openSession resolves), no QR is expected.
    const before = await (await fetch(base + '/pair/snap?key=' + KEY)).json();
    assert.equal(before.qr, null);
    assert.equal(before.state, 'connecting');

    const session = fakeSession();
    pair.attach(session);

    const after = await (await fetch(base + '/pair/snap?key=' + KEY)).json();
    assert.equal(after.state, 'awaiting-pair');
    assert.match(after.qr, /^data:image\/svg\+xml;base64,/);

    // Snapshot reads the live session, not a copy taken at attach() time.
    session.state = 'open';
    session.qr = null;
    const linked = await (await fetch(base + '/pair/snap?key=' + KEY)).json();
    assert.equal(linked.state, 'open');
    assert.equal(linked.qr, null);
  });
});

test('/health reflects the attached session and /pair enforces the key', async () => {
  await withServer(async (pair, base) => {
    assert.equal((await fetch(base + '/health')).status, 200);
    assert.equal((await fetch(base + '/pair')).status, 404);
    assert.equal((await fetch(base + '/pair?key=wrong')).status, 404);
    assert.equal((await fetch(base + '/pair/snap?key=wrong')).status, 404);
    assert.equal((await fetch(base + '/pair?key=' + KEY)).status, 200);

    pair.attach(fakeSession());
    const health = await (await fetch(base + '/health')).text();
    assert.match(health, /state=awaiting-pair/);
  });
});
