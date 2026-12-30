// The map shows the next suitable island (same target as the compass), and never names an uncharted one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register, setup } from './helpers.js';
import { mapView } from '../src/engine/mapView.js';
import { mapLines } from '../src/engine/world.js';

function captainAt15() {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  say(game, 'u1', '!island');
  setup(game, 'u1', { level: 15 });
  return game.state.players.u1;
}

test('uncharted next island: the text map says so without naming it', () => {
  const p = captainAt15();
  const lines = mapLines(p).join('\n');
  assert.match(lines, /Next suitable island is not on your chart yet/);
  assert.doesNotMatch(lines, /Verdant Reach/);
  assert.equal(mapView(p).islands.some((i) => i.state === 'next'), false);
});

test('charted next island: the text map marks it and the picture state is next', () => {
  const p = captainAt15();
  p.discovered.push('jungle');
  const lines = mapLines(p).join('\n');
  assert.match(lines, /Verdant Reach — Lv 10–30 · ➡️ next suitable island/);
  const jungle = mapView(p).islands.find((i) => i.id === 'jungle');
  assert.equal(jungle.state, 'next');
});

test('the captain standing on the next island is shown as here, not next', () => {
  const p = captainAt15();
  p.discovered.push('jungle');
  p.location = 'jungle';
  p.visited.push('jungle');
  assert.equal(mapView(p).islands.find((i) => i.id === 'jungle').state, 'current');
});
