import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, register } from './helpers.js';
import { createWaAdapter } from '../src/platform/wa/adapter.js';

test('captain display name from WhatsApp is stored and used for tags', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Senku');
  game.handle({ channel: 'dm', senderId: 'u1', text: '!help', pushName: 'senku' });
  assert.equal(game.state.players.u1.waName, 'senku');
  game.handle({ channel: 'dm', senderId: 'u1', text: '!help', pushName: '@Bad\u0007Name' });
  assert.equal(game.state.players.u1.waName, 'BadName');
});

test('adapter: first reply quotes the captain message; display name is passed through', async () => {
  const sent = [];
  const sock = { sendMessage: async (jid, content, opt) => { sent.push({ jid, content, opt }); return {}; } };
  const seen = [];
  const game = {
    handle: (args) => { seen.push(args); return [{ channel: 'dm', to: '2348000000002@s.whatsapp.net', text: 'Hello' }]; },
    tick: () => [],
  };
  const adapter = createWaAdapter({ getSock: () => sock, game, getGeneralJid: () => null, getSea1Jid: () => null, sendGapMs: 0, log: () => {} });
  const msg = { key: { remoteJid: '2348000000002@s.whatsapp.net', id: 'm1', fromMe: false }, message: { conversation: '!help' }, pushName: 'Senku' };
  await adapter.onUpsert(msg, 'notify');
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(seen[0].pushName, 'Senku');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].opt.quoted, msg);
});
