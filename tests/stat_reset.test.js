// Stat reset (!respec): allocated points return to the pool for a Beli price; Sword mastery bonus stays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register } from './helpers.js';
import { RULES } from '../src/content/rules.js';

function captain() {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  return game;
}

test('nothing to reset on a fresh captain', () => {
  const game = captain();
  assert.match(text(say(game, 'u1', '!respec')), /no allocated points/);
});

test('without confirm, nothing changes and the cost is shown', () => {
  const game = captain();
  const p = game.state.players.u1;
  p.stats.melee = 6; p.stats.defense = 4; p.beli = 5000; p.statPoints = 0;
  const out = text(say(game, 'u1', '!respec'));
  assert.match(out, /8 points back for \$500/);
  assert.equal(p.stats.melee, 6);
  assert.equal(p.statPoints, 0);
  assert.equal(p.beli, 5000);
});

test('confirm returns allocated points and charges the price', () => {
  const game = captain();
  const p = game.state.players.u1;
  p.stats.melee = 6; p.stats.defense = 4; p.beli = 5000; p.statPoints = 0;
  const out = text(say(game, 'u1', '!respec confirm'));
  assert.match(out, /Stats reset/);
  assert.equal(p.stats.melee, 1);
  assert.equal(p.stats.defense, 1);
  assert.equal(p.statPoints, 8);
  assert.equal(p.beli, 5000 - RULES.RESPEC_PRICE_BELI);
});

test('Sword mastery bonus points are kept on reset', () => {
  const game = captain();
  const p = game.state.players.u1;
  p.owned.cutlass = true;
  p.mastery.sword = 100;   // pays 2 automatic points
  p.stats.sword = 2;
  p.beli = 5000;
  assert.match(text(say(game, 'u1', '!respec confirm')), /no allocated points/);
  assert.equal(p.stats.sword, 2);
});

test('refused without enough Beli', () => {
  const game = captain();
  const p = game.state.players.u1;
  p.stats.melee = 6; p.beli = 10;
  assert.match(text(say(game, 'u1', '!respec confirm')), /costs \$500/);
  assert.equal(p.stats.melee, 6);
});

test('refused while sailing', () => {
  const game = captain();
  const p = game.state.players.u1;
  p.stats.melee = 6; p.beli = 5000;
  p.travel = { to: 'x', arriveAt: Date.now() + 60000 };
  assert.match(text(say(game, 'u1', '!respec confirm')), /while sailing/);
  assert.equal(p.stats.melee, 6);
});
