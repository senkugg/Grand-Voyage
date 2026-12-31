import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup, acceptFromGiver, huntOnce } from './helpers.js';
import { ISLANDS, MAP_ORDER } from '../src/content/islands.js';

test('welcome is guided: names faction, starter island, Quest Giver, and no raw command list', () => {
  const { game } = makeGame();
  const out = register(game, 'u1', '1', 'Ada Ross');
  const welcome = out.filter((o) => /WELCOME TO GRAND SEAS|Welcome to Grand Seas/.test(o.text)).map((o) => o.text).join('\n');
  assert.match(welcome, /Pirate|pirates/i);
  assert.match(welcome, /Rustwater Cove/);
  assert.match(welcome, /First Sea group/i);
  assert.doesNotMatch(welcome, /!hunt|!travel|!stats|!profile|!help/, 'no command dump');
});

test('the Quest Giver is the only way a contract starts: no contract is accepted by typing a key or command (negative)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  say(game, 'u1', 'accept:pirate_bandits');
  say(game, 'u1', '!accept pirate_bandits');
  assert.equal(game.state.players.u1.quest, null);
});

test('map: only charted islands are named; uncharted waters stay hidden at the start', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const m = text(say(game, 'u1', '!map'));
  assert.match(m, /Rustwater Cove/);
  for (const id of MAP_ORDER) {
    if (id === 'pirate_start') continue;
    assert.doesNotMatch(m, new RegExp(ISLANDS[id].name.replace(/[[\]]/g, '\\$&')), `${id} should be hidden`);
  }
});

test('map: buying the Dinghy charts Crossroads Hub only; sailing there reveals the next ring (discovery)', () => {
  const { game, clock } = makeGame();
  register(game, 'u1', '2');
  say(game, 'u1', '!island'); pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse'); pick(game, 'u1', 'shop:dinghy');
  assert.ok(game.state.players.u1.discovered.includes('middle_town'));
  assert.ok(!game.state.players.u1.discovered.includes('jungle'), 'the starter neighbour stays uncharted until you reach the hub');
  assert.ok(!game.state.players.u1.discovered.includes('fountain_city'), 'far waters stay uncharted');
  say(game, 'u1', '!island'); pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse'); pick(game, 'u1', 'travel');
  pick(game, 'u1', 'go:middle_town');
  clock.now += 4 * 60 * 1000;
  game.tick();
  const p = game.state.players.u1;
  assert.equal(p.location, 'middle_town');
  assert.ok(p.discovered.includes('jungle'), 'neighbours of the arrival island are charted');
  pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse'); pick(game, 'u1', 'travel');
  setup(game, 'u1', { level: 10 });   // Verdant Reach is for Lv 10+
  pick(game, 'u1', 'go:jungle');
  clock.now += 4 * 60 * 1000;
  game.tick();
  assert.equal(p.location, 'jungle');
  assert.ok(p.discovered.includes('pirate_village'), 'neighbours of the arrival island are charted');
  assert.ok(!p.discovered.includes('fountain_city'));
});

test('travel to an uncharted island is refused even when the player has a boat (negative)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true, location: 'pirate_start' });
  const r = game.handle({ channel: 'dm', senderId: 'u1', text: '!travel' });
  assert.match(text(r), /Sailing chart|charted/);
  const p = game.state.players.u1;
  assert.ok(!p.menu.options.some((o) => o.key === 'go:fountain_city'));
  assert.ok(!p.menu.options.some((o) => o.key === 'go:underwater_city'));
});

test('hidden side islands (Mob Island) are not charted by default', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true, location: 'pirate_start' });
  assert.ok(!game.state.players.u1.discovered.includes('hidden_cave'));
});

test('profile is consistent with the player: faction, level, location, and active quest', () => {
  const { game } = makeGame();
  register(game, 'u1', '1', 'Ada Ross');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  const p = text(say(game, 'u1', '!profile'));
  assert.match(p, /Ada Ross[\s\S]*Pirate/);
  assert.match(p, /Location: Rustwater Cove/);
  assert.match(p, /Active quest: Rustwater Raider hunt/);
});

test('quest completion is automatic on the final kill: no turn-in step (research §B.3)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  assert.match(text(say(game, 'u1', '!island')), /🎯 Rustwater Raider hunt: 0\/5 Rustwater Raider/);
  let last = '';
  for (let i = 0; i < 5 && game.state.players.u1.quest; i++) last = huntOnce(game, 'u1');
  assert.match(last, /Contract complete/);
  assert.equal(game.state.players.u1.quest, null);
});

test('The Saw is a Middle Town boss challenge at Lv 100 (research §D.1); too strong at Lv 5 is refused', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'middle_town', level: 5, dinghy: true });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'boss:saw')]), /Defeated by The Saw \(Lv 100\)/);
});

test('compass points to the next charted island for the player level (research: Blox Fruits compass rule)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  assert.match(text(say(game, 'u1', '!compass')), /suits your level/);
  setup(game, 'u1', { level: 12 });
  // Level 12 is past the starter island's band (0–10) and Verdant Reach (10–30) is not charted yet:
  // the compass must not send the captain back to the starter island, and must not name the uncharted one.
  const at12 = text(say(game, 'u1', '!compass'));
  assert.doesNotMatch(at12, /Rustwater Cove/);
  assert.doesNotMatch(at12, /Verdant Reach/);
  assert.match(at12, /not on your chart yet/);
  game.state.players.u1.discovered = ['pirate_start', 'jungle'];
  assert.match(text(say(game, 'u1', '!compass')), /Next suitable island: Verdant Reach/);
});

test('compass never suggests an uncharted island (discovery)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { level: 300 });
  assert.doesNotMatch(text(say(game, 'u1', '!compass')), /Magma|Cindervale|Crystal Fountain/);
});

test('no Home Point anywhere in the First Sea (research: NPC removed in Update 30; owner decision)', () => {
  const { game } = makeGame();
  register(game, 'u1', '2');
  setup(game, 'u1', { level: 30, dinghy: true, location: 'marine_start' });
  assert.match(text(say(game, 'u1', '!home')), /no Home Point in the First Sea/);
  say(game, 'u1', '!island');
  assert.ok(!game.state.players.u1.menu.options.some((o) => /home/i.test(o.key)));
});

test('after a hunt the player gets a short what-next menu (hunt again / Quest Giver / back), not the full island list', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  const out = huntOnce(game, 'u1');
  assert.match(out, /What next/);
  assert.doesNotMatch(out, /Sword Dealer/);
  const keys = game.state.players.u1.menu.options.map((o) => o.key);
  assert.deepEqual(keys, ['hunt:1', 'hunt:all', 'npc:quest', 'back']);
});
