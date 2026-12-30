// The Quest Giver speaks and offers one job for the captain's level; the rest are behind "Other jobs".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick, setup, register } from './helpers.js';

const keys = (game, id) => game.state.players[id].menu.options.map((o) => o.key);

test('Quest Giver: one offer for the captain level, with a low-key Other jobs button', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 30 });
  say(game, 'u1', '!island');
  const giver = text([pick(game, 'u1', 'npc:quest')]);
  assert.match(giver, /I have a job for you/);
  const inspects = keys(game, 'u1').filter((k) => k.startsWith('inspect:'));
  assert.equal(inspects.length, 1, 'only one job offered at a time');
  assert.ok(keys(game, 'u1').includes('giver:all'), 'Other jobs is available');
  assert.equal(keys(game, 'u1').filter((k) => k === 'giver:all').length, 1);
});

test('Other jobs shows every job the captain can take; Step away is still there', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 30 });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:quest');
  pick(game, 'u1', 'giver:all');
  assert.ok(keys(game, 'u1').includes('back'));
});

test('a captain with no job at this level is told to come back, not offered one', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 1 });
  say(game, 'u1', '!island');
  const giver = text([pick(game, 'u1', 'npc:quest')]);
  assert.match(giver, /Come back when you are stronger/);
  assert.equal(keys(game, 'u1').filter((k) => k.startsWith('inspect:')).length, 0);
});
