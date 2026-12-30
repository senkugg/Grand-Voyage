import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame } from './helpers.js';
import { parseInbound, destinationOf, createWaAdapter } from '../src/platform/wa/adapter.js';

const GROUP = '120363000000000001@g.us';
const OTHER = '120363000000000002@g.us';
let seq = 0;
const msg = ({ jid = GROUP, participant, alt, text, id, fromMe = false, type } = {}) => ({
  type,
  key: { remoteJid: jid, participant, participantAlt: alt, remoteJidAlt: undefined, id: id ?? 'm' + (++seq), fromMe },
  message: { conversation: text },
});
const dm = (who, text, extra = {}) => msg({ jid: who, text, ...extra });

// Fake Baileys socket: records sends, can be told to fail or hang.
function fakeSock({ failOn = null, hang = false } = {}) {
  const sent = [];
  return {
    sent,
    async sendMessage(jid, content) {
      if (hang) return new Promise(() => {});
      if (failOn && (content.text || (content.replyButtons && content.replyButtons.body) || '').includes(failOn)) throw new Error('boom');
      sent.push({ jid, content });
      return { key: { id: 'x' + sent.length } };
    },
  };
}

function rig({ sock = fakeSock(), sendTimeoutMs, game } = {}) {
  const g = game || makeGame().game;
  const logs = [];
  const adapter = createWaAdapter({
    getSock: () => sock,
    getGeneralJid: () => GROUP,
    game: g,
    assetRoot: new URL('..', import.meta.url).pathname,
    sendGapMs: 0,
    sendTimeoutMs: sendTimeoutMs ?? 1000,
    log: (m) => logs.push(m),
  });
  // Composing the combined faction card is async; wait for the per-chat send queues to drain.
  const flush = async () => {
    for (let i = 0; i < 200 && adapter._queues.size; i++) await new Promise((r) => setTimeout(r, 25));
    await new Promise((r) => setTimeout(r, 10));
  };
  return { adapter, sock, g, logs, flush };
}

test('parseInbound: General Group, other group, private chat, LID alias', () => {
  assert.equal(parseInbound(msg({ participant: 'u1@s.whatsapp.net', text: '!start' }), GROUP).channel, 'general');
  assert.equal(parseInbound(msg({ jid: OTHER, participant: 'u1@s.whatsapp.net', text: '!start' }), GROUP), null);
  const p = parseInbound(dm('u1@s.whatsapp.net', 'hi'), GROUP);
  assert.deepEqual([p.channel, p.senderId], ['dm', 'u1@s.whatsapp.net']);
  // A LID sender whose phone JID is supplied is keyed by the phone JID, so group and DM agree.
  const lidGroup = parseInbound(msg({ participant: '999@lid', alt: '2348000000001@s.whatsapp.net', text: '!help' }), GROUP);
  assert.equal(lidGroup.senderId, '2348000000001@s.whatsapp.net');
  const lidDm = parseInbound({ key: { remoteJid: '999@lid', remoteJidAlt: '2348000000001@s.whatsapp.net', id: 'q', fromMe: false }, message: { conversation: 'hi' } }, GROUP);
  assert.equal(lidDm.senderId, '2348000000001@s.whatsapp.net');
});

test('parseInbound ignores own messages, status, newsletters, empty text, no General Group set', () => {
  assert.equal(parseInbound(msg({ participant: 'u@s.whatsapp.net', text: 'x', fromMe: true }), GROUP), null);
  assert.equal(parseInbound(msg({ jid: 'status@broadcast', participant: 'u@s.whatsapp.net', text: 'x' }), GROUP), null);
  assert.equal(parseInbound(dm('123@newsletter', 'x'), GROUP), null);
  assert.equal(parseInbound(msg({ participant: 'u@s.whatsapp.net', text: '' }), GROUP), null);
  assert.equal(parseInbound(msg({ participant: 'u@s.whatsapp.net', text: '!start' }), null), null);
});

test('destinationOf routes general outputs to the group and others to the player', () => {
  assert.equal(destinationOf({ channel: 'general', to: 'GENERAL' }, GROUP), GROUP);
  assert.equal(destinationOf({ channel: 'dm', to: 'u1@s.whatsapp.net' }, GROUP), 'u1@s.whatsapp.net');
});

test('registration in the General Group sends ONE combined faction card with buttons', async () => {
  const { adapter, sock, flush } = rig();
  const P = 'u1@s.whatsapp.net';
  await adapter.onUpsert(msg({ participant: P, text: '!start' }), 'notify');
  await flush();
  assert.equal(sock.sent.length, 1, 'one cohesive onboarding message');
  const s = sock.sent[0];
  assert.equal(s.jid, GROUP);
  assert.ok(s.content.replyButtons, 'interactive buttons');
  assert.ok(s.content.replyButtons.header.image.length > 1000, 'combined card bytes');
  assert.match(s.content.replyButtons.body, /Pirate|Marine/i);
});

test('a full registration through the group ends with a private-chat profile reply', async () => {
  const { adapter, sock, flush } = rig();
  const P = 'u2@s.whatsapp.net';
  await adapter.onUpsert(msg({ participant: P, text: '!start' }), 'notify');
  await adapter.onUpsert(msg({ participant: P, text: '1' }), 'notify');
  await adapter.onUpsert(msg({ participant: P, text: 'Ada Ross' }), 'notify');
  await adapter.onUpsert(dm(P, '!profile'), 'notify');
  await flush();
  const profile = sock.sent.filter((s) => s.jid === P).map((s) => s.content.text).join('\n');
  assert.match(profile, /Ada Ross/);
});

test('private chat before registration gets the group instruction, not a crash', async () => {
  const { adapter, sock, flush } = rig();
  await adapter.onUpsert(dm('u3@s.whatsapp.net', 'hello'), 'notify');
  await flush();
  assert.match(sock.sent[0].content.text, /!start in the General Group/);
});

test('messages from other groups are ignored and never answered', async () => {
  const { adapter, sock, flush } = rig();
  await adapter.onUpsert(msg({ jid: OTHER, participant: 'u4@s.whatsapp.net', text: '!start' }), 'notify');
  await flush();
  assert.equal(sock.sent.length, 0);
  assert.equal(adapter.stats.ignored, 1);
});

test('redelivered message id is processed once', async () => {
  const { adapter, sock, flush } = rig();
  const m = msg({ participant: 'u5@s.whatsapp.net', text: '!start', id: 'SAME' });
  await adapter.onUpsert(m, 'notify');
  await adapter.onUpsert(m, 'notify');
  await flush();
  assert.equal(sock.sent.filter((s) => s.content.replyButtons).length, 1, 'only one onboarding card');
});

test('history/append upserts are not treated as commands', async () => {
  const { adapter, sock, flush } = rig();
  await adapter.onUpsert(msg({ participant: 'u6@s.whatsapp.net', text: '!start' }), 'append');
  await flush();
  assert.equal(sock.sent.length, 0);
});

test('a missing image falls back to text and logs it', async () => {
  const { adapter, sock, logs, flush } = rig();
  const g = { handle: () => [{ to: GROUP, channel: 'general', image: 'assets/nope.png', caption: 'cap', text: 'body' }], tick: () => [] };
  const a = createWaAdapter({ getSock: () => sock, getGeneralJid: () => GROUP, game: g, sendGapMs: 0, log: (m) => logs.push(m) });
  await a.onUpsert(msg({ participant: 'u7@s.whatsapp.net', text: 'x' }), 'notify');
  await flush();
  assert.deepEqual(sock.sent.map((s) => s.content), [{ text: 'body' }]);
  assert.ok(logs.some((l) => /image missing/.test(l)));
});

test('a failed send is counted and the queue keeps going', async () => {
  const sock = fakeSock({ failOn: 'BAD' });
  const { adapter, flush } = rig({ sock });
  const g = { handle: () => [{ to: 'u8@s.whatsapp.net', channel: 'dm', text: 'BAD one' }, { to: 'u8@s.whatsapp.net', channel: 'dm', text: 'good two' }], tick: () => [] };
  const a = createWaAdapter({ getSock: () => sock, getGeneralJid: () => GROUP, game: g, sendGapMs: 0, log: () => {} });
  await a.onUpsert(msg({ participant: 'u8@s.whatsapp.net', text: 'x' }), 'notify');
  await flush();
  assert.equal(a.stats.txErr, 1);
  assert.deepEqual(sock.sent.map((s) => s.content.text), ['good two']);
});

test('a send that never settles is cut off by the timeout and counted as an error', async () => {
  const sock = fakeSock({ hang: true });
  const g = { handle: () => [{ to: 'u9@s.whatsapp.net', channel: 'dm', text: 'stuck' }], tick: () => [] };
  const a = createWaAdapter({ getSock: () => sock, getGeneralJid: () => GROUP, game: g, sendGapMs: 0, sendTimeoutMs: 50, log: () => {} });
  await a.onUpsert(msg({ participant: 'u9@s.whatsapp.net', text: 'x' }), 'notify');
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(a.stats.txErr, 1);
  assert.match(a.stats.lastError, /timed out/);
});

test('a game exception produces a polite fallback reply, not silence', async () => {
  const sock = fakeSock();
  const g = { handle: () => { throw new Error('kaboom'); }, tick: () => [] };
  const a = createWaAdapter({ getSock: () => sock, getGeneralJid: () => GROUP, game: g, sendGapMs: 0, log: () => {} });
  await a.onUpsert(msg({ participant: 'u10@s.whatsapp.net', text: 'x' }), 'notify');
  await new Promise((r) => setTimeout(r, 30));
  assert.match(sock.sent[0].content.text, /Something went wrong/);
});

test('no socket: sends fail visibly, they do not throw into the event loop', async () => {
  const g = { handle: () => [{ to: 'u11@s.whatsapp.net', channel: 'dm', text: 'hi' }], tick: () => [] };
  const a = createWaAdapter({ getSock: () => null, getGeneralJid: () => GROUP, game: g, sendGapMs: 0, log: () => {} });
  await a.onUpsert(msg({ participant: 'u11@s.whatsapp.net', text: 'x' }), 'notify');
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(a.stats.txErr, 1);
  assert.match(a.stats.lastError, /socket is down/);
});

test('arrival notices from tick() are delivered to the player', async () => {
  const sock = fakeSock();
  const g = { handle: () => [], tick: () => [{ to: 'u12@s.whatsapp.net', channel: 'dm', text: 'You arrived.' }] };
  const a = createWaAdapter({ getSock: () => sock, getGeneralJid: () => GROUP, game: g, sendGapMs: 0, log: () => {} });
  a.tick();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(sock.sent[0].jid, 'u12@s.whatsapp.net');
  assert.equal(sock.sent[0].content.text, 'You arrived.');
});
