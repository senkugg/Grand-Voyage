import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Jimp, JimpMime } from 'jimp';
import { savePlayerPic, removePlayerPic, hasPlayerPic, picImageKey, picFile } from '../src/platform/wa/playerPic.js';
import { createGame } from '../src/game.js';
import { createMemoryStore } from '../src/platform/store.js';
import { makeGame, register, say, text } from './helpers.js';

const png = async (w, h) => (await new Jimp({ width: w, height: h, color: 0x33aa66ff }).getBuffer(JimpMime.png));

test('profile picture: any PNG is saved as a 512px square JPG; remove works', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-pic-'));
  try {
    const id = '2348000000009@s.whatsapp.net';
    assert.equal(hasPlayerPic(dir, id), false);
    const file = await savePlayerPic(dir, id, await png(800, 300));
    assert.equal(file, picFile(dir, id));
    const buf = fs.readFileSync(file);
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8); // JPEG magic
    const img = await Jimp.read(buf);
    assert.equal(img.bitmap.width, 512);
    assert.equal(img.bitmap.height, 512);
    assert.equal(hasPlayerPic(dir, id), true);
    assert.equal(picImageKey(id).startsWith('pfp/'), true);
    assert.equal(removePlayerPic(dir, id), true);
    assert.equal(hasPlayerPic(dir, id), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('profile picture: non-images are refused with a short reason', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-pic-'));
  try {
    await assert.rejects(savePlayerPic(dir, 'x@s.whatsapp.net', Buffer.from('not an image at all')), /not a PNG or JPG/);
    assert.equal(hasPlayerPic(dir, 'x@s.whatsapp.net'), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('!profile carries the picture when the captain has one; no picture means text only', () => {
  const clock = { now: 1_700_000_000_000 };
  const pics = new Set(['u1']);
  const game = createGame({ store: createMemoryStore(), clock: () => clock.now, env: {}, profilePicOf: (id) => (pics.has(id) ? 'pfp/u1.jpg' : null) });
  register(game, 'u1', '1');
  const withPic = game.handle({ channel: 'dm', senderId: 'u1', text: '!profile' }).flat().find((o) => o && o.text);
  assert.equal(withPic.image, 'pfp/u1.jpg');
  pics.delete('u1');
  const noPic = game.handle({ channel: 'dm', senderId: 'u1', text: '!profile' }).flat().find((o) => o && o.text);
  assert.equal(noPic.image, undefined);
  assert.match(text(say(game, 'u1', '!setpic')), /send a photo in this private chat with the caption !setpic/);
});
