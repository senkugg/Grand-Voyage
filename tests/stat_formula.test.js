import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, register } from './helpers.js';
import { maxHp, maxEnergy } from '../src/engine/player.js';

test('Health = 5 × (Defense + 19) and Energy = 5 × (Melee + 19); a new captain reads 100 / 100', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  assert.equal(p.stats.melee, 1);
  assert.equal(p.stats.defense, 1);
  assert.equal(maxHp(p), 100);
  assert.equal(maxEnergy(p), 100);
  p.stats.melee = 6;
  p.stats.defense = 10;
  assert.equal(maxEnergy(p), 5 * (6 + 19));
  assert.equal(maxHp(p), 5 * (10 + 19));
});
