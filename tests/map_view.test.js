import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeGame, say, register, text } from './helpers.js';
import { mapView } from '../src/engine/mapView.js';
import { renderMapPng } from '../src/platform/wa/mapImage.js';
import { CHART_POS, ISLANDS } from '../src/content/islands.js';

const start = () => ({ id: 'cap@s.whatsapp.net', location: 'pirate_start', visited: ['pirate_start'], discovered: ['pirate_start'] });

test('map view: lone starter island zooms in; more charted islands zoom out', () => {
  const one = mapView(start());
  const many = mapView({ ...start(), location: 'jungle', visited: ['pirate_start', 'jungle'],
    discovered: ['pirate_start', 'marine_start', 'middle_town', 'jungle', 'pirate_village', 'desert'] });
  assert.equal(one.islands.length, 1);
  assert.equal(one.islands[0].state, 'current');
  assert.ok(one.view.w < many.view.w, 'camera is wider once more islands are charted');
  assert.equal(many.islands.find((i) => i.id === 'jungle').state, 'current');
  assert.equal(many.islands.find((i) => i.id === 'pirate_start').state, 'visited');
  assert.equal(many.islands.find((i) => i.id === 'desert').state, 'charted');
  assert.equal(one.width, 1000);
  assert.equal(one.height, 700);
});

test('map view: uncharted islands are never drawn, and later seas are never included', () => {
  const v = mapView(start());
  const ids = v.islands.map((i) => i.id);
  assert.deepEqual(ids, ['pirate_start']);
  assert.ok(!ids.includes('fountain_city'));
});

test('map view: every island has a chart position and a real name', () => {
  for (const id of Object.keys(ISLANDS)) {
    assert.ok(CHART_POS[id], `missing chart position for ${id}`);
  }
  for (const isl of mapView(start()).islands) {
    assert.doesNotMatch(isl.name, /PLACEHOLDER|\[|undefined/);
  }
});

test('map: renders a PNG per captain, and each captain gets their own file', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-map-'));
  try {
    const a = await renderMapPng(mapView(start()), dir);
    const b = await renderMapPng(mapView({ ...start(), id: 'other@s.whatsapp.net' }), dir);
    assert.notEqual(a, b);
    const png = fs.readFileSync(a);
    assert.equal(png.slice(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), 1000);
    assert.equal(png.readUInt32BE(20), 700);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('!map attaches the captain map and keeps the text list and buttons', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1');
  const outs = say(game, 'u1', '!map').flat(Infinity);
  const mapOut = outs.find((o) => o && o.mapView);
  assert.ok(mapOut, 'map reply carries a mapView');
  assert.equal(mapOut.mapView.islands[0].id, 'pirate_start');
  assert.match(mapOut.text, /First Sea/);
  assert.ok(mapOut.buttons.some((b) => b.id === 'menu:travel'));
  assert.doesNotMatch(text([mapOut]), /undefined/);
});
