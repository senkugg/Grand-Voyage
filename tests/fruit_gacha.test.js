// Fruit Gacha (Phase 4): researched Level 50, price formula, 2-hour per-captain cooldown; result separate from presentation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gachaPrice, gachaStatus, drawGacha, spinGacha } from '../src/engine/gacha.js';
import { GACHA, PROPOSED_RARITY_WEIGHTS } from '../src/content/gacha.js';

const MIN = 60 * 1000;
const pool = { common: ['a'], uncommon: ['b'], rare: ['c'], legendary: ['d'], mythical: ['e', 'f'] };
const p0 = (over = {}) => ({ level: 50, beli: 1e9, gachaReadyAt: 0, ...over });

test('price follows the researched formula: 25,000 + 150 × (level − 1)', () => {
  assert.equal(gachaPrice(50), 32350);      // research §4 check value
  assert.equal(gachaPrice(1), 25000);
  assert.equal(gachaPrice(2800), 25000 + 150 * 2799); // = 444,850, research §4
});

test('Level 50 is required', () => {
  const st = gachaStatus(p0({ level: 49 }), 0);
  assert.equal(st.ok, false);
  assert.match(st.reason, /Level 50/);
});

test('cooldown is 2 hours per captain', () => {
  assert.equal(GACHA.COOLDOWN_MINUTES, 120);
  const p = p0({ gachaReadyAt: 120 * MIN });
  const st = gachaStatus(p, 0);
  assert.equal(st.ok, false);
  assert.match(st.reason, /120 min/);
  assert.equal(gachaStatus(p, 120 * MIN).reason.includes('recharges'), false);
});

test('the roll stays locked until the roster and odds are approved', () => {
  assert.equal(GACHA.APPROVED, false);
  const st = gachaStatus(p0(), 0);
  assert.equal(st.ok, false);
  assert.match(st.reason, /not open yet/);
});

test('a spin charges the price, starts the cooldown and returns a fruit (approval switched on for this test only)', () => {
  GACHA.APPROVED = true;
  try {
    const p = p0({ level: 50, beli: 40000 });
    const r = spinGacha(p, 1000, { pool, rng: () => 0 });
    assert.equal(r.ok, true);
    assert.equal(r.price, 32350);
    assert.equal(p.beli, 40000 - 32350);
    assert.equal(p.gachaReadyAt, 1000 + 120 * MIN);
    assert.equal(r.fruitId, 'a');             // result from the draw, not from presentation
    const again = spinGacha(p, 1000 + 60 * MIN, { pool, rng: () => 0 });
    assert.equal(again.ok, false);            // still cooling down after 1 hour
    assert.equal(p.beli, 40000 - 32350);      // nothing charged during cooldown
  } finally {
    GACHA.APPROVED = false;
  }
});

test('a spin is refused when Beli is short, and nothing is charged', () => {
  GACHA.APPROVED = true;
  try {
    const p = p0({ level: 50, beli: 100 });
    const r = spinGacha(p, 0, { pool, rng: () => 0 });
    assert.equal(r.ok, false);
    assert.match(r.reason, /costs \$32350/);
    assert.equal(p.beli, 100);
    assert.equal(p.gachaReadyAt, 0);
  } finally {
    GACHA.APPROVED = false;
  }
});

test('drawGacha: rarity by weight, then a fruit uniformly within that rarity', () => {
  // rng 0 -> first rarity (common), first fruit in its group
  assert.deepEqual(drawGacha({ pool, weights: PROPOSED_RARITY_WEIGHTS, rng: () => 0 }), { rarity: 'common', fruitId: 'a' });
  // rng just below 1 -> last rarity (mythical), last fruit
  const top = drawGacha({ pool, weights: PROPOSED_RARITY_WEIGHTS, rng: () => 0.9999 });
  assert.equal(top.rarity, 'mythical');
  assert.equal(top.fruitId, 'f');
});

test('odds: common 45%, mythical 6% — the draw follows the table', () => {
  let seed = 42;
  const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const counts = {};
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const { rarity } = drawGacha({ pool, weights: PROPOSED_RARITY_WEIGHTS, rng });
    counts[rarity] = (counts[rarity] || 0) + 1;
  }
  assert.ok(Math.abs(counts.common / N - 0.45) < 0.02, `common ${counts.common / N}`);
  assert.ok(Math.abs(counts.mythical / N - 0.06) < 0.01, `mythical ${counts.mythical / N}`);
});

test('the proposed weights add to 100', () => {
  const total = Object.values(PROPOSED_RARITY_WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(total, 100);
});
