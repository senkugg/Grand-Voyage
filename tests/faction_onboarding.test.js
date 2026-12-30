import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateWAMessageContent } from 'baileys';
import { makeGame, say, text } from './helpers.js';
import { FACTION_ARTWORK } from '../src/content/assets.js';
import { composeFactionCard } from '../src/platform/wa/factionCard.js';
import { createWaAdapter, textOf, buttonOf } from '../src/platform/wa/adapter.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GROUP = '120363000000000001@g.us';

function rig({ failOn = null } = {}) {
  const sent = [];
  const sock = {
    async sendMessage(jid, content) {
      if (failOn && failOn(content)) throw new Error('interactive unsupported');
      sent.push({ jid, content });
      return { key: { id: 'x' + sent.length } };
    },
  };
  const game = makeGame().game;
  const logs = [];
  const adapter = createWaAdapter({
    getSock: () => sock,
    game,
    getGeneralJid: () => GROUP,
    assetRoot: root,
    log: (m) => logs.push(m),
    sendGapMs: 0,
  });
  const drain = async () => {
    for (let i = 0; i < 200 && adapter._queues.size; i++) await new Promise((r) => setTimeout(r, 25));
    await new Promise((r) => setTimeout(r, 10));
  };
  return { sent, sock, game, adapter, logs, drain };
}

test('combined faction card is one PNG built from the two configured files, cached', async () => {
  const png = await composeFactionCard({ assetRoot: root });
  assert.ok(Buffer.isBuffer(png));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1000);
  assert.equal(png.readUInt32BE(20), 560);
  assert.ok(png.length > 10000, 'contains both composed artworks');
  assert.equal(await composeFactionCard({ assetRoot: root }), png, 'cached');
  // Neither source file is modified or used directly as the combined card.
  assert.notEqual(fs.readFileSync(path.join(root, FACTION_ARTWORK.pirate.path)).equals(png), true);
  assert.notEqual(fs.readFileSync(path.join(root, FACTION_ARTWORK.marine.path)).equals(png), true);
});

test('auto-detects .jpg/.jpeg replacements for the configured .png paths', async () => {
  const os = await import('node:os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-art-'));
  try {
    fs.mkdirSync(path.join(tmp, 'assets'));
    fs.copyFileSync(path.join(root, FACTION_ARTWORK.pirate.path), path.join(tmp, 'assets', 'faction-pirate.jpg'));
    fs.copyFileSync(path.join(root, FACTION_ARTWORK.marine.path), path.join(tmp, 'assets', 'faction-marine.jpeg'));
    const png = await composeFactionCard({ assetRoot: tmp });
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 1000);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('!start sends ONE WhatsApp native-flow interactiveMessage with header image and two tappable buttons', async () => {
  const { adapter, sent, drain } = rig();
  const msg = {
    key: { remoteJid: GROUP, participant: '2348011111111@s.whatsapp.net', id: 'm1', fromMe: false },
    message: { conversation: '!start' },
  };
  await adapter.onUpsert(msg, 'notify');
  await drain();

  assert.equal(sent.length, 1, 'one message, not three');
  assert.equal(sent[0].jid, GROUP);
  const content = sent[0].content;
  assert.ok(content.replyButtons, 'uses Baileys replyButtons');
  assert.match(content.replyButtons.body, /WELCOME TO GRAND SEAS!/);
  assert.match(content.replyButtons.body, /CHOOSE YOUR SIDE/);
  assert.match(content.replyButtons.body, /PIRATES — Defy the Marines\./);
  assert.match(content.replyButtons.body, /MARINES — Defend the seas\./);
  assert.ok(Buffer.isBuffer(content.replyButtons.header.image));
  assert.deepEqual(content.replyButtons.buttons, [
    { id: 'faction:pirate', text: 'Choose Pirates' },
    { id: 'faction:marine', text: 'Choose Marines' },
  ]);

  // Verify the exact payload Baileys builds for the WhatsApp wire protocol.
  const wire = await generateWAMessageContent(content, {
    upload: async (data) => ({ kind: 'buffer', data }),
  });
  assert.ok(wire.interactiveMessage.header.imageMessage, 'header image on the wire');
  assert.equal(wire.interactiveMessage.body.text, content.replyButtons.body);
  const buttons = wire.interactiveMessage.nativeFlowMessage.buttons;
  assert.equal(buttons.length, 2);
  assert.deepEqual(buttons.map((b) => b.name), ['quick_reply', 'quick_reply']);
  assert.deepEqual(buttons.map((b) => JSON.parse(b.buttonParamsJson)), [
    { display_text: 'Choose Pirates', id: 'faction:pirate' },
    { display_text: 'Choose Marines', id: 'faction:marine' },
  ]);
});

test('textOf reads tapped button replies from all Baileys native-flow shapes', () => {
  const tpl = { message: { templateButtonReplyMessage: { selectedId: 'faction:pirate', selectedDisplayText: 'Choose Pirates' } } };
  const flow = { message: { interactiveResponseMessage: { nativeFlowResponseMessage: {
    paramsJson: JSON.stringify({ display_text: 'Choose Marines', id: 'faction:marine' }),
  } } } };
  const legacy = { message: { buttonsResponseMessage: { selectedButtonId: 'faction:pirate', selectedDisplayText: 'Choose Pirates' } } };
  // The visible label is authoritative for game logic; the raw id can be a 1-based index on some clients.
  assert.equal(textOf(tpl), 'Choose Pirates');
  assert.equal(textOf(flow), 'Choose Marines');
  assert.equal(textOf(legacy), 'Choose Pirates');
  assert.equal(buttonOf(tpl).id, 'faction:pirate');
  assert.equal(buttonOf(flow).id, 'faction:marine');
});

test('full flow: welcome → card → button tap → captain name → registered with identity and persistence', async () => {
  const { adapter, game } = rig();
  const player = '2348011111111@s.whatsapp.net';
  const upsert = (id, message) => adapter.onUpsert({
    key: { remoteJid: GROUP, participant: player, id, fromMe: false },
    message,
  }, 'notify');

  await upsert('start1', { conversation: '!start' });
  assert.deepEqual(game.state.pending[player], { step: 'faction' });
  assert.equal(game.state.players[player], undefined);

  // Tap "Choose Pirates" — Baileys delivers a templateButtonReplyMessage.
  await upsert('tap1', { templateButtonReplyMessage: { selectedId: 'faction:pirate', selectedDisplayText: 'Choose Pirates' } });
  assert.deepEqual(game.state.pending[player], { step: 'name', faction: 'pirate' });

  await upsert('name1', { conversation: 'Ada Ross' });
  assert.equal(game.state.pending[player], undefined);
  assert.equal(game.state.players[player].faction, 'pirate');
  assert.equal(game.state.players[player].name, 'Ada Ross');
  assert.equal(game.state.names['ada ross'], player);

  // Same for Marines via interactiveResponseMessage and display text.
  const marine = '2348022222222@s.whatsapp.net';
  const upsertM = (id, message) => adapter.onUpsert({
    key: { remoteJid: GROUP, participant: marine, id, fromMe: false },
    message,
  }, 'notify');
  await upsertM('start2', { conversation: '!start' });
  await upsertM('tap2', { interactiveResponseMessage: { nativeFlowResponseMessage: {
    paramsJson: JSON.stringify({ display_text: 'Choose Marines', id: 'faction:marine' }),
  } } });
  await upsertM('name2', { conversation: 'Bo Nash' });
  assert.equal(game.state.players[marine].faction, 'marine');
});

test('if interactive buttons are rejected, falls back honestly to the card + plain numbered text', async () => {
  const { sent, adapter, logs, drain } = rig({ failOn: (c) => !!c.replyButtons });
  await adapter.onUpsert({
    key: { remoteJid: GROUP, participant: '2348033333333@s.whatsapp.net', id: 'm9', fromMe: false },
    message: { conversation: '!start' },
  }, 'notify');
  await drain();

  assert.equal(sent.length, 2);
  assert.ok(Buffer.isBuffer(sent[0].content.image), 'combined card still delivered');
  assert.equal(sent[0].content.replyButtons, undefined);
  assert.match(sent[1].content.text, /1\) Choose Pirates[\s\S]*2\) Choose Marines/);
  assert.ok(logs.some((l) => /interactive buttons failed/.test(l)));
});

test('existing numbered and typed faction replies remain valid', () => {
  const { game } = makeGame();
  say(game, 'u1', '!start', 'general');
  assert.match(text(say(game, 'u1', '1', 'general')), /You chose Pirates/);
  say(game, 'u2', '!start', 'general');
  assert.match(text(say(game, 'u2', '2', 'general')), /You chose Marines/);
});
