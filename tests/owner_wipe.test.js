import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { createMemoryStore } from '../src/platform/store.js';
import { say, text, register } from './helpers.js';

const OWNER = '2349063387817@s.whatsapp.net';
const OTHER = '2348088888888@s.whatsapp.net';

const gameWith = (env = {}) => createGame({ store: createMemoryStore(), clock: () => 1_700_000_000_000, env });

test('wipe is disabled for everyone when no owner is configured', () => {
  const g = gameWith();
  register(g, OWNER, '1', 'Ada Ross');
  assert.equal(text(say(g, OWNER, '!wipe', 'dm')), '');
  assert.equal(text(say(g, OWNER, '!wipe all', 'dm')), '');
  assert.equal(g.state.players[OWNER].name, 'Ada Ross');
});

test('non-owner cannot wipe their own or anyone else data', () => {
  const g = gameWith({ OWNER_PHONE: '2349063387817' });
  register(g, OWNER, '1', 'Ada Ross');
  register(g, OTHER, '2', 'Bo Nash');
  assert.equal(text(say(g, OTHER, '!wipe', 'dm')), '');
  assert.equal(text(say(g, OTHER, '!wipe Ada Ross', 'dm')), '');
  assert.equal(text(say(g, OTHER, '!wipe all', 'dm')), '');
  assert.equal(g.state.players[OWNER].name, 'Ada Ross');
  assert.equal(g.state.players[OTHER].name, 'Bo Nash');
});

test('owner can wipe own captain, releasing the name, and register again (full re-test)', () => {
  const g = gameWith({ OWNER_PHONE: '2349063387817:31@s.whatsapp.net' }); // :device suffix is ignored
  register(g, OWNER, '1', 'Ada Ross');
  assert.equal(g.state.names['ada ross'], OWNER);

  const out = say(g, OWNER, '!wipe', 'dm');
  assert.match(text(out), /Deleted captain Ada Ross/);
  assert.equal(g.state.players[OWNER], undefined);
  assert.equal(g.state.names['ada ross'], undefined);

  // Registration flow works from scratch again.
  const start = say(g, OWNER, '!start', 'general');
  assert.equal(start.length, 1);
  assert.equal(start[0].factionCard, true);
  assert.match(text(say(g, OWNER, '2', 'general')), /Marines welcome you/);
  say(g, OWNER, 'Ada Ross', 'general');
  assert.equal(g.state.players[OWNER].faction, 'marine');
});

test('owner wipe also clears pending registration and works with no captain', () => {
  const g = gameWith({ OWNER_PHONE: '2349063387817' });
  say(g, OWNER, '!start', 'general');
  assert.deepEqual(g.state.pending[OWNER], { step: 'faction' });
  assert.match(text(say(g, OWNER, '!wipe', 'dm')), /Deleted/);
  assert.equal(g.state.pending[OWNER], undefined);
  assert.match(text(say(g, OWNER, '!wipe', 'dm')), /No captain data to delete/);
});

test('owner can wipe a named captain or all captains', () => {
  const g = gameWith({ OWNER_PHONE: '2349063387817' });
  register(g, OWNER, '1', 'Ada Ross');
  register(g, OTHER, '2', 'Bo Nash');

  assert.match(text(say(g, OWNER, '!wipe Bo Nash', 'dm')), /Deleted Bo Nash/);
  assert.equal(g.state.players[OTHER], undefined);
  assert.equal(g.state.names['bo nash'], undefined);
  assert.equal(g.state.players[OWNER].name, 'Ada Ross');

  assert.match(text(say(g, OWNER, '!wipe all', 'dm')), /deleted all 1 captain/);
  assert.deepEqual(g.state.players, {});
  assert.deepEqual(g.state.names, {});
  assert.deepEqual(g.state.pending, {});
});

test('wipe is private-chat only; @lid senders are not matched by phone digits', () => {
  const g = gameWith({ OWNER_PHONE: '2349063387817' });
  register(g, OWNER, '1', 'Ada Ross');
  assert.match(text(say(g, OWNER, '!wipe', 'general')), /Continue in your private chat/);
  assert.equal(g.state.players[OWNER].name, 'Ada Ross');
  assert.equal(text(say(g, '2349063387817@lid', '!wipe', 'dm')), '');
  assert.equal(g.state.players[OWNER].name, 'Ada Ross');
});
