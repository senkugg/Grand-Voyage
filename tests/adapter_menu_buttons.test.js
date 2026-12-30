import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, register } from './helpers.js';
import { createWaAdapter } from '../src/platform/wa/adapter.js';

const GROUP = '120363000000000000@g.us';
const PLAYER = '2348022222222@s.whatsapp.net';

// Real adapter, fake socket: checks what Baileys is actually asked to send for a menu.
function rig() {
  const sent = [];
  const logs = [];
  const sock = { async sendMessage(jid, content) { sent.push({ jid, content }); return { key: { id: 'x' + sent.length } }; } };
  const game = makeGame().game;
  const adapter = createWaAdapter({ getSock: () => sock, game, getGeneralJid: () => GROUP, assetRoot: process.cwd(), log: (m) => logs.push(m), sendGapMs: 0 });
  const drain = async () => { for (let i = 0; i < 200 && adapter._queues.size; i++) await new Promise((r) => setTimeout(r, 25)); await new Promise((r) => setTimeout(r, 10)); };
  return { sent, logs, adapter, game, drain };
}

test('adapter sends the island menu as replyButtons (not numbered text) with menu:<key> ids', async () => {
  const { sent, adapter, game, drain } = rig();
  register(game, PLAYER, '1', 'Ada Ross');   // registration done directly on the game
  await adapter.onUpsert({ key: { remoteJid: PLAYER, id: 'm1', fromMe: false }, message: { conversation: '!island' } }, 'notify');
  await drain();
  const menu = sent.map((s) => s.content).find((c) => c.replyButtons);
  assert.ok(menu, 'a message with replyButtons was sent');
  assert.ok(menu.replyButtons.buttons.length >= 3 && menu.replyButtons.buttons.length <= 10);
  assert.ok(menu.replyButtons.buttons.every((b) => /^menu:/.test(b.id)));
  assert.ok(!sent.some((s) => s.content.text && /Reply with a number/.test(s.content.text)), 'no numbered fallback sent');
});
