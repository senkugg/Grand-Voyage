// EXP boost (Phase 3 research): ×2 EXP, duration stacks, sold at the Sword Dealer with time-based prices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick, register, acceptFromGiver, huntOnce } from './helpers.js';
import { RULES } from '../src/content/rules.js';

const MIN = 60 * 1000;

function captainAtSwordDealer() {
  const { game, clock } = makeGame({});
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  return { game, clock };
}

test('the Sword Dealer offers boosts, and only the ones the captain can afford', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  p.beli = 400;
  pick(game, 'u1', 'npc:sword');
  const out = text([pick(game, 'u1', 'npc:sword:browse')]);
  assert.match(out, /EXP Boost/);
  const keys = p.menu.options.map((o) => o.key);
  assert.ok(keys.includes('shop:boost:30'));
  assert.ok(!keys.includes('shop:boost:60'));
});

test('buying a boost charges the time price and sets the boost', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  p.beli = 5000;
  pick(game, 'u1', 'npc:sword'); pick(game, 'u1', 'npc:sword:browse');
  const before = clock.now;
  const out = text([pick(game, 'u1', 'shop:boost:60')]);
  assert.match(out, /EXP boost bought/);
  assert.equal(p.beli, 5000 - 550);
  assert.ok(p.expBoostUntil >= before + 60 * MIN - 1000);
});

test('buying while a boost is active adds the minutes (duration stacks)', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  p.beli = 5000;
  pick(game, 'u1', 'npc:sword'); pick(game, 'u1', 'npc:sword:browse');
  pick(game, 'u1', 'shop:boost:30');
  const until = p.expBoostUntil;
  pick(game, 'u1', 'shop:boost:30');
  assert.ok(Math.abs((p.expBoostUntil - until) - 30 * MIN) < 1000);
});

test('an active boost doubles EXP from a kill; without one it does not', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  huntOnce(game, 'u1');
  assert.equal(p.exp, RULES.KILL_XP);
  p.exp = 0;
  p.expBoostUntil = clock.now + 10 * MIN;
  huntOnce(game, 'u1');
  assert.equal(p.exp, RULES.KILL_XP * RULES.EXP_BOOST_MULTIPLIER);
});

test('an expired boost gives normal EXP and no Beli change', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  p.expBoostUntil = clock.now - 1000;
  const beli = p.beli;
  huntOnce(game, 'u1');
  assert.equal(p.exp, RULES.KILL_XP);
  assert.equal(p.beli, beli + RULES.KILL_BELI);
});

test('no boost button without enough Beli, and nothing is charged', () => {
  const { game } = captainAtSwordDealer();
  const p = game.state.players.u1;
  p.beli = 10;
  pick(game, 'u1', 'npc:sword'); pick(game, 'u1', 'npc:sword:browse');
  assert.ok(!p.menu.options.some((o) => o.key.startsWith('shop:boost')));
  assert.equal(p.expBoostUntil, 0);
  assert.equal(p.beli, 10);
});

test('each captain can buy 2 boosts per window; the third is sold out until restock', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  p.beli = 50000;
  pick(game, 'u1', 'npc:sword'); pick(game, 'u1', 'npc:sword:browse');
  pick(game, 'u1', 'shop:boost:30');
  const second = text([pick(game, 'u1', 'shop:boost:30')]);
  // The second purchase re-shows the Sword Dealer, now sold out for this window.
  assert.match(second, /Sold out for now/);
  assert.ok(!p.menu.options.some((o) => o.key.startsWith('shop:boost')));
  const beli = p.beli;
  // Once the window restarts, stock comes back.
  clock.now += 6 * 60 * MIN + MIN;
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:sword'); pick(game, 'u1', 'npc:sword:browse');
  assert.ok(p.menu.options.some((o) => o.key === 'shop:boost:30'));
  assert.equal(p.beli, beli);
});

test('low-level penalty: a kill 50+ levels below gives half EXP; the boost still doubles it', () => {
  const { game, clock } = captainAtSwordDealer();
  const p = game.state.players.u1;
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  p.level = 60;   // enemy is Lv 5: 55 levels below
  huntOnce(game, 'u1');
  assert.equal(p.exp, Math.floor(RULES.KILL_XP * RULES.LOW_LEVEL_EXP_FACTOR));
  p.exp = 0;
  p.expBoostUntil = clock.now + 10 * MIN;
  huntOnce(game, 'u1');
  assert.equal(p.exp, Math.floor(RULES.KILL_XP * RULES.LOW_LEVEL_EXP_FACTOR) * RULES.EXP_BOOST_MULTIPLIER);
});
