// Fruit Gacha engine (Phase 4). Pure functions. The result is decided here, before any animation.
import { GACHA, PROPOSED_RARITY_WEIGHTS } from '../content/gacha.js';

const MIN = 60 * 1000;

/** Price in $ for a captain at this level (the research formula, unchanged). */
export function gachaPrice(level) {
  return GACHA.PRICE_BASE + GACHA.PRICE_PER_LEVEL * (level - 1);
}

/** Can this captain spin right now? Returns { ok, reason, price, waitMs }. */
export function gachaStatus(p, now) {
  if (p.level < GACHA.LEVEL_REQUIRED) {
    return { ok: false, reason: `The Fruit Gacha opens at Level ${GACHA.LEVEL_REQUIRED} (you are Level ${p.level}).` };
  }
  const waitMs = Math.max(0, (p.gachaReadyAt || 0) - now);
  if (waitMs > 0) {
    return { ok: false, reason: `The Fruit Gacha recharges in ${Math.ceil(waitMs / MIN)} min.`, waitMs };
  }
  if (!GACHA.APPROVED) {
    return { ok: false, reason: 'The Fruit Gacha is not open yet. Its roster and odds are awaiting approval.' };
  }
  return { ok: true, price: gachaPrice(p.level) };
}

/**
 * Draw one fruit. `pool` maps rarity -> [fruitId, ...]. `weights` maps rarity -> percent.
 * `rng` returns a number in [0, 1). Presentation must never change this result.
 */
export function drawGacha({ pool, weights, rng = Math.random }) {
  const rarities = Object.keys(weights).filter((r) => pool[r] && pool[r].length);
  const total = rarities.reduce((s, r) => s + weights[r], 0);
  if (!rarities.length || total <= 0) throw new Error('gacha pool is empty');
  let roll = rng() * total;
  let rarity = rarities[rarities.length - 1];
  for (const r of rarities) {
    if (roll < weights[r]) { rarity = r; break; }
    roll -= weights[r];
  }
  const fruits = pool[rarity];
  const fruitId = fruits[Math.min(fruits.length - 1, Math.floor(rng() * fruits.length))];
  return { rarity, fruitId };
}

/**
 * Spin for a captain: checks eligibility, takes the price, starts the cooldown, and returns the physical
 * fruit id. The caller stores it in the captain's inventory (inventory is not built yet).
 */
export function spinGacha(p, now, { pool, weights = null, rng = Math.random } = {}) {
  const st = gachaStatus(p, now);
  if (!st.ok) return st;
  if (p.beli < st.price) return { ok: false, reason: `A spin costs $${st.price}. You have $${p.beli}.` };
  const drawn = drawGacha({ pool, weights: weights || PROPOSED_RARITY_WEIGHTS, rng });
  p.beli -= st.price;
  p.gachaReadyAt = now + GACHA.COOLDOWN_MINUTES * MIN;
  return { ok: true, price: st.price, ...drawn };
}
