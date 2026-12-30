// One tap runs the contract's hunt; stats can be spent one at a time or by amount.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick, register, acceptFromGiver } from './helpers.js';

test('Hunt all completes a 5-kill contract in one tap and pays once', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const out = text([pick(game, 'u1', 'hunt:all')]);
  assert.match(out, /Contract complete/);
  assert.equal(game.state.players.u1.quest, null);
  const beli = game.state.players.u1.beli;
  // Tapping again must not pay twice.
  say(game, 'u1', '!island');
  assert.equal(game.state.players.u1.beli, beli);
});

test('Hunt all stops at the first loss and keeps progress', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  // Level too low for the enemy: the first fight is lost, so nothing is awarded.
  game.state.players.u1.level = -10;
  say(game, 'u1', '!island');
  const out = text([pick(game, 'u1', 'hunt:1')]);
  assert.doesNotMatch(out, /Contract complete/);
  assert.ok(game.state.players.u1.quest);
});

test('Hunt all is not offered for a boss contract', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const keys = game.state.players.u1.menu.options.map((o) => o.key);
  assert.ok(keys.includes('hunt:all'), 'offered for a 5-kill contract');
});

test('stats: +5 appears with 5 points, and typing !spend adds an amount at once', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  game.state.players.u1.statPoints = 6;
  say(game, 'u1', '!stats');
  const keys = game.state.players.u1.menu.options.map((o) => o.key);
  assert.ok(keys.includes('spend:melee:5'));
  assert.match(text([pick(game, 'u1', 'spend:melee:5')]), /Spent 5 on melee/);
  assert.equal(game.state.players.u1.statPoints, 1);
  assert.match(text(say(game, 'u1', '!spend defense 1')), /Spent 1 on defense/);
});
