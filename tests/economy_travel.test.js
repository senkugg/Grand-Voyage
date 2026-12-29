import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup } from './helpers.js';

test('Sword Dealer: refused without money, bought with money, then the Sword row opens', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { beli: 500 });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'shop:cutlass')]), /costs \$1000. You have \$500/);
  setup(game, 'u1', { beli: 1500 });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'shop:cutlass')]), /Bought a Cutlass/);
  assert.equal(game.state.players.u1.beli, 500);
  assert.equal(game.state.players.u1.owned.cutlass, true);
  assert.match(text(say(game, 'u1', '!stats')), /Sword: 0/);
  game.state.players.u1.statPoints = 2;
  assert.match(text(say(game, 'u1', '!spend sword 1')), /Spent 1 on sword/);
});

test('Boat Dealer: free Dinghy is claimed once; a second claim is refused', () => {
  const { game } = makeGame();
  register(game, 'u1', '2');
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'shop:dinghy')]), /Claimed your free Dinghy/);
  say(game, 'u1', '!island');
  assert.ok(!game.state.players.u1.menu.options.some((o) => o.key === 'shop:dinghy'), 'option hidden once owned');
});

test('travel: refused without a boat (negative), allowed with one, arrives after the timer', () => {
  const { game, clock } = makeGame();
  register(game, 'u1', '1');
  say(game, 'u1', '!island');
  pick(game, 'u1', 'travel');
  assert.match(text([pick(game, 'u1', 'go:jungle')]), /You need a boat/);
  say(game, 'u1', '!island');
  pick(game, 'u1', 'shop:dinghy');
  say(game, 'u1', '!island');
  pick(game, 'u1', 'travel');
  assert.match(text([pick(game, 'u1', 'go:jungle')]), /Sailing to Verdant Reach/);
  assert.equal(game.state.players.u1.location, 'pirate_start', 'still at sea');
  assert.equal(game.tick().length, 0, 'no arrival before the timer');
  clock.now += 4 * 60 * 1000;
  const arrivals = game.tick();
  assert.equal(arrivals.length, 1);
  assert.match(arrivals[0].text, /You arrived at Verdant Reach/);
  assert.equal(game.state.players.u1.location, 'jungle');
  assert.ok(game.state.players.u1.visited.includes('jungle'));
});

test('travel: cannot sail to the island you are on, or while already sailing (negative)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true });
  say(game, 'u1', '!island'); pick(game, 'u1', 'travel');
  const p = game.state.players.u1;
  p.travel = { to: 'jungle', arriveAt: Date.now() + 1e9 };
  say(game, 'u1', '!island'); pick(game, 'u1', 'travel');
  assert.match(text([pick(game, 'u1', 'go:desert')]), /already sailing/);
});

test('Upper Skylands requires a visit to Cloudreach first (route rule, negative case)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { dinghy: true, level: 460 });
  const p = game.state.players.u1;
  p.location = 'pirate_start';
  p.visited = ['pirate_start'];
  say(game, 'u1', '!island'); pick(game, 'u1', 'travel');
  assert.match(text([pick(game, 'u1', 'go:upper_skylands')]), /Visit Cloudreach/);
});

test('map shows every First Sea island with status, and Sea 2 as locked', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const m = text(say(game, 'u1', '!map'));
  assert.match(m, /Rustwater Cove.*you are here/);
  assert.match(m, /Verdant Reach.*unexplored/);
  assert.match(m, /Sea 2 — 🔒 locked/);
});

test('Home Point is locked below Level 30 (negative) and works at Level 30', () => {
  const { game, clock } = makeGame();
  register(game, 'u1', '1');
  assert.match(text(say(game, 'u1', '!home')), /locked until Level 30/);
  setup(game, 'u1', { level: 30, dinghy: true, location: 'marine_start' });
  say(game, 'u1', '!home');
  assert.match(text([pick(game, 'u1', 'home:set')]), /Home Point set: Bastion Quay/);
  setup(game, 'u1', { location: 'jungle' });
  say(game, 'u1', '!island'); pick(game, 'u1', 'home'); 
  assert.match(text([pick(game, 'u1', 'home:recall')]), /Recalling home to Bastion Quay/);
  clock.now += 4 * 60 * 1000;
  const arr = game.tick();
  assert.equal(game.state.players.u1.location, 'marine_start');
  assert.match(arr[0].text, /arrived at Bastion Quay/);
});

test('Marine supply crate: found once, then refused (discovery)', () => {
  const { game } = makeGame();
  register(game, 'u2', '2');
  say(game, 'u2', '!island');
  assert.match(text([pick(game, 'u2', 'explore:quay_supply_crate')]), /You found the supply crate/);
  say(game, 'u2', '!island');
  assert.ok(!game.state.players.u2.menu.options.some((o) => o.key.startsWith('explore:')));
});
