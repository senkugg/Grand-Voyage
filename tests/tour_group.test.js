// The guided tour runs in the First Sea group: steps and buttons are posted there, and only captains can drive it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text } from './helpers.js';
import { parseInbound } from '../src/platform/wa/adapter.js';

const SEA = '120363000000000099@g.us';
const GENERAL = '120363000000000011@g.us';
const PIRATE = '2348000000001@s.whatsapp.net';
const MARINE = '2348000000002@s.whatsapp.net';
const env = { SEA1_GROUP_JID: SEA, SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' };
const join = (g, id) => g.handleGroupUpdate({ id: SEA, author: id, participants: [id], action: 'add' });
const inSea = (g, id, button) => g.handle({ channel: 'sea1', senderId: id, text: button ? '' : '', button });
const groupMsg = (jid, participant, text) => ({
  key: { remoteJid: jid, participant, id: 'm' + Math.random(), fromMe: false },
  message: { conversation: text },
});

test('a First Sea group message from a captain is routed to the tour channel; other groups are not', () => {
  const sea = parseInbound(groupMsg(SEA, PIRATE, '!tutorial'), GENERAL, SEA);
  assert.equal(sea.channel, 'sea1');
  assert.equal(parseInbound(groupMsg(GENERAL, PIRATE, '!start'), GENERAL, SEA).channel, 'general');
  assert.equal(parseInbound(groupMsg('120363000000000077@g.us', PIRATE, 'hi'), GENERAL, SEA), null);
});

test('the join posts step 1 to the group with Next, and Next advances it there', () => {
  const { game } = makeGame(env);
  register(game, PIRATE, '1', 'Ada Ross');
  const outs = join(game, PIRATE);
  const step1 = outs.find((o) => o.channel === 'sea1' && /Tour 1\//.test(o.text));
  assert.ok(step1, 'step 1 posted in the group');
  assert.equal(step1.to, SEA);
  assert.deepEqual(step1.mentions, [PIRATE]);
  assert.equal(step1.buttons[0].id, 'tour:next');
  const next = game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  const step2 = next.find((o) => o.channel === 'sea1' && /Tour 2\//.test(o.text));
  assert.ok(step2, 'Next posts step 2 in the group');
  assert.equal(game.state.players[PIRATE].tour.step, 1);
});

test('a group tap or !tutorial from someone with no captain is ignored', () => {
  const { game } = makeGame(env);
  assert.deepEqual(game.handle({ channel: 'sea1', senderId: MARINE, text: '', button: { id: 'tour:next', text: 'Next' } }), []);
  assert.deepEqual(game.handle({ channel: 'sea1', senderId: MARINE, text: '!tutorial' }), []);
  assert.equal(game.state.players[MARINE], undefined);
});

test('ordinary chat in the First Sea group is ignored; a typed command gets a pointer to the private chat', () => {
  const { game } = makeGame(env);
  register(game, PIRATE, '1', 'Ada Ross');
  const cmd = game.handle({ channel: 'sea1', senderId: PIRATE, text: '!profile' });
  assert.ok(cmd.some((o) => o.channel === 'sea1' && /private chat/.test(o.text)), 'command gets a reply');
  assert.deepEqual(game.handle({ channel: 'sea1', senderId: PIRATE, text: 'hello everyone' }), []);
});

test('!tutorial typed in the group starts the tour there; in DM it stays in DM', () => {
  const { game } = makeGame(env);
  register(game, PIRATE, '1', 'Ada Ross');
  const inGroup = game.handle({ channel: 'sea1', senderId: PIRATE, text: '!tutorial' });
  assert.ok(inGroup.some((o) => o.channel === 'sea1' && /Tour 1\//.test(o.text)), 'group tour started');
  assert.equal(game.state.players[PIRATE].tour.where, 'sea1');
});

test('DM !tutorial for a captain who has not started a tour uses DM', () => {
  const { game } = makeGame({ SEA1_GROUP_JID: SEA });
  register(game, MARINE, '2', 'Rin Vale');
  const dmOuts = say(game, MARINE, '!tutorial');
  assert.ok(dmOuts.some((o) => o.channel === 'dm' && /Tour 1\//.test(o.text)));
  assert.equal(game.state.players[MARINE].tour.where, 'dm');
});

test('the last tour step opens the island in the group, with its artwork and buttons', () => {
  const { game } = makeGame(env);
  register(game, PIRATE, '1', 'Ada Ross');
  join(game, PIRATE);
  for (let i = 0; i < 8; i++) game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  const outs = game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:done', text: 'Open my island' } });
  const island = outs.find((o) => o.channel === 'sea1' && /Rustwater Cove/.test(o.text));
  assert.ok(island, 'island posted in the group');
  assert.equal(island.to, SEA);
  assert.equal(island.image, 'islands/pirate_start');
  assert.ok(island.buttons.some((b) => b.id === 'menu:npc:quest'), 'Quest Giver button present');
  assert.equal(outs.filter((o) => o.channel === 'dm' && o.to === PIRATE).length, 0, 'nothing for the captain in DM');
});

test('a menu button tapped in the group replies in the group, and !island works there', () => {
  const { game } = makeGame(env);
  register(game, PIRATE, '1', 'Ada Ross');
  join(game, PIRATE);
  for (let i = 0; i < 8; i++) game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:done', text: 'Open my island' } });
  const tap = game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'menu:npc:quest', text: 'Quest Giver' } });
  const giver = tap.find((o) => o.channel === 'sea1' && /Pirate Quartermaster/.test(o.text));
  assert.ok(giver, 'Quest Giver reply in the group');
  assert.ok(giver.buttons.some((b) => b.id === 'menu:inspect:pirate_bandits'), 'contract buttons in the group');
  const island = game.handle({ channel: 'sea1', senderId: PIRATE, text: '!island' });
  assert.ok(island.some((o) => o.channel === 'sea1' && /Rustwater Cove/.test(o.text)));
});

test('group menu taps from a non-captain are ignored', () => {
  const { game } = makeGame(env);
  assert.deepEqual(game.handle({ channel: 'sea1', senderId: MARINE, text: '', button: { id: 'menu:npc:quest', text: 'Quest Giver' } }), []);
});

test('after a profile screen, older island buttons in the group still work; Back always returns to the island', () => {
  const { game } = makeGame(env);
  register(game, PIRATE, '1', 'Ada Ross');
  join(game, PIRATE);
  for (let i = 0; i < 8; i++) game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'tour:done', text: 'Open my island' } });
  game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'menu:profile', text: 'My profile' } });
  const stale = game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'menu:npc:sword', text: 'Sword Dealer' } });
  assert.doesNotMatch(text(stale), /menu has changed/);
  assert.match(text(stale), /Sword Dealer/);
  const back = game.handle({ channel: 'sea1', senderId: PIRATE, text: '', button: { id: 'menu:back', text: 'Back to island' } });
  assert.match(text(back), /Rustwater Cove/);
});
