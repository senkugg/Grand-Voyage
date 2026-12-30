import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, pick } from './helpers.js';
import { textOf, buttonOf } from '../src/platform/wa/adapter.js';
import { ISLANDS } from '../src/content/islands.js';
import { QUESTS } from '../src/content/quests.js';

// Complete registration through a faction button tap, as the WhatsApp adapter delivers it.
function registerWithTap(game, uid, tapMessage, name) {
  const button = buttonOf(tapMessage);
  const label = textOf(tapMessage);
  say(game, uid, '!start', 'general');
  game.handle({ channel: 'general', senderId: uid, text: label, button });
  return game.handle({ channel: 'general', senderId: uid, text: name, button: null });
}

const PIRATE_TAP = { message: { templateButtonReplyMessage: { selectedId: 'faction:pirate', selectedDisplayText: 'Choose Pirates' } } };
const MARINE_TAP = { message: { templateButtonReplyMessage: { selectedId: 'faction:marine', selectedDisplayText: 'Choose Marines' } } };
// Some clients report the 1-based button position as the id. The visible label must still win.
const MARINE_INDEX_TAP = { message: { templateButtonReplyMessage: { selectedId: '1', selectedDisplayText: 'Choose Marines' } } };

test('Pirate registration path: Pirate identity, Pirate starter, matching welcome and profile', () => {
  const { game } = makeGame();
  const out = registerWithTap(game, 'pir', PIRATE_TAP, 'Ada Ross');
  const p = game.state.players.pir;
  assert.equal(p.faction, 'pirate');
  assert.equal(p.location, 'pirate_start');
  assert.deepEqual(p.discovered, ['pirate_start']);
  assert.equal(p.quest, null, 'no automatic quest');
  assert.equal(p.tutorial.stage, 'arrive');
  const welcome = out.flat().map((o) => o.text).join('\n');
  assert.match(welcome, /Welcome aboard, Ada Ross/);
  const dmText = game.state.players.pir && text([say(game, 'pir', '!profile')]);
  assert.match(dmText, /Pirate/);
  assert.doesNotMatch(dmText, /Marine/);
  assert.match(dmText, new RegExp(ISLANDS.pirate_start.name.replace(/[[\]]/g, '\\$&')));
  assert.equal(ISLANDS[p.location].faction, 'pirate');
  assert.equal(QUESTS.pirate_bandits.island, 'pirate_start');
});

test('Marine registration path: Marine identity, Marine starter, matching welcome and profile', () => {
  const { game } = makeGame();
  registerWithTap(game, 'mar', MARINE_TAP, 'Bo Nash');
  const p = game.state.players.mar;
  assert.equal(p.faction, 'marine');
  assert.equal(p.location, 'marine_start');
  assert.deepEqual(p.discovered, ['marine_start']);
  assert.equal(p.quest, null);
  const profile = text([say(game, 'mar', '!profile')]);
  assert.match(profile, /Marine/);
  assert.doesNotMatch(profile, /Pirate/);
  assert.match(profile, new RegExp(ISLANDS.marine_start.name.replace(/[[\]]/g, '\\$&')));
  say(game, 'mar', '!island');
  const keys = game.state.players.mar.menu.options.map((o) => o.key);
  assert.ok(keys.includes('explore:quay_supply_crate'), 'Marine starter has its own discovery');
  pick(game, 'mar', 'npc:quest');
  assert.match(text([pick(game, 'mar', 'inspect:marine_trainees')]), /Recruit drill/);
});

test('Marine chosen with a 1-based index id still registers as Marine (label is authoritative)', () => {
  const { game } = makeGame();
  registerWithTap(game, 'mar2', MARINE_INDEX_TAP, 'Cy Vale');
  assert.equal(game.state.players.mar2.faction, 'marine');
  assert.equal(game.state.players.mar2.location, 'marine_start');
});

test('an unrecognised faction tap is refused and never silently becomes Pirate (negative)', () => {
  const { game } = makeGame();
  say(game, 'x1', '!start', 'general');
  const out = game.handle({ channel: 'general', senderId: 'x1', text: '3', button: { id: '3', text: '' } });
  assert.match(text(out), /Tap Choose Pirates or Choose Marines/);
  assert.equal(game.state.pending.x1.step, 'faction');
  assert.equal(game.state.players.x1, undefined);
});

test('faction is fixed at selection: a later message cannot change it (negative)', () => {
  const { game } = makeGame();
  say(game, 'm1', '!start', 'general');
  game.handle({ channel: 'general', senderId: 'm1', text: 'Choose Marines', button: { id: 'faction:marine', text: 'Choose Marines' } });
  assert.equal(game.state.pending.m1.faction, 'marine');
  say(game, 'm1', 'Choose Pirates', 'general'); // typed at the name step: treated as a name, not a faction switch
  game.handle({ channel: 'general', senderId: 'm1', text: 'Dana Fox', button: null });
  assert.equal(game.state.players.m1.faction, 'marine');
  assert.equal(game.state.players.m1.location, 'marine_start');
});
