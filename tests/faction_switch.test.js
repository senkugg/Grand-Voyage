import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, register, say, pick, text, setup } from './helpers.js';

test('Recruiter: offered only on starter islands, offers the other faction, free switch keeps level, stats, Beli', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1'); // Pirate
  setup(game, 'u1', { beli: 300, level: 12 });
  const p = game.state.players.u1;
  p.stats.melee = 4;
  say(game, 'u1', '!island');
  assert.ok(p.menu.options.some((o) => o.key === 'npc:recruit'), 'recruiter on Pirate Starter');
  assert.match(text([pick(game, 'u1', 'npc:recruit')]), /Marine Recruiter/);
  assert.match(text([pick(game, 'u1', 'switch:faction')]), /You have joined the Marines/);
  assert.equal(p.faction, 'marine');
  assert.equal(p.level, 12);
  assert.equal(p.beli, 300);
  assert.equal(p.stats.melee, 4);
});

test('Recruiter: not offered away from the starter islands', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle' });
  say(game, 'u1', '!island');
  assert.ok(!game.state.players.u1.menu.options.some((o) => o.key === 'npc:recruit'));
});

test('Recruiter: refused while sailing', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:recruit');
  p.travel = { to: 'jungle', arriveAt: 9e15 };
  assert.match(text([pick(game, 'u1', 'switch:faction')]), /Not while you are sailing|sailing/);
  assert.equal(p.faction, 'pirate');
});

test('Recruiter: a Marine at Marine Starter is offered the Pirates; switching back is allowed', () => {
  const { game } = makeGame({});
  register(game, 'u1', '2'); // Marine
  const p = game.state.players.u1;
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'npc:recruit')]), /Pirate Recruiter/);
  pick(game, 'u1', 'switch:faction');
  assert.equal(p.faction, 'pirate');
});
