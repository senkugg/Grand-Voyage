// Sword mastery (Phase 3 research): a per-weapon counter, cap 600, pays automatic bonus Sword points.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register, acceptFromGiver, setup, huntOnce } from './helpers.js';
import { ownProfileLines } from '../src/engine/player.js';
const RULES_RESPEC = 500;
import { RULES } from '../src/content/rules.js';

function captain() {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  return game;
}

test('no mastery without a Cutlass', () => {
  const game = captain();
  huntOnce(game, 'u1');
  assert.equal(game.state.players.u1.mastery.sword, 0);
});

test('a kill with a Cutlass adds mastery', () => {
  const game = captain();
  setup(game, 'u1', { cutlass: true });
  huntOnce(game, 'u1');
  assert.equal(game.state.players.u1.mastery.sword, RULES.SWORD_MASTERY_PER_KILL);
});

test('every 50 mastery pays +1 Sword automatically, outside stat points', () => {
  const game = captain();
  setup(game, 'u1', { cutlass: true });
  const p = game.state.players.u1;
  p.mastery.sword = 49;
  const points = p.statPoints;
  const sword = p.stats.sword;
  const out = huntOnce(game, 'u1');
  assert.equal(p.mastery.sword, 50);
  assert.equal(p.stats.sword, sword + 1);
  assert.equal(p.statPoints, points);
  assert.match(out, /Sword mastery 50\/600: \+1 Sword, added automatically/);
});

test('mastery stops at the cap and pays no more bonus', () => {
  const game = captain();
  setup(game, 'u1', { cutlass: true });
  const p = game.state.players.u1;
  p.mastery.sword = RULES.SWORD_MASTERY_CAP - 1;
  huntOnce(game, 'u1');
  assert.equal(p.mastery.sword, RULES.SWORD_MASTERY_CAP);
  const sword = p.stats.sword;
  huntOnce(game, 'u1');
  assert.equal(p.mastery.sword, RULES.SWORD_MASTERY_CAP);
  assert.equal(p.stats.sword, sword);
});

test('profile shows Sword mastery once the Cutlass is owned', () => {
  const game = captain();
  const p = game.state.players.u1;
  assert.ok(!ownProfileLines(p).some((l) => /Sword mastery/.test(l)));
  setup(game, 'u1', { cutlass: true });
  assert.ok(ownProfileLines(p).some((l) => /Sword mastery 0\/600/.test(l)));
});

test('Phase 3 is reachable: help lists !respec, the stats menu offers a reset, and the profile shows an active boost', async () => {
  const { makeGame: mk, say, text, pick, register } = await import('./helpers.js');
  const { game, clock } = mk({});
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  assert.match(text(say(game, 'u1', '!help')), /!respec/);
  const p = game.state.players.u1;
  p.stats.melee = 6; p.beli = 5000;
  say(game, 'u1', '!stats');
  assert.ok(p.menu.options.some((o) => o.key === 'respec:confirm'));
  pick(game, 'u1', 'respec:confirm');
  assert.equal(p.stats.melee, 1);     // the button does the reset and charges the price
  assert.equal(p.beli, 5000 - RULES_RESPEC);
  say(game, 'u1', '!stats');
  p.expBoostUntil = clock.now + 30 * 60000;
  assert.match(text(say(game, 'u1', '!profile')), /EXP boost: 30 min left/);
});
