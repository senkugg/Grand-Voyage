// Travel level gate: a captain cannot sail to an island above their level, even if it is charted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register, setup, pick } from './helpers.js';
import { canTravel } from '../src/engine/world.js';

function sailor(level) {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  say(game, 'u1', '!island');
  setup(game, 'u1', { level, dinghy: true });
  const p = game.state.players.u1;
  p.discovered = ['pirate_start', 'jungle', 'pirate_village', 'desert', 'frozen_village'];
  return { game, p };
}

test('a level 1 captain cannot sail to Frostmere (Lv 90+), even though it is charted', () => {
  const { p } = sailor(1);
  const r = canTravel(p, 'frozen_village');
  assert.equal(r.ok, false);
  assert.match(r.reason, /Frostmere is for Level 90\+/);
});

test('at the island\'s level the captain may sail there', () => {
  const { p } = sailor(90);
  assert.deepEqual(canTravel(p, 'frozen_village'), { ok: true });
});

test('the sailing button refuses a too-high island and charges nothing', () => {
  const { game, p } = sailor(1);
  say(game, 'u1', '!island');
  pick(game, 'u1', 'travel');
  const out = text([pick(game, 'u1', 'go:frozen_village')]);
  assert.match(out, /is for Level 90\+/);
  assert.equal(p.location, 'pirate_start');
  assert.equal(p.travel, null);
});
