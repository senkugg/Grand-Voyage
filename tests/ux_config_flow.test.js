// UX correction regression tests. These run the real game engine, the real config module and the
// real artwork/adapter resolution. The WhatsApp socket itself is NOT exercised here (see live checks).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame } from '../src/game.js';
import { createMemoryStore } from '../src/platform/store.js';
import { createConfig } from '../src/platform/config.js';
import { resolveArtwork } from '../src/platform/wa/factionCard.js';
import { resolveImage } from '../src/platform/wa/adapter.js';
import { handleOwnerArt } from '../src/platform/wa/ownerArt.js';
import { say, text, register, setup, makeGame } from './helpers.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OWNER = '2349000000000@s.whatsapp.net';
const PIRATE = '2348000000001@s.whatsapp.net';
const MARINE = '2348000000002@s.whatsapp.net';
const LINK1 = 'https://chat.whatsapp.com/FIRSTSEALINK12345';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gs-ux-'));
const tap = (g, senderId, key) => g.handle({ channel: 'dm', senderId, text: key, button: { id: 'menu:' + key, text: key } });

// A store that survives a restart: every save is a JSON round-trip, as on disk.
function diskStore() {
  let data = JSON.stringify(createMemoryStore().load());
  return { load: () => JSON.parse(data), save: (s) => { data = JSON.stringify(s); } };
}

// ---------- faction and starter flow, both sides ----------
test('Pirate and Marine: registration, starter island, starter NPC, starter quest all match the faction', () => {
  const { game } = makeGame({ SEA1_INVITE_LINK: LINK1, OWNER_PHONE: '2349000000000' });
  register(game, PIRATE, '1', 'Ada Ross');
  register(game, MARINE, '2', 'Rin Vale');
  const pi = game.state.players[PIRATE], ma = game.state.players[MARINE];
  assert.equal(pi.faction, 'pirate'); assert.equal(pi.location, 'pirate_start');
  assert.equal(ma.faction, 'marine'); assert.equal(ma.location, 'marine_start');
  assert.match(text(say(game, PIRATE, '!profile')), /Ada Ross[\s\S]*Pirate[\s\S]*Rustwater Cove/);
  assert.match(text(say(game, MARINE, '!profile')), /Rin Vale[\s\S]*Marine[\s\S]*Bastion Quay/);
  assert.doesNotMatch(text(say(game, MARINE, '!profile')), /Rustwater|Pirate\)/);
  assert.match(text(say(game, MARINE, '!island')), /Bastion Quay/);
  assert.doesNotMatch(text(say(game, MARINE, '!island')), /Rustwater/);
});

// ---------- configuration persistence ----------
test('config: a value saved with !set survives a restart (new config object on the same folder)', () => {
  const dir = tmp();
  const c1 = createConfig({ dataDir: dir, env: {} });
  assert.equal(c1.set('sea1_invite', LINK1).ok, true);
  const c2 = createConfig({ dataDir: dir, env: {} });
  assert.equal(c2.get('sea1_invite').value, LINK1);
  assert.equal(c2.get('sea1_invite').source, 'file');
});

test('config: host environment takes priority and the file is not rewritten at startup', () => {
  const dir = tmp();
  createConfig({ dataDir: dir, env: {} }).set('sea1_invite', LINK1);
  const before = fs.readFileSync(path.join(dir, 'config.json'), 'utf8');
  const c = createConfig({ dataDir: dir, env: { SEA1_INVITE_LINK: 'https://chat.whatsapp.com/HOSTLINK999999' } });
  assert.equal(c.get('sea1_invite').source, 'env');
  assert.equal(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'), before, 'startup does not write');
});

test('config: invalid values are refused and nothing is saved', () => {
  const dir = tmp();
  const c = createConfig({ dataDir: dir, env: {} });
  assert.equal(c.set('sea1_invite', 'https://example.com/x').ok, false);
  assert.equal(c.set('sea1_group', 'not-a-jid').ok, false);
  assert.equal(c.set('nope', 'x').ok, false);
  assert.equal(c.get('sea1_invite'), null);
});

test('config: a corrupt config.json is never overwritten (settings would be lost)', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'config.json'), '{not json');
  const logs = [];
  const c = createConfig({ dataDir: dir, env: {}, log: (m) => logs.push(m) });
  assert.equal(c.set('sea1_invite', LINK1).ok, false);
  assert.equal(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'), '{not json');
  assert.ok(logs.some((m) => /could not be read/.test(m)));
});

test('config: startup warnings name the missing setting and never print values', () => {
  const dir = tmp();
  createConfig({ dataDir: dir, env: {} }).set('sea1_invite', LINK1);
  const w = createConfig({ dataDir: dir, env: {} }).warnings().join('\n');
  assert.match(w, /Second Sea invite link is not set/);
  assert.doesNotMatch(w, /FIRSTSEALINK/);
});

// ---------- owner !set ----------
test('owner !set saves a link; non-owners get no reply at all; values are not echoed', () => {
  const dir = tmp();
  const config = createConfig({ dataDir: dir, env: { OWNER_PHONE: '2349000000000' } });
  const store = diskStore();
  const g = createGame({ store, env: { OWNER_PHONE: '2349000000000' }, config, clock: () => 1_700_000_000_000 });
  const nonOwner = text(g.handle({ channel: 'dm', senderId: PIRATE, text: '!set sea1_invite ' + LINK1 }));
  assert.doesNotMatch(nonOwner, /Saved|Owner settings|invite/i, 'non-owner sees nothing about settings');
  assert.equal(config.get('sea1_invite'), null, 'non-owner cannot save');
  const out = text(g.handle({ channel: 'dm', senderId: OWNER, text: '!set sea1_invite ' + LINK1 }));
  assert.match(out, /Saved First Sea invite link/);
  assert.doesNotMatch(out, /FIRSTSEALINK/, 'value not echoed');
  assert.equal(config.get('sea1_invite').value, LINK1);
  assert.doesNotMatch(text(g.handle({ channel: 'dm', senderId: OWNER, text: '!set' })), /FIRSTSEALINK/);
});

test('after !set, the First Sea invitation is sent to a newly registered player (no restart needed)', () => {
  const dir = tmp();
  const config = createConfig({ dataDir: dir, env: {} });
  const g = createGame({ store: diskStore(), env: { OWNER_PHONE: '2349000000000' }, config, clock: () => 1_700_000_000_000 });
  g.handle({ channel: 'dm', senderId: OWNER, text: '!set sea1_invite ' + LINK1 });
  const out = register(g, MARINE, '2', 'Rin Vale');
  assert.ok(out.some((o) => o.channel === 'dm' && o.text.includes(LINK1)));
  assert.doesNotMatch(text(out), /PLACEHOLDER|placeholder/);
});

// ---------- restart: progress and quest state ----------
test('restart: the tour step, the active contract and kill progress all survive a restart', () => {
  const store = diskStore();
  const env = { SEA1_INVITE_LINK: LINK1 };
  const g1 = createGame({ store, env, clock: () => 1_700_000_000_000 });
  register(g1, PIRATE, '1', 'Ada Ross');
  setup(g1, PIRATE, { location: 'pirate_start', level: 1 });
  say(g1, PIRATE, '!tutorial');
  say(g1, PIRATE, '!island');
  tap(g1, PIRATE, 'npc:quest');
  tap(g1, PIRATE, 'inspect:pirate_bandits');
  tap(g1, PIRATE, 'accept:pirate_bandits');
  say(g1, PIRATE, '!hunt');
  const progress = g1.state.players[PIRATE].quest.progress;
  assert.equal(progress, 1);

  const g2 = createGame({ store, env, clock: () => 1_700_000_000_000 });
  assert.equal(g2.state.players[PIRATE].quest.progress, progress);
  assert.equal(g2.state.players[PIRATE].tour.started, true);
});

test('quest completion pays once: finishing the contract, restarting, and hunting again pays nothing extra', () => {
  const store = diskStore();
  const g1 = createGame({ store, env: {}, clock: () => 1_700_000_000_000 });
  register(g1, PIRATE, '1', 'Ada Ross');
  setup(g1, PIRATE, { location: 'pirate_start', level: 1 });
  g1.state.players[PIRATE].quest = { id: 'pirate_bandits', progress: 4 };
  say(g1, PIRATE, '!hunt');
  const p1 = g1.state.players[PIRATE];
  assert.equal(p1.quest, null, 'contract completed');
  const beli = p1.beli, xp = p1.xp;
  const g2 = createGame({ store, env: {}, clock: () => 1_700_000_000_000 });
  const out = text(say(g2, PIRATE, '!hunt'));
  assert.match(out, /no active contract/i);
  assert.equal(g2.state.players[PIRATE].beli, beli, 'no duplicate Beli');
  assert.equal(g2.state.players[PIRATE].xp, xp, 'no duplicate EXP');
});

// ---------- help, stats, navigation ----------
test('!help shows a short guide with buttons, and each button opens its real screen', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  const help = say(game, PIRATE, '!help');
  const dm = help.find((o) => o.channel === 'dm');
  assert.match(dm.text, /captain's guide/);
  assert.deepEqual(dm.buttons.map((b) => b.text), ['My island', 'My quest', 'My stats', 'Sailing', 'Map']);
  assert.doesNotMatch(dm.text, /Unknown|PLACEHOLDER/);
  assert.match(text(tap(game, PIRATE, 'stats')), /to spend|No points to spend/);
  say(game, PIRATE, '!help');
  assert.match(text(tap(game, PIRATE, 'quest')), /No active quest|Quest/);
  say(game, PIRATE, '!help');
  assert.match(text(tap(game, PIRATE, 'map')), /First Sea — charted waters/);
  say(game, PIRATE, '!help');
  assert.match(text(tap(game, PIRATE, 'back')), /Rustwater Cove/);
});

test('!stats opens the stats screen, never the island menu', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  const out = text(say(game, PIRATE, '!stats'));
  assert.match(out, /to spend|No points to spend/);
  assert.match(out, /Melee/);
  assert.doesNotMatch(out, /Tap a button below|island menu/);
});

test('!island shows the island with its artwork key and contextual buttons only', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  const outs = say(game, PIRATE, '!island');
  const dm = outs.find((o) => o.channel === 'dm');
  assert.equal(dm.image, 'islands/pirate_start');
  const labels = dm.buttons.map((b) => b.text);
  assert.ok(labels.includes('Quest Giver') && labels.includes('Sword Dealer') && labels.includes('Boat Dealer'));
  assert.ok(!labels.some((l) => /Military|Cutlass|Fight/.test(l)), 'no irrelevant actions');
});

test('!home says there is no Home Point; !travel, !compass and !map each answer differently', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  assert.match(text(say(game, PIRATE, '!home')), /no Home Point/);
  const travel = say(game, PIRATE, '!travel').find((o) => o.channel === 'dm');
  assert.match(travel.text, /need a boat/);
  assert.ok(travel.buttons.some((b) => b.text === 'Boat Dealer'));
  const compass = text(say(game, PIRATE, '!compass'));
  const map = text(say(game, PIRATE, '!map'));
  assert.notEqual(travel.text, compass);
  assert.notEqual(compass, map);
  assert.match(map, /you are here/);
});

test('with a Dinghy, travel lists charted islands only and says so when there are none', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  setup(game, PIRATE, { location: 'pirate_start', level: 1, dinghy: true });
  game.state.players[PIRATE].discovered = ['pirate_start'];
  const none = say(game, PIRATE, '!travel').find((o) => o.channel === 'dm');
  assert.match(none.text, /No other islands are charted yet/);
  assert.ok(!none.buttons.some((b) => /Verdant|Gallows|Desert|Frozen/.test(b.text)));
});

test('the unknown-command reply points to !help, not to the island menu', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  const out = text(say(game, PIRATE, '!dance'));
  assert.match(out, /!help/);
  assert.doesNotMatch(out, /island menu/);
});

// ---------- hunting is contract-bound ----------
test('!hunt with an active contract fights one enemy per tap, and the reply offers the next step', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  setup(game, PIRATE, { location: 'pirate_start', level: 1 });
  game.state.players[PIRATE].quest = { id: 'pirate_bandits', progress: 0 };
  const out = say(game, PIRATE, '!hunt').find((o) => o.channel === 'dm');
  assert.match(out.text, /Defeated Rustwater Raider/);
  assert.match(out.text, /Quest progress: 1\/5/);
  assert.ok(out.buttons.some((b) => /Hunt again/.test(b.text)));
});

test('!hunt 5 is refused: one fight per tap', () => {
  const { game } = makeGame({});
  register(game, PIRATE, '1', 'Ada Ross');
  setup(game, PIRATE, { location: 'pirate_start', level: 1 });
  game.state.players[PIRATE].quest = { id: 'pirate_bandits', progress: 0 };
  assert.match(text(say(game, PIRATE, '!hunt 5')), /one fight at a time/);
  assert.equal(game.state.players[PIRATE].quest.progress, 0);
});

// ---------- artwork: owner files persist and win over the repo copy ----------
test('artwork: an owner image in the persistent art folder wins even when the repo copy is newer', () => {
  const art = tmp();
  const repoAssets = path.join(root, 'assets');
  const owned = path.join(art, 'faction-pirate.jpg');
  fs.writeFileSync(owned, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
  const past = new Date(2020, 0, 1);
  fs.utimesSync(owned, past, past);
  const found = resolveArtwork(root, 'assets/faction-pirate.png', art);
  assert.equal(found, owned, 'owner art beats the repo file regardless of mtime');
  assert.ok(fs.existsSync(path.join(repoAssets, 'faction-pirate.png')));
});

test('artwork: falls back to the repo copy when the art folder has nothing', () => {
  const found = resolveArtwork(root, 'assets/faction-marine.png', tmp());
  assert.ok(found && found.endsWith('faction-marine.png'));
});

test('artwork: !setart saves into the persistent art folder, not the deployed code folder', async () => {
  const art = tmp();
  const sent = [];
  const download = async () => Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const msg = {
    key: { remoteJid: OWNER, id: 'x1' },
    message: { imageMessage: { mimetype: 'image/png', caption: '!setart marine' } },
  };
  await handleOwnerArt(msg, { env: { OWNER_PHONE: '2349000000000' }, assetRoot: root, artDir: art,
    send: async (to, t) => sent.push(t), download });
  assert.ok(fs.existsSync(path.join(art, 'faction-marine.png')), 'saved to the art folder');
  assert.match(sent.join('\n'), /Saved marine artwork/);
  // The repo copy must not be touched.
  const repo = path.join(root, 'assets', 'faction-marine.png');
  assert.notEqual(fs.statSync(repo).size, 12, 'repo asset not overwritten by the upload');
});

test('island artwork: resolves from the art folder first, then the repo, and reports a missing image as absent', () => {
  const art = tmp();
  fs.mkdirSync(path.join(art, 'islands'), { recursive: true });
  fs.writeFileSync(path.join(art, 'islands', 'pirate_start.jpg'), 'x');
  assert.equal(resolveImage([art, root], 'islands/pirate_start'), path.join(art, 'islands', 'pirate_start.jpg'));
  assert.equal(resolveImage([art, root], 'islands/no_such_island'), null);
});

test('no player-facing text contains a placeholder or a Blox Fruits name across a full First Sea walk', () => {
  for (const [id, sideName] of [[PIRATE, 'pirate'], [MARINE, 'marine']]) {
    const { game } = makeGame({ SEA1_INVITE_LINK: LINK1, OWNER_PHONE: '2349000000000' });
    register(game, id, sideName === 'pirate' ? '1' : '2', 'Captain Test');
    const seen = [];
    for (const c of ['!island', '!quest', '!stats', '!profile', '!map', '!travel', '!compass', '!help', '!tutorial', '!home', '!hunt', '!sea']) {
      seen.push(text(say(game, id, c)));
    }
    const all = seen.join('\n');
    assert.doesNotMatch(all, /PLACEHOLDER|placeholder|Blox|Devil Fruit/i, sideName);
  }
});

test('config: an invite link copied with WhatsApp tracking parameters is accepted and stored clean', () => {
  const dir = tmp();
  const c = createConfig({ dataDir: dir, env: {} });
  const copied = 'https://chat.whatsapp.com/ENUcLzOFs5j1UBQ20y2gci?s=cl&p=i&iam=2';
  assert.equal(c.set('sea1_invite', copied).ok, true);
  assert.equal(c.get('sea1_invite').value, 'https://chat.whatsapp.com/ENUcLzOFs5j1UBQ20y2gci');
  assert.equal(c.set('sea1_invite', 'https://example.com/ENUcLzOFs5j1UBQ20y2gci').ok, false, 'other hosts refused');
  assert.equal(c.set('sea1_invite', '120363343287444056@g.us').ok, false, 'a group JID is refused in the invite slot');
});
