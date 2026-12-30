// The First Sea group JID is found from the invite link on connect, so joins start the tour without manual setup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createConfig } from '../src/platform/config.js';
import { resolveSea1Group } from '../src/platform/wa/sea1Group.js';

const SEA = '120363000000000099@g.us';
const LINK = 'https://chat.whatsapp.com/ENUcLzOFs5j1UBQ20y2gci?s=cl&p=i&iam=2';
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sea1-'));
const fakeSock = (result) => ({ codes: [], async groupGetInviteInfo(code) { this.codes.push(code); if (result instanceof Error) throw result; return result; } });

test('no group set: the JID is looked up from the invite link and saved', async () => {
  const config = createConfig({ dataDir: dir(), env: {} });
  config.set('sea1_invite', LINK);
  const sock = fakeSock({ id: SEA, subject: 'First Sea' });
  const jid = await resolveSea1Group({ sock, config });
  assert.equal(jid, SEA);
  assert.deepEqual(sock.codes, ['ENUcLzOFs5j1UBQ20y2gci'], 'looked up by the invite code, without the tracking part');
  assert.equal(config.get('sea1_group').value, SEA);
});

test('a group already set (env or saved) is kept and no lookup is made', async () => {
  const config = createConfig({ dataDir: dir(), env: { SEA1_GROUP_JID: SEA } });
  config.set('sea1_invite', LINK);
  const sock = fakeSock({ id: '120363000000000077@g.us' });
  assert.equal(await resolveSea1Group({ sock, config }), SEA);
  assert.equal(sock.codes.length, 0);
});

test('no invite link set: nothing is looked up and nothing is saved', async () => {
  const config = createConfig({ dataDir: dir(), env: {} });
  const sock = fakeSock({ id: SEA });
  assert.equal(await resolveSea1Group({ sock, config }), null);
  assert.equal(sock.codes.length, 0);
  assert.equal(config.get('sea1_group'), null);
});

test('a failed lookup or an unexpected reply saves nothing', async () => {
  const config = createConfig({ dataDir: dir(), env: {} });
  config.set('sea1_invite', LINK);
  assert.equal(await resolveSea1Group({ sock: fakeSock(new Error('not found')), config }), null);
  assert.equal(await resolveSea1Group({ sock: fakeSock({ id: 'not-a-jid' }), config }), null);
  assert.equal(config.get('sea1_group'), null);
});
