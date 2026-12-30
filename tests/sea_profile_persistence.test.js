import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeGame, say, register, text, pick, setup } from './helpers.js';
import { createGame } from '../src/game.js';
import { createJsonStore } from '../src/platform/store.js';
import { inviteFor, AccessError } from '../src/platform/invites.js';

const SEA2 = 'https://chat.whatsapp.com/SECRET-SEA2-LINK';

function walkToCaptain(game, uid) {
  // Test setup for the gate: Lv 700, key, gate boss done, then the real captain action.
  setup(game, uid, { location: 'middle_town', level: 700, dinghy: true, key: true });
  game.state.players[uid].seaGate.gateBossDefeated = true;
  say(game, uid, '!island');
  return pick(game, uid, 'npc:captain');
}

test('sea gate: the captain refuses below Level 700 (negative)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'middle_town', level: 300 });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'npc:captain')]), /Level 700 captains/);
});

test('sea gate: the Military Detective gives the key only at Stonegate Keep (negative elsewhere)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'jungle' });
  say(game, 'u1', '!island');
  assert.ok(!game.state.players.u1.menu.options.some((o) => o.key === 'npc:detective'));
  setup(game, 'u1', { location: 'prison' });
  say(game, 'u1', '!island');
  pick(game, 'u1', 'npc:detective');
  assert.match(text([pick(game, 'u1', 'gate:detective')]), /hands you a key/);
  assert.equal(game.state.players.u1.keyOwned, true);
});

test('sea gate: the cave refuses without the key (negative), then the boss opens it', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  setup(game, 'u1', { location: 'frozen_village', level: 700, key: false });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'gate:cave')]), /You need the key/);
  setup(game, 'u1', { key: true });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'gate:cave')]), /Defeated Frost Admiral/);
  assert.equal(game.state.players.u1.seaGate.gateBossDefeated, true);
});

test('invitations: no Sea 2 link is sent or returned before unlock; access control refuses (negative)', () => {
  const { game } = makeGame({ SEA2_INVITE_LINK: SEA2, SEA1_INVITE_LINK: 'https://chat.whatsapp.com/SEA1' });
  const out = register(game, 'u1', '1');
  assert.doesNotMatch(text(out), /SECRET-SEA2-LINK/);
  assert.match(text(out), /SEA1/);
  const p = game.state.players.u1;
  assert.throws(() => inviteFor(p, 2, { SEA2_INVITE_LINK: SEA2 }), AccessError);
  assert.equal(inviteFor(p, 1, {}).missing, true);
  assert.equal(inviteFor(p, 1, {}).link, null);
});

test('sea unlock: the gate chain opens Sea 2, congratulates privately and sends the Sea 2 invite', () => {
  const { game } = makeGame({ SEA2_INVITE_LINK: SEA2 });
  register(game, 'u1', '1');
  const out = walkToCaptain(game, 'u1');
  const dms = out.map((o) => o.text).join('\n');
  assert.match(dms, /Sea 2 unlocked/);
  assert.match(dms, /SECRET-SEA2-LINK/);
  assert.ok(out.every((o) => o.channel === 'dm'), 'unlock messages are private, not in the General Group');
  assert.ok(game.state.players.u1.unlockedSeas.includes(2));
});

test('sea unlock is one-time: a second captain visit does not resend the link', () => {
  const { game } = makeGame({ SEA2_INVITE_LINK: SEA2 });
  register(game, 'u1', '1');
  walkToCaptain(game, 'u1');
  setup(game, 'u1', { location: 'middle_town' });
  say(game, 'u1', '!island');
  assert.match(text([pick(game, 'u1', 'npc:captain')]), /already unlocked Sea 2/);
});

test('!sea shows the four gate steps with done/undone marks', () => {
  const { game } = makeGame();
  register(game, 'u1', '1');
  const s = text(say(game, 'u1', '!sea'));
  assert.match(s, /◻️ 1\. Reach Level 700/);
  assert.match(s, /◻️ 4\. Sail with the Experienced Captain/);
  assert.match(s, /Sea 2 stays locked/);
});

test('profile: own view shows Beli, public view hides private fields (privacy)', () => {
  const { game } = makeGame();
  register(game, 'u1', '1', 'Ada Ross');
  assert.match(text(say(game, 'u1', '!profile')), /Beli: \$100/);
  const pub = text(say(game, 'u2', '!profile Ada Ross', 'general'));
  assert.match(pub, /Ada Ross[\s\S]*Pirate/);
  assert.match(pub, /Level 1/);
  assert.doesNotMatch(pub, /Beli|Location|Rustwater|Quest/);
  assert.match(text(say(game, 'u2', '!profile Nobody', 'general')), /No captain by that name/);
});

test('persistence: state survives a restart through the JSON store (atomic write)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wrpg-'));
  const file = path.join(dir, 'state.json');
  const clock = { now: 1_700_000_000_000 };
  const g1 = createGame({ store: createJsonStore(file), clock: () => clock.now, env: {} });
  register(g1, 'u1', '2', 'Bo Nash');
  say(g1, 'u1', '!island');
  pick(g1, 'u1', 'npc:quest');
  pick(g1, 'u1', 'inspect:marine_trainees');
  pick(g1, 'u1', 'accept:marine_trainees');
  for (let i = 0; i < 5 && g1.state.players.u1.quest; i++) { say(g1, 'u1', '!island'); pick(g1, 'u1', 'npc:quest'); pick(g1, 'u1', 'hunt:1'); }
  const g2 = createGame({ store: createJsonStore(file), clock: () => clock.now, env: {} });
  const p = g2.state.players.u1;
  assert.equal(p.name, 'Bo Nash');
  assert.equal(p.level, 5);
  assert.equal(p.quest, null);
  assert.ok(!fs.readdirSync(dir).some((f) => f.endsWith('.tmp')), 'no temp files left behind');
});

test('persistence: a corrupt save file is refused loudly, never silently reset (negative)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wrpg-'));
  const file = path.join(dir, 'state.json');
  fs.writeFileSync(file, '{not json');
  assert.throws(() => createJsonStore(file).load(), /unreadable.*Refusing to start/);
});
