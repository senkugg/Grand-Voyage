// Compass by level: points at the island whose band holds the captain's level, and a level-up says where it points.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register, setup, acceptFromGiver, huntOnce } from './helpers.js';
import { expToNextLevel } from '../src/engine/levels.js';
import { compassIsland } from '../src/engine/world.js';

test('a level-15 captain on the starter island is not sent back to the starter island', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  say(game, 'u1', '!island');
  setup(game, 'u1', { level: 15 });
  const out = text(say(game, 'u1', '!compass'));
  assert.doesNotMatch(out, /Rustwater Cove/);
  assert.doesNotMatch(out, /Verdant Reach/);   // uncharted: not named
  assert.match(out, /not on your chart yet/);
});

test('once Verdant Reach is charted, the compass says it suits the level', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  say(game, 'u1', '!island');
  setup(game, 'u1', { level: 15 });
  game.state.players.u1.discovered.push('jungle');
  assert.equal(compassIsland(game.state.players.u1), 'jungle');
  assert.match(text(say(game, 'u1', '!compass')), /Next suitable island: Verdant Reach \(Lv 10–30\)/);
});

test('a level-up message says where the compass points', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const p = game.state.players.u1;
  p.level = 9;
  p.exp = expToNextLevel(9) - 1;
  const out = huntOnce(game, 'u1');
  assert.match(out, /LEVEL UP! Lv 9 → Lv 10/);
  assert.match(out, /🧭 Compass:/);
});
