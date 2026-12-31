import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, register, say, text, pick } from './helpers.js';
import { knownDestinations } from '../src/engine/world.js';

test('buying the Dinghy charts Crossroads Hub only; uncharted islands stay hidden and not sailable', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const p = game.state.players.u1;
  assert.deepEqual(knownDestinations(p), [p.location]);
  // Claim the free Dinghy at the Boat Dealer.
  say(game, 'u1', '!island'); pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse'); pick(game, 'u1', 'shop:dinghy');
  const known = knownDestinations(p);
  assert.ok(p.owned.dinghy, 'dinghy claimed');
  assert.ok(known.includes('middle_town'), 'Crossroads Hub charted');
  assert.ok(!known.includes('jungle'), 'neighbour of the starter is NOT charted by the dinghy');
});

test('!spend with more points than you have says what to do', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  game.state.players.u1.statPoints = 5;
  const r = text(say(game, 'u1', '!spend melee 6'));
  assert.match(r, /Not enough points: you have 5\. Type !spend melee 5/);
  assert.equal(game.state.players.u1.statPoints, 5);
});
