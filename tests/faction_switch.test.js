import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, register, say, pick, text, setup } from './helpers.js';
import { canTravel } from '../src/engine/world.js';

test('Faction is permanent: no switch is offered at any island', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  assert.ok(!game.state.players.u1.menu.options.some((o) => /recruit|switch/.test(o.key)));
});

test('Sloop: Pirates pay $300 once; a Sloop alone allows sailing', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1'); // Pirate
  setup(game, 'u1', { beli: 350 });
  const p = game.state.players.u1;
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'npc:boat'), pick(game, 'u1', 'npc:boat:browse')]), /Sloop\W+\$300/);
  assert.match(text([pick(game, 'u1', 'shop:sloop')]), /bought a Sloop for \$300/);
  assert.equal(p.beli, 50);
  assert.equal(p.owned.sloop, true);
  const r = canTravel(p, 'middle_town');
  assert.ok(!r.reason || !/need a boat/.test(r.reason), 'a Sloop counts as a boat');
});

test('Sloop: Marines see and pay the $150 price', () => {
  const { game } = makeGame({});
  register(game, 'u2', '2'); // Marine
  setup(game, 'u2', { beli: 200 });
  const p = game.state.players.u2;
  say(game, 'u2', '!island');
  assert.match(text([pick(game, 'u2', 'npc:boat'), pick(game, 'u2', 'npc:boat:browse')]), /Sloop\W+\$150/);
  assert.match(text([pick(game, 'u2', 'shop:sloop')]), /bought a Sloop for \$150/);
  assert.equal(p.beli, 50);
});

test('Sloop: no buy button and a clear amount when Beli is short', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  setup(game, 'u1', { beli: 100 });
  say(game, 'u1', '!island');
  const screen = text([pick(game, 'u1', 'npc:boat'), pick(game, 'u1', 'npc:boat:browse')]);
  assert.match(screen, /need \$200 more/i);
  assert.ok(!game.state.players.u1.menu.options.some((o) => o.key === 'shop:sloop'), 'no buy button you cannot afford');
});
