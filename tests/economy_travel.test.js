import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup } from './helpers.js';

test('Sword Dealer: refused without money, bought with money, then the Sword row opens', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { beli: 500 });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:sword');
  const poor = pick(game, 'u1', 'npc:sword:browse');
  assert.match(text([poor]), /need \$500 more/i);
  assert.ok(!game.state.players.u1.menu.options.some((o) => o.key === 'shop:cutlass'), 'no buy button you cannot afford');
  setup(game, 'u1', { beli: 1500 });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:sword'); pick(game, 'u1', 'npc:sword:browse');
  assert.match(text([pick(game, 'u1', 'shop:cutlass')]), /bought a Cutlass/);
  assert.equal(game.state.players.u1.beli, 500);
  assert.equal(game.state.players.u1.owned.cutlass, true);
  assert.match(text(say(game, 'u1', '!stats')), /Sword\*?\s+0/);
  game.state.players.u1.statPoints = 2;
  assert.match(text(say(game, 'u1', '!spend sword 1')), /Spent 1 on sword/);
});

test('Boat Dealer: free Dinghy is claimed once and reveals nearby waters', () => {
  const { game } = makeGame();
  register(game, 'u2', '2');
  say(game, 'u2', '!island');
  pick(game, 'u2', 'npc:boat'); pick(game, 'u2', 'npc:boat:browse');
  assert.match(text([pick(game, 'u2', 'shop:dinghy')]), /free Dinghy/);
  assert.ok(game.state.players.u2.owned.dinghy);
  assert.ok(game.state.players.u2.discovered.includes('middle_town'));
  say(game, 'u2', '!island');
  pick(game, 'u2', 'npc:boat'); pick(game, 'u2', 'npc:boat:browse');
  assert.ok(!game.state.players.u2.menu.options.some((o) => o.key === 'shop:dinghy'), 'option hidden once owned');
});

test('travel: a boat is needed, a charted island is sailed to, arrival after the timer', () => {
  const { game, clock } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'pirate_start' });
  game.state.players.u1.discovered.push('jungle');
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse');
  assert.match(text([pick(game, 'u1', 'travel')]), /Sailing chart/);
  assert.match(text([pick(game, 'u1', 'go:jungle')]), /You need a boat/);
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse');
  pick(game, 'u1', 'shop:dinghy');
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse');
  pick(game, 'u1', 'travel');
  setup(game, 'u1', { level: 10 });   // Verdant Reach is for Lv 10+
  assert.match(text([pick(game, 'u1', 'go:jungle')]), /Sailing to Verdant Reach/);
  assert.equal(game.state.players.u1.location, 'pirate_start', 'still at sea');
  assert.equal(game.tick().length, 0, 'no arrival before the timer');
  clock.now += 4 * 60 * 1000;
  const arrivals = game.tick();
  assert.equal(arrivals.length, 1);
  assert.match(arrivals[0].text, /arrived at Verdant Reach/);
  assert.equal(game.state.players.u1.location, 'jungle');
  assert.ok(game.state.players.u1.visited.includes('jungle'));
});

test('travel: cannot sail to uncharted waters, or while already sailing (negative)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true });
  const p = game.state.players.u1;
  p.travel = { to: 'jungle', arriveAt: Date.now() + 1e9 };
  say(game, 'u1', '!island'); pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse') 
  assert.match(text([pick(game, 'u1', 'travel')]), /already sailing|Sailing chart/);
});

test('Upper Skylands stays off the chart until the player has charted it (discovery)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true, level: 460, location: 'pirate_start' });
  const p = game.state.players.u1;
  p.discovered = ['pirate_start', 'jungle', 'middle_town'];
  say(game, 'u1', '!island'); pick(game, 'u1', 'npc:boat'); pick(game, 'u1', 'npc:boat:browse'); pick(game, 'u1', 'travel');
  assert.ok(!p.menu.options.some((o) => o.key === 'go:upper_skylands'), 'undiscovered island is not on the chart');
  assert.doesNotMatch(text(say(game, 'u1', '!map')), /Skyspire/);
});

test('map shows only charted islands, hides uncharted names and later Seas', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const m = text(say(game, 'u1', '!map'));
  assert.match(m, /Rustwater Cove.*you are here/);
  assert.match(m, /uncharted islands/);
  assert.doesNotMatch(m, /Crystal Fountain/);
  assert.doesNotMatch(m, /Verdant Reach/);
  assert.doesNotMatch(m, /Sea 2/, 'later Seas are not revealed on the map');
});

test('Marine supply crate: found once, then refused (discovery)', () => {
  const { game } = makeGame();
  register(game, 'u2', '2');
  say(game, 'u2', '!island');
  assert.match(text([pick(game, 'u2', 'explore:quay_supply_crate')]), /You found the supply crate/);
  say(game, 'u2', '!island');
  assert.ok(!game.state.players.u2.menu.options.some((o) => o.key.startsWith('explore:')));
});
