// Dealers greet first and list goods only after "Browse"; the compass speaks at a level-up only when the next island changes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick, register, setup, acceptFromGiver, huntOnce } from './helpers.js';
import { expToNextLevel } from '../src/engine/levels.js';

test('the Sword Dealer greets first, with no prices or goods until Browse', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  const greet = text([pick(game, 'u1', 'npc:sword')]);
  assert.match(greet, /Sword Dealer/);
  assert.match(greet, /What are you after/);
  assert.doesNotMatch(greet, /\$1000|EXP Boost|Stock:/);
  assert.ok(game.state.players.u1.menu.options.some((o) => o.key === 'npc:sword:browse'));
  const goods = text([pick(game, 'u1', 'npc:sword:browse')]);
  assert.match(goods, /Cutlass/);
  assert.match(goods, /EXP Boost/);
});

test('the Boat Dealer greets first, then lists boats', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  const greet = text([pick(game, 'u1', 'npc:boat')]);
  assert.match(greet, /Boat Dealer/);
  assert.doesNotMatch(greet, /Dinghy/);
  assert.match(text([pick(game, 'u1', 'npc:boat:browse')]), /Free Dinghy/);
});

test('the compass speaks at a level-up only when the next island changes', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const p = game.state.players.u1;
  p.level = 2;
  p.exp = expToNextLevel(2) - 1;
  assert.match(huntOnce(game, 'u1'), /🧭 Compass:/);   // first change: says so
  p.exp = expToNextLevel(3) - 1;
  assert.doesNotMatch(huntOnce(game, 'u1'), /🧭 Compass:/);  // same island: silent
});
