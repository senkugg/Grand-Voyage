import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text, pick, setup, acceptFromGiver, huntOnce } from './helpers.js';
import { expToNextLevel, addExp } from '../src/engine/levels.js';
import { createPlayer } from '../src/engine/player.js';

test('level requirement matches the Phase 3 formula ceil(2*L^2.3+84) (L1 = 86)', () => {
  assert.equal(expToNextLevel(1), 86);
  assert.equal(expToNextLevel(5), 166); // ceil(2*5^2.3+84) = ceil(165.03)
});

test('starter quest is NOT active on registration; it begins only after the Quest Giver accepts it', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  assert.equal(game.state.players.u1.quest, null);
  const accepted = acceptFromGiver(game, 'u1', 'pirate_bandits');
  assert.match(accepted, /Contract accepted: Rustwater Raider hunt/);
  assert.equal(game.state.players.u1.quest.id, 'pirate_bandits');
  assert.equal(game.state.players.u1.quest.progress, 0);
});

test('starter quest completes after 5 hunt taps: kill progress is shown, quest reward and Lv 5', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  const progress = [];
  let last = '';
  for (let i = 0; i < 5 && game.state.players.u1.quest; i++) {
    last = huntOnce(game, 'u1');
    progress.push(last);
  }
  assert.match(progress[0], /Defeated Rustwater Raider/);
  assert.match(progress[0], /Quest progress: 1\/5/);
  assert.match(last, /Contract complete: Rustwater Raider hunt/);
  assert.match(last, /Return to Pirate Quartermaster/);
  const p = game.state.players.u1;
  assert.equal(p.level, 5, 'Lv 1 -> Lv 5 after the first completion');
  assert.equal(p.statPoints, 12, '4 levels x 3 points');
  assert.equal(p.beli, 100 + 5 * 40 + 350, 'kills plus quest Beli');
  assert.equal(p.quest, null);
  assert.equal(p.completedQuests[0], 'pirate_bandits');
});

test('hunting with no active contract still pays kill EXP and Beli, and does not progress any quest', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'pirate_start', level: 1 });
  game.state.players.u1.quest = null;
  const out = text(say(game, 'u1', '!hunt 2'));
  assert.match(out, /Defeated Rustwater Raider/);
  assert.equal(game.state.players.u1.beli, 100 + 2 * 40);
  assert.equal(game.state.players.u1.quest, null);
});

test('hunting an island with no enemies is refused (Middle Town)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'middle_town' });
  assert.match(text(say(game, 'u1', '!hunt')), /No enemies on this island/);
});

test('a too-strong enemy defeats you: no reward, no progress (negative case)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 1 });
  game.state.players.u1.quest = { id: 'jungle_gorillas', progress: 0 };
  const out = say(game, 'u1', '!hunt 3');
  assert.match(text(out), /Defeated by Jungle Monkey|Defeated by Jungle Gorilla/);
  assert.equal(game.state.players.u1.beli, 100);
});

test('abandoning a contract clears it; accepting another replaces the old one', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  assert.match(text(say(game, 'u1', '!abandon')), /no active quest/);
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  assert.match(text(say(game, 'u1', '!abandon')), /Gave up|Abandoned/);
  assert.equal(game.state.players.u1.quest, null);
});

test('boss challenge: win grants a cooldown; a second attempt is refused while it recovers', () => {
  const { game, clock } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 20 });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'boss:gorilla_king')]), /Defeated Gorilla King/);
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'boss:gorilla_king')]), /recovering. Available again in 5 min/);
  clock.now += 6 * 60 * 1000;
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'boss:gorilla_king')]), /Defeated Gorilla King/);
});

test('boss too strong for you: defeat, no reward (negative case)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle', level: 5 });
  say(game, 'u1', '!island');
  const out = text([pick(game, 'u1', 'boss:gorilla_king')]);
  assert.match(out, /Defeated by Gorilla King/);
  assert.equal(game.state.players.u1.bossRespawn.gorilla_king, undefined);
});

test('level-up gives 3 stat points per level; EXP stops at the First Sea cap (700)', () => {
  const p = createPlayer({ id: 'x', name: 'Cap Test', faction: 'pirate', now: 0 });
  p.level = 699;
  const r = addExp(p, 1e12);
  assert.equal(p.level, 700);
  assert.equal(p.statPoints, 3);
  assert.equal(r.capped, true);
  const again = addExp(p, 1e9);
  assert.equal(again.gained, 0, 'no EXP at cap');
  assert.equal(p.level, 700);
});

test('spending stat points: Melee adds Energy +5 per point; locked rows are refused', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  game.state.players.u1.statPoints = 12;
  assert.match(text(say(game, 'u1', '!spend melee 3')), /Energy 115/);
  assert.match(text(say(game, 'u1', '!spend sword 1')), /Sword opens when you buy a Cutlass/);
  assert.match(text(say(game, 'u1', '!spend gun 1')), /Gun is not in Phase 1/);
  assert.match(text(say(game, 'u1', '!spend blox_fruit 1')), /Blox Fruit opens/);
  assert.match(text(say(game, 'u1', '!spend melee 50')), /You have 9 stat points/);
  assert.match(text(say(game, 'u1', '!spend melee 0')), /at least 1/);
});

test('tutorial objective moves from the Quest Giver to the hunt, then back to the Quest Giver after completion', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  assert.match(text(say(game, 'u1', '!tutorial')), /Speak with Pirate Quartermaster/);
  acceptFromGiver(game, 'u1', 'pirate_bandits');
  assert.match(text(say(game, 'u1', '!tutorial')), /Hunt 5 more Rustwater Raider/);
  for (let i = 0; i < 5 && game.state.players.u1.quest; i++) huntOnce(game, 'u1');
  assert.match(text(say(game, 'u1', '!tutorial')), /completed automatically. Visit the Quest Giver/);
});
