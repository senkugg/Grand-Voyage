// Sword mastery (Phase 3 research): a per-weapon counter, cap 600, pays automatic bonus Sword points.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register, acceptFromGiver, setup, huntOnce } from './helpers.js';
import { ownProfileLines } from '../src/engine/player.js';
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
