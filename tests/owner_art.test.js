import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleOwnerArt } from '../src/platform/wa/ownerArt.js';
import { composeFactionCard, resolveArtwork } from '../src/platform/wa/factionCard.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OWNER = '2349063387817@s.whatsapp.net';
const OTHER = '2348088888888@s.whatsapp.net';
const env = { OWNER_PHONE: '2349063387817' };

function tmpRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-ownerart-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  // Minimal stand-ins with distinct bytes for the two sides.
  fs.writeFileSync(path.join(dir, 'assets', 'faction-pirate.png'), Buffer.from('OLD-PIRATE'));
  fs.writeFileSync(path.join(dir, 'assets', 'faction-marine.png'), Buffer.from('OLD-MARINE'));
  return dir;
}

function msg({ jid = OWNER, text, id = 'm1', image = null } = {}) {
  return {
    type: 'notify',
    key: { remoteJid: jid, id, fromMe: false },
    message: image ? { imageMessage: { caption: text, mimetype: image.mimetype } } : { conversation: text },
  };
}

test('!art is owner-only and reports the exact files the bot sees', async () => {
  const dir = tmpRoot();
  const replies = [];
  const send = async (to, t) => replies.push({ to, t });
  try {
    assert.equal(await handleOwnerArt(msg({ jid: OTHER, text: '!art' }), { env, assetRoot: dir, send }), false);
    assert.equal(replies.length, 0);

    assert.equal(await handleOwnerArt(msg({ text: '!art' }), { env, assetRoot: dir, send }), true);
    assert.match(replies[0].t, /pirate: assets\/faction-pirate\.png/);
    assert.match(replies[0].t, /marine: assets\/faction-marine\.png/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('!setart saves a JPG from the owner, removes stale .png, and refreshes the card', async () => {
  const dir = tmpRoot();
  const replies = [];
  const send = async (to, t) => replies.push({ to, t });
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]); // JPEG magic; save/detect only
  const download = async () => jpg;
  try {
    // Non-owner cannot upload.
    assert.equal(await handleOwnerArt(msg({ jid: OTHER, text: '!setart pirate', image: { mimetype: 'image/jpeg' } }),
      { env, assetRoot: dir, send, download }), false);
    assert.equal(fs.existsSync(path.join(dir, 'assets', 'faction-pirate.png')), true);

    // Owner replaces Pirate with a JPG; caption arrives as imageMessage.caption.
    assert.equal(await handleOwnerArt(msg({ text: '!setart pirate', image: { mimetype: 'image/jpeg' } }),
      { env, assetRoot: dir, send, download }), true);
    assert.equal(fs.existsSync(path.join(dir, 'assets', 'faction-pirate.png')), false, 'stale png removed');
    assert.equal(fs.readFileSync(path.join(dir, 'assets', 'faction-pirate.jpg')).equals(jpg), true);
    assert.equal(resolveArtwork(dir, 'assets/faction-pirate.png'), path.join(dir, 'assets', 'faction-pirate.jpg'));
    assert.match(replies[0].t, /Saved pirate artwork/);

    // !art now reports the new file.
    replies.length = 0;
    await handleOwnerArt(msg({ text: '!art' }), { env, assetRoot: dir, send });
    assert.match(replies[0].t, /faction-pirate\.jpg/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('newest file wins when both .png and .jpg exist for a faction', async () => {
  const dir = tmpRoot();
  try {
    const jpgPath = path.join(dir, 'assets', 'faction-pirate.jpg');
    fs.copyFileSync(path.join(root, 'assets', 'faction-pirate.png'), jpgPath);
    const future = Date.now() + 60_000;
    fs.utimesSync(jpgPath, future / 1000, future / 1000);
    assert.equal(resolveArtwork(dir, 'assets/faction-pirate.png'), jpgPath);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('!setart without a photo asks for one instead of silently failing', async () => {
  const dir = tmpRoot();
  const replies = [];
  try {
    assert.equal(await handleOwnerArt(msg({ text: '!setart marine' }), {
      env, assetRoot: dir, send: async (_, t) => replies.push(t),
    }), true);
    assert.match(replies[0], /Send your image as a photo/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('owner can upload island artwork by island id, and an unknown id is refused', async () => {
  const dir = tmpRoot();
  const replies = [];
  const send = async (to, t) => replies.push({ to, t });
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
  const download = async () => jpg;
  try {
    assert.equal(await handleOwnerArt(msg({ text: '!setart pirate_start', image: { mimetype: 'image/jpeg' } }),
      { env, assetRoot: dir, send, download }), true);
    assert.equal(fs.readFileSync(path.join(dir, 'assets', 'islands', 'pirate_start.jpg')).equals(jpg), true);
    assert.match(replies[replies.length - 1].t, /Saved artwork for Rustwater Cove/);
    assert.equal(await handleOwnerArt(msg({ text: '!setart not_an_island', image: { mimetype: 'image/jpeg' } }),
      { env, assetRoot: dir, send, download }), true);
    assert.match(replies[replies.length - 1].t, /island id such as/);
    assert.equal(fs.existsSync(path.join(dir, 'assets', 'islands', 'not_an_island.jpg')), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
