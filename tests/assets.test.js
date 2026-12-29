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

test('registration shows both faction image areas with their selection labels', () => {
  const { game } = makeGame();
  const out = say(game, 'u1', '!start', 'general');
  const imgs = out.filter((o) => o.image);
  assert.deepEqual(imgs.map((o) => o.image), [FACTION_ARTWORK.pirate.path, FACTION_ARTWORK.marine.path]);
  assert.deepEqual(imgs.map((o) => o.caption), ['1) Pirates', '2) Marines']);
});
