import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACTION_ARTWORK } from '../src/content/assets.js';
import { makeGame, say } from './helpers.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('each faction has an artwork path that exists, marked as placeholder', () => {
  for (const f of ['pirate', 'marine']) {
    const a = FACTION_ARTWORK[f];
    assert.ok(fs.existsSync(path.join(root, a.path)), `${a.path} missing`);
    assert.match(a.status, /PLACEHOLDER/);
  }
});

test('registration uses the two configured artwork paths in ONE combined faction card', () => {
  const { game } = makeGame();
  const out = say(game, 'u1', '!start', 'general');
  assert.equal(out.length, 1);
  assert.equal(out[0].factionCard, true);
  assert.equal(out[0].image, undefined, 'no separate image messages');
  assert.equal(FACTION_ARTWORK.pirate.path, 'assets/faction-pirate.png');
  assert.equal(FACTION_ARTWORK.marine.path, 'assets/faction-marine.png');
});
