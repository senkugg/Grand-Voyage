// One tap runs the contract's hunt; stats can be spent one at a time or by amount.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick, register, acceptFromGiver } from './helpers.js';

test('Grind all: one tap starts a timed grind; it pays once when the time is up', () => {
  const { game, clock } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const p = game.state.players.u1;
  const beli0 = p.beli;
  const out = text([pick(game, 'u1', 'hunt:all')]);
  assert.match(out, /You start grinding/);
  assert.ok(p.grind, 'grind is running');
  assert.ok(p.quest, 'nothing is paid yet');
  // A second tap does not start another grind.
  assert.match(text([pick(game, 'u1', 'grind:check')]), /Grinding/);
  // Halfway through: still running, nothing paid.
  clock.now += 60 * 1000;
  game.tick();
  assert.ok(p.grind);
  assert.equal(p.beli, beli0);
  // Full time: finished, the contract completes and pays once.
  clock.now += 2 * 60 * 1000;
  game.tick();
  assert.equal(p.grind, null);
  assert.equal(p.quest, null);
  const paid = p.beli;
  game.tick();
  assert.equal(p.beli, paid, 'does not pay twice');
});

test('Grind stop keeps the kills finished so far', () => {
  const { game, clock } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const p = game.state.players.u1;
  pick(game, 'u1', 'hunt:all');
  clock.now += 60 * 1000;   // half of the 2 minutes: about 2 or 3 of 5 kills
  const out = text([pick(game, 'u1', 'grind:stop')]);
  assert.match(out, /Grind stopped after \d+ kill/);
  assert.equal(p.grind, null);
  assert.ok(p.quest && p.quest.progress >= 1 && p.quest.progress < 5, 'partial progress is kept');
});

test('while grinding: no sailing, and the screen offers only check and stop', async () => {
  const { canTravel } = await import('../src/engine/world.js');
  const { game } = makeGame({});
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  say(game, 'u1', '!island');
  const p = game.state.players.u1;
  pick(game, 'u1', 'hunt:all');
  assert.match(canTravel(p, 'middle_town').reason, /grinding/);
  assert.deepEqual(p.menu.options.map((o) => o.key), ['grind:check', 'grind:stop']);
});
