// Phase 4 core: one fruit at a time (placeholder fruits), mastery-gated moves, turn-based use in a contract fight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick, register, setup, acceptFromGiver, huntOnce } from './helpers.js';
import { buyFruit, unlockedMoves, useMove } from '../src/engine/fruit.js';

test('the Fruit Dealer greets first, goods only on Browse, and is on the starter island', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  const greet = text([pick(game, 'u1', 'npc:fruit')]);
  assert.match(greet, /Fruit Dealer/);
  assert.doesNotMatch(greet, /Ember Fruit/);
  const goods = text([pick(game, 'u1', 'npc:fruit:browse')]);
  assert.match(goods, /Ember Fruit/);
  assert.ok(!game.state.players.u1.menu.options.some((o) => o.key === 'shop:fruit:placeholder_a'), 'no buy button when broke');
  game.state.players.u1.beli = 10000;
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:fruit');
  pick(game, 'u1', 'npc:fruit:browse');
  assert.ok(game.state.players.u1.menu.options.some((o) => o.key === 'shop:fruit:placeholder_a'));
});

test('buying a fruit equips it, costs Beli, and replacing it keeps the old fruit mastery', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  p.beli = 10000;
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:fruit');
  pick(game, 'u1', 'npc:fruit:browse');
  pick(game, 'u1', 'shop:fruit:placeholder_a');
  assert.equal(p.fruit, 'placeholder_a');
  assert.equal(p.beli, 9000);
  p.fruitMastery.placeholder_a = 5;
  const r = buyFruit(p, 'placeholder_b');
  assert.equal(r.ok, true);
  assert.equal(p.fruit, 'placeholder_b');
  assert.equal(p.fruitMastery.placeholder_a, 5);       // the old fruit keeps its mastery
  assert.equal(buyFruit(p, 'placeholder_b').ok, false); // already eaten
});

test('a fruit the captain cannot afford is refused with the price', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  p.beli = 10;
  const r = buyFruit(p, 'placeholder_c');
  assert.equal(r.ok, false);
  assert.match(r.reason, /costs \$6000/);
  assert.equal(p.fruit, null);
});

test('moves unlock at their mastery; locked moves cannot be used', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  p.fruit = 'placeholder_a';
  p.fruitMastery = { placeholder_a: 0 };
  assert.deepEqual(unlockedMoves(p).map((m) => m.key), []);
  assert.equal(useMove(p, 'Z').ok, false);
  p.fruitMastery.placeholder_a = 1;
  assert.deepEqual(unlockedMoves(p).map((m) => m.key), ['Z']);
  assert.equal(useMove(p, 'X').ok, false);
  p.fruitMastery.placeholder_a = 50;
  assert.deepEqual(unlockedMoves(p).map((m) => m.key), ['Z', 'X']);
});

test('a fruit move is used in a contract fight: one turn, mastery goes up', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  const p = game.state.players.u1;
  p.fruit = 'placeholder_a';
  p.fruitMastery = { placeholder_a: 1 };
  say(game, 'u1', '!island');
  huntOnce(game, 'u1');
  assert.ok(p.menu.options.some((o) => o.key === 'fruit:use:Z'), 'Z is offered in the fight menu');
  assert.ok(!p.menu.options.some((o) => o.key === 'fruit:use:X'), 'X stays locked');
  const out = text([pick(game, 'u1', 'fruit:use:Z')]);
  assert.match(out, /Ember Jab/);
  assert.equal(p.fruitMastery.placeholder_a, 2);
});

test('!fruit shows the eaten fruit, its mastery and its moves', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  assert.match(text(say(game, 'u1', '!fruit')), /not eaten a fruit/);
  p.fruit = 'placeholder_a';
  p.fruitMastery = { placeholder_a: 60 };
  const t = text(say(game, 'u1', '!fruit'));
  assert.match(t, /Ember Fruit/);
  assert.match(t, /Ember Jab — ready/);
  assert.match(t, /Ember Burst — ready/);
  assert.match(t, /Ember Wall — at mastery 100/);
});

test('!fruit works in the First Sea group', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  assert.match(text(say(game, 'u1', '!fruit', 'sea1')), /fruit|Ember Fruit/);
});
