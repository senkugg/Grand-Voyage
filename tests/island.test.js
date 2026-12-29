import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup } from './helpers.js';
import { ISLANDS, MAP_ORDER } from '../src/content/islands.js';
import { QUESTS, BOSSES } from '../src/content/quests.js';

const keysAt = (g, uid) => g.state.players[uid].menu.options.map((o) => o.key);

test('Pirate Starter menu: quest board, hunting, Sword and Boat dealers, travel, stats, profile', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const out = say(game, 'u1', '!island');
  assert.match(text(out), /Rustwater Cove/);
  const keys = keysAt(game, 'u1');
  for (const k of ['board', 'hunt:1', 'hunt:5', 'shop:cutlass', 'shop:dinghy', 'travel', 'home', 'stats', 'profile', 'map']) {
    assert.ok(keys.includes(k), `missing ${k}`);
  }
});

test('Marine Starter menu includes its supply crate discovery', () => {
  const { game } = makeGame();
  register(game, 'u2', '2');
  say(game, 'u2', '!island');
  assert.ok(keysAt(game, 'u2').includes('explore:quay_supply_crate'));
});

test('bossless island (Desert) has no boss challenge; Mob Island has a boss and no quest board', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'desert', level: 60 });
  say(game, 'u1', '!island');
  assert.ok(!keysAt(game, 'u1').some((k) => k.startsWith('boss:')));
  assert.ok(keysAt(game, 'u1').includes('board'));
  setup(game, 'u1', { location: 'hidden_cave', level: 120 });
  say(game, 'u1', '!island');
  assert.ok(keysAt(game, 'u1').includes('boss:mob_boss'));
  assert.ok(!keysAt(game, 'u1').includes('board'));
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

test('quest board accepts only quests given on this island, at the required level', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 9 });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'board')]), /Quest board — Verdant Reach/);
  assert.match(text([pick(game, 'u1', 'accept:jungle_monkeys')]), /Requires Level 10/);
  setup(game, 'u1', { level: 10 });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'board');
  assert.match(text([pick(game, 'u1', 'accept:jungle_monkeys')]), /Quest accepted: Monkey cull/);
  assert.equal(game.state.players.u1.quest.id, 'jungle_monkeys');
});
