import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, register, text } from './helpers.js';

test('!start works only in the General Group and shows one cohesive faction onboarding message', () => {
  const { game } = makeGame();
  const dmOut = say(game, 'u1', '!start', 'dm');
  assert.match(text(dmOut), /General Group/);
  const out = say(game, 'u1', '!start', 'general');
  assert.equal(out.length, 1);
  assert.equal(out[0].factionCard, true);
  assert.match(text(out), /WELCOME TO GRAND SEAS/);
  assert.match(text(out), /Choose your side/);
  assert.deepEqual(out[0].buttons, [
    { id: 'faction:pirate', text: 'Choose Pirates' },
    { id: 'faction:marine', text: 'Choose Marines' },
  ]);
});

test('faction choice: invalid reply is refused, Pirate and Marine are accepted', () => {
  const { game } = makeGame();
  say(game, 'u1', '!start', 'general');
  assert.match(text(say(game, 'u1', '9', 'general')), /Reply 1 for Pirates or 2 for Marines/);
  assert.match(text(say(game, 'u1', '1', 'general')), /Pirates welcome you/);
});

test('Pirate registration: starts at Pirate Starter, Lv 1, $100, no auto-activated quest', () => {
  const { game } = makeGame();
  register(game, 'u1', '1', 'Ada Ross');
  const p = game.state.players.u1;
  assert.equal(p.faction, 'pirate');
  assert.equal(p.location, 'pirate_start');
  assert.equal(p.level, 1);
  assert.equal(p.beli, 100);
  assert.equal(p.quest, null, 'quests begin with the Quest Giver NPC');
  assert.deepEqual(p.discovered, ['pirate_start']);
});

test('Marine registration: starts at Marine Starter, no auto-activated quest', () => {
  const { game } = makeGame();
  register(game, 'u2', '2', 'Bo Nash');
  const p = game.state.players.u2;
  assert.equal(p.faction, 'marine');
  assert.equal(p.location, 'marine_start');
  assert.equal(p.quest, null);
  assert.deepEqual(p.discovered, ['marine_start']);
});

test('registration sends a welcome and the Sea 1 invitation privately, never to the General Group', () => {
  const { game } = makeGame({ SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' });
  const out = register(game, 'u1', '1', 'Ada Ross');
  const dms = out.filter((o) => o.channel === 'dm');
  assert.ok(dms.some((o) => /Welcome to Grand Seas/.test(o.text)), 'welcome DM');
  assert.ok(dms.some((o) => /invitation to the First Sea/i.test(o.text) && o.text.includes('https://chat.whatsapp.com/TESTLINK12345')), 'Sea 1 invite DM with the configured link');
  const general = out.filter((o) => o.channel === 'general').map((o) => o.text).join('\n');
  assert.doesNotMatch(general, /chat\.whatsapp|Invitation/);
});

test('without a configured First Sea link the player sees a neutral notice, never placeholder text or a fake link', () => {
  const { game } = makeGame();
  const out = register(game, 'u1');
  assert.doesNotMatch(text(out), /PLACEHOLDER|placeholder|chat\.whatsapp/i);
  assert.match(text(out), /still being prepared/);
});

test('name rules: too short, too long, bad characters and duplicates are refused', () => {
  const { game } = makeGame();
  say(game, 'u1', '!start', 'general'); say(game, 'u1', '1', 'general');
  assert.match(text(say(game, 'u1', 'ab', 'general')), /won't fit on a ship/);
  assert.match(text(say(game, 'u1', 'a'.repeat(17), 'general')), /won't fit on a ship/);
  assert.match(text(say(game, 'u1', 'Bad!Name', 'general')), /letters or numbers/);
  say(game, 'u1', 'Ada Ross', 'general');
  say(game, 'u2', '!start', 'general'); say(game, 'u2', '2', 'general');
  assert.match(text(say(game, 'u2', 'ada ross', 'general')), /already sails under that name/);
});

test('a registered player cannot !start again; an unregistered DM is redirected', () => {
  const { game } = makeGame();
  register(game, 'u1');
  assert.match(text(say(game, 'u1', '!start', 'general')), /already have a captain/);
  assert.match(text(say(game, 'stranger', 'hello', 'dm')), /Type !start in the General Group/);
});

test('in the General Group only !start, !help and !profile <name> work', () => {
  const { game } = makeGame();
  register(game, 'u1');
  assert.match(text(say(game, 'u1', '!hunt', 'general')), /private chat/);
  assert.match(text(say(game, 'u1', '!help', 'general')), /private chat/);
});
