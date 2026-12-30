import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { say, text, register, makeGame } from './helpers.js';
import { destinationOf, resolveImage } from '../src/platform/wa/adapter.js';
import { createMemoryStore } from '../src/platform/store.js';

const SEA = '120363000000000099@g.us';
const env = { SEA1_GROUP_JID: SEA };
const PIRATE = '2348000000001@s.whatsapp.net';
const MARINE = '2348000000002@s.whatsapp.net';

// A store that survives a restart: every save is a JSON round-trip, as on disk.
function diskStore() {
  let data = JSON.stringify(createMemoryStore().load());
  return {
    load: () => JSON.parse(data),
    save: (s) => { data = JSON.stringify(s); },
  };
}
function boot(store, extra = {}) {
  let now = 1_700_000_000_000;
  return createGame({ store, clock: () => now, env: { ...env, ...extra } });
}
const join = (g, id, participant = id) => g.handleGroupUpdate({ id: SEA, author: id, participants: [participant], action: 'add' });
// Tour steps go to the First Sea group when the tour started there (a join), otherwise to the captain's DM.
const tourOuts = (outs) => outs.filter((o) => (o.channel === 'dm' || o.channel === 'sea1') && /Tour \d\/\d/.test(o.text));

test('a join to the First Sea group starts the tour for a registered player, once', () => {
  const g = makeGame(env).game;
  register(g, PIRATE, '1', 'Ada Ross');
  const outs = join(g, PIRATE);
  const announce = outs.find((o) => o.channel === 'sea1');
  assert.ok(announce, 'public arrival message sent to the First Sea group');
  assert.equal(announce.to, SEA);
  assert.deepEqual(announce.mentions, [PIRATE]);
  assert.equal(tourOuts(outs).length, 1, 'first tour step is posted in the First Sea group');
  assert.equal(tourOuts(outs)[0].channel, 'sea1');
  assert.equal(tourOuts(outs)[0].to, SEA);
  assert.equal(g.state.players[PIRATE].tour.step, 0);
  // A duplicate join event must not restart or re-announce.
  const again = join(g, PIRATE);
  assert.equal(again.length, 0);
  assert.equal(g.state.players[PIRATE].tour.step, 0);
});

test('a join before registration starts the tour right after registration', () => {
  const g = makeGame(env).game;
  say(g, MARINE, '!start', 'general');
  join(g, MARINE);
  assert.equal(g.state.players[MARINE], undefined);
  const outs = register(g, MARINE, '2', 'Rin Vale');
  assert.equal(tourOuts(outs).length, 1);
  assert.equal(g.state.players[MARINE].tour.started, true);
  const step1 = g.handle({ channel: 'dm', senderId: MARINE, text: '', button: { id: 'tour:next', text: 'Next' } });
  assert.match(text(step1), /You serve the Marines/);
});

test('joins to other groups, removals and an unset SEA1_GROUP_JID do nothing', () => {
  const g = makeGame(env).game;
  register(g, PIRATE, '1', 'Ada Ross');
  assert.equal(g.handleGroupUpdate({ id: '120363000000000011@g.us', action: 'add', participants: [PIRATE] }).length, 0);
  assert.equal(g.handleGroupUpdate({ id: SEA, action: 'remove', participants: [PIRATE] }).length, 0);
  assert.equal(g.state.players[PIRATE].tour, undefined);
  const unset = makeGame({}).game;
  register(unset, PIRATE, '1', 'Ada Ross');
  assert.equal(unset.handleGroupUpdate({ id: SEA, action: 'add', participants: [PIRATE] }).length, 0);
});

test('leave and rejoin never restart a tour, and a finished player is not pushed back into it', () => {
  const store = diskStore();
  const g = boot(store);
  register(g, PIRATE, '1', 'Ada Ross');
  join(g, PIRATE);
  const p = g.state.players[PIRATE];
  p.tour.done = true;
  store.save(g.state);
  g.handleGroupUpdate({ id: SEA, action: 'remove', participants: [PIRATE] });
  assert.equal(join(g, PIRATE).length, 0, 'rejoin after leaving does not restart the tour');
  assert.equal(p.tour.done, true);
});

test('tour progress and the started flag survive a restart', () => {
  const store = diskStore();
  const g = boot(store);
  register(g, PIRATE, '1', 'Ada Ross');
  join(g, PIRATE);
  // Tap Next twice through the button path.
  g.handle({ channel: 'dm', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  g.handle({ channel: 'dm', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  assert.equal(g.state.players[PIRATE].tour.step, 2);
  // Restart: a fresh game on the same saved state.
  const g2 = boot(store);
  assert.equal(g2.state.players[PIRATE].tour.step, 2);
  assert.equal(join(g2, PIRATE).length, 0, 'no duplicate tour after restart');
  const outs = g2.handle({ channel: 'dm', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  assert.match(text(outs), /Tour 4\/9/);
});

test('!tutorial starts the tour for a player who never joined the group (fallback)', () => {
  const g = makeGame(env).game;
  register(g, PIRATE, '1', 'Ada Ross');
  const outs = say(g, PIRATE, '!tutorial');
  assert.equal(tourOuts(outs).length, 1);
  assert.equal(g.state.players[PIRATE].tour.started, true);
  // Typing it again resumes at the same step instead of starting over.
  const again = say(g, PIRATE, '!tutorial');
  assert.match(text(again), /Tour 1\/9/);
});

test('tour text follows the faction, with the starter island and its NPCs', () => {
  const g = makeGame(env).game;
  register(g, PIRATE, '1', 'Ada Ross');
  register(g, MARINE, '2', 'Rin Vale');
  join(g, PIRATE);
  join(g, MARINE);
  const p = g.state.players[PIRATE], m = g.state.players[MARINE];
  assert.notEqual(p.location, m.location, 'the two factions start on different islands');
  const pOut = g.handle({ channel: 'dm', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  const mOut = g.handle({ channel: 'dm', senderId: MARINE, text: '', button: { id: 'tour:next', text: 'Next' } });
  assert.match(text(pOut), /You sail with the Pirates/);
  assert.doesNotMatch(text(pOut), /serve the Marines/);
  assert.match(text(mOut), /You serve the Marines/);
  assert.doesNotMatch(text(mOut), /sail with the Pirates/);
});

test('final tour step opens the island with its artwork and no placeholder text', () => {
  const g = makeGame(env).game;
  register(g, PIRATE, '1', 'Ada Ross');
  say(g, PIRATE, '!tutorial');
  let outs = [];
  for (let i = 0; i < 8; i++) outs = g.handle({ channel: 'dm', senderId: PIRATE, text: '', button: { id: 'tour:next', text: 'Next' } });
  assert.equal(g.state.players[PIRATE].tour.step, 8);
  const done = g.handle({ channel: 'dm', senderId: PIRATE, text: '', button: { id: 'tour:done', text: 'Open my island' } });
  assert.ok(done.some((o) => o.image && o.image.startsWith('islands/')), 'island screen carries artwork key');
  assert.equal(g.state.players[PIRATE].tour.done, true);
  assert.doesNotMatch(text(done), /PLACEHOLDER/);
});

test('adapter routes sea1 outputs to the First Sea group and resolves extension-less art', () => {
  assert.equal(destinationOf({ channel: 'sea1', to: SEA }, 'G', SEA), SEA);
  assert.equal(destinationOf({ channel: 'sea1' }, 'G', null), null);
  assert.equal(destinationOf({ channel: 'dm', to: PIRATE }, 'G', SEA), PIRATE);
  assert.equal(resolveImage('/nonexistent-root', 'assets/islands/nowhere'), null);
});
