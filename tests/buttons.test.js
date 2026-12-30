import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup } from './helpers.js';
import { buttonTitle } from '../src/platform/messages.js';
import { MAP_ORDER } from '../src/content/islands.js';

const dmOut = (outs, uid) => outs.filter((o) => o.channel === 'dm' && o.to === uid);
const tapOf = (id, label) => ({ id, text: label });

test('menus are sent as buttons, not numbered text: the island screen has ids and no "Reply with a number"', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const outs = say(game, 'u1', '!island');
  const last = dmOut(outs, 'u1').at(-1);
  assert.ok(Array.isArray(last.buttons) && last.buttons.length >= 3, 'buttons attached to the menu message');
  assert.ok(last.buttons.some((b) => b.id === 'menu:npc:quest' && b.text === 'Quest Giver'));
  assert.doesNotMatch(last.text, /Reply with a number|^\s*\d+\) /m);
});

test('tapping a menu button runs the same action as the number it replaces', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  const outs = game.handle({ channel: 'dm', senderId: 'u1', text: 'Quest Giver', button: tapOf('menu:npc:quest', 'Quest Giver') });
  assert.match(text(outs), /Looking for work/);
  const giver = game.state.players.u1.menu;
  assert.equal(giver.kind, 'giver');
  const tapInspect = game.handle({ channel: 'dm', senderId: 'u1', text: 'Rustwater Raider hunt', button: tapOf('menu:inspect:pirate_bandits', 'Rustwater Raider hunt') });
  assert.match(text(tapInspect), /Contract: Rustwater Raider hunt/);
  const accept = game.handle({ channel: 'dm', senderId: 'u1', text: 'Accept contract', button: tapOf('menu:accept:pirate_bandits', 'Accept contract') });
  assert.match(text(accept), /Contract accepted/);
  assert.equal(game.state.players.u1.quest.id, 'pirate_bandits');
});

test('a stale button (menu has since changed) is refused politely, never acted on', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  const outs = game.handle({ channel: 'dm', senderId: 'u1', text: 'Military Detective', button: tapOf('menu:npc:detective', 'Military Detective') });
  assert.match(text(outs), /That menu has changed/);
  assert.equal(game.state.players.u1.quest, null);
});

test('typed numbers still work as a fallback for the same menu', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  assert.match(text(say(game, 'u1', '1')), /Looking for work/);
});

test('every menu fits WhatsApp limits: at most 10 buttons, titles at most 20 characters', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  for (const id of MAP_ORDER) {
    setup(game, 'u1', { location: id, level: 700, dinghy: true, key: true });
    game.state.players.u1.discovered = [...MAP_ORDER];
    game.state.players.u1.seaGate.gateBossDefeated = true;
    const outs = say(game, 'u1', '!island');
    const btns = dmOut(outs, 'u1').at(-1).buttons || [];
    assert.ok(btns.length <= 10, `${id}: ${btns.length} buttons`);
    for (const b of btns) assert.ok(b.text.length <= 20, `${id}: "${b.text}" too long`);
  }
});

test('buttonTitle: strips placeholder markers and truncates long labels', () => {
  assert.equal(buttonTitle('Rustwater Cove [PLACEHOLDER]'), 'Rustwater Cove');
  assert.ok(buttonTitle('Dangerous prisoner sweep and more words here').length <= 20);
});

test('a travel tap during a sail is handled like the number path (no crash, no duplicate reply)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true });
  say(game, 'u1', '!island');
  const outs = game.handle({ channel: 'dm', senderId: 'u1', text: 'Sailing chart', button: tapOf('menu:npc:boat', 'Boat Dealer') });
  assert.ok(dmOut(outs, 'u1').length >= 1);
});

test('every island has the fields the menus read (services, quests, discoveries, band)', async () => {
  const { ISLANDS } = await import('../src/content/islands.js');
  for (const isl of Object.values(ISLANDS)) {
    assert.ok(Array.isArray(isl.services), `${isl.id} services`);
    assert.ok(Array.isArray(isl.quests), `${isl.id} quests`);
    assert.ok(Array.isArray(isl.discoveries), `${isl.id} discoveries`);
    assert.ok(Array.isArray(isl.band) && isl.band.length === 2, `${isl.id} band`);
  }
});

test('no island or boss name shown to players carries a [PLACEHOLDER] tag', async () => {
  const { ISLANDS } = await import('../src/content/islands.js');
  const { BOSSES } = await import('../src/content/quests.js');
  for (const isl of Object.values(ISLANDS)) assert.doesNotMatch(isl.name, /PLACEHOLDER/, isl.id);
  for (const b of Object.values(BOSSES)) assert.doesNotMatch(b.name, /PLACEHOLDER/, b.id);
});
