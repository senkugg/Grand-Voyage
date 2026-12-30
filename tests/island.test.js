import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup } from './helpers.js';
import { ISLANDS, MAP_ORDER } from '../src/content/islands.js';
import { QUESTS, BOSSES } from '../src/content/quests.js';

const keysAt = (g, uid) => g.state.players[uid].menu.options.map((o) => o.key);

test('Pirate Starter menu: Quest Giver, Sword and Boat dealers, travel, stats, profile, map (no bulk hunt)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const out = say(game, 'u1', '!island');
  assert.match(text(out), /Rustwater Cove/);
  const keys = keysAt(game, 'u1');
  for (const k of ['npc:quest', 'npc:sword', 'npc:boat', 'travel', 'stats', 'profile', 'map']) {
    assert.ok(keys.includes(k), `missing ${k}`);
  }
  assert.ok(!keys.some((k) => k.startsWith('hunt')), 'hunting is started from the Quest Giver, not the island list');
  assert.ok(!keys.includes('board'), 'no raw quest board on the island');
});

test('Marine Starter menu includes its supply crate discovery and Marine Quest Giver', () => {
  const { game } = makeGame();
  register(game, 'u2', '2');
  const out = say(game, 'u2', '!island');
  assert.match(text(out), /Bastion Quay/);
  assert.ok(keysAt(game, 'u2').includes('npc:quest'));
  assert.ok(keysAt(game, 'u2').includes('explore:quay_supply_crate'));
});

test('Desert has a Quest Giver and no island boss to confront; Hidden Cave confronts its boss directly', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'desert', level: 60 });
  say(game, 'u1', '!island');
  assert.ok(!keysAt(game, 'u1').some((k) => k.startsWith('boss:')));
  assert.ok(keysAt(game, 'u1').includes('npc:quest'));
  setup(game, 'u1', { location: 'hidden_cave', level: 120 });
  say(game, 'u1', '!island');
  assert.ok(keysAt(game, 'u1').includes('boss:mob_boss'));
});

test('every First Sea island is defined with a band, services and valid quest references', () => {
  for (const id of MAP_ORDER) assert.ok(ISLANDS[id], id);
  for (const isl of Object.values(ISLANDS)) {
    for (const qid of isl.quests) {
      assert.ok(QUESTS[qid], `${isl.id} -> ${qid}`);
      assert.equal(QUESTS[qid].island, isl.id, `quest ${qid} island mismatch`);
    }
  }
  assert.equal(Object.keys(QUESTS).length, 38, 'Phase 1 §D.2 has 38 quest rows');
  assert.ok(BOSSES.frost_admiral.level === 700);
});

test('Quest Giver lists only contracts on this island, locked ones shown by count, and inspect shows objective + reward', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 9 });
  say(game, 'u1', '!island');
  const giver = text([pick(game, 'u1', 'npc:quest')]);
  assert.match(giver, /Looking for work/);
  assert.ok(!keysAt(game, 'u1').includes('inspect:jungle_monkeys'), 'Lv 10 contract hidden at Lv 9');
  assert.match(giver, /require a higher level/);
  setup(game, 'u1', { level: 10 });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:quest');
  const detail = text([pick(game, 'u1', 'inspect:jungle_monkeys')]);
  assert.match(detail, /Contract: Monkey cull/);
  assert.match(detail, /Objective: Defeat/);
  assert.match(detail, /Reward: \d+ EXP · \$\d+/);
  assert.match(detail, /Take this contract\?/);
});

test('accept only through a Quest Giver on the same island, and at the required level (negative)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 9 });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'npc:quest')]), /Looking for work/);
  assert.ok(!keysAt(game, 'u1').includes('inspect:jungle_monkeys'), 'locked contract cannot be inspected');
  assert.equal(game.state.players.u1.quest, null, 'no contract accepted at Lv 9');
  setup(game, 'u1', { level: 10 });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:quest');
  pick(game, 'u1', 'inspect:jungle_monkeys');
  assert.match(text([pick(game, 'u1', 'accept:jungle_monkeys')]), /Contract accepted: Monkey cull/);
  assert.equal(game.state.players.u1.quest.id, 'jungle_monkeys');
});
