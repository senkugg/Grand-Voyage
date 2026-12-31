// Fruit core (Phase 4, placeholder content). Pure functions on the player; no I/O.
import { RULES } from '../content/rules.js';
import { FRUITS, MOVE_KEYS } from '../content/fruits.js';

export const fruitDef = (id) => FRUITS[id] || null;

/** Mastery is kept per fruit, so switching fruits and coming back keeps progress. */
export function fruitMastery(p, id) {
  return (p.fruitMastery && p.fruitMastery[id]) || 0;
}

export function equippedFruit(p) {
  return p.fruit ? fruitDef(p.fruit) : null;
}

/** Moves of the equipped fruit that the captain has mastery for, in Z X C V order. */
export function unlockedMoves(p) {
  const f = equippedFruit(p);
  if (!f) return [];
  const m = fruitMastery(p, f.id);
  return MOVE_KEYS.filter((k) => f.moves[k] && m >= f.moves[k].unlock)
    .map((k) => ({ key: k, ...f.moves[k] }));
}

/**
 * Buy a fruit with Beli. It equips at once and replaces the current fruit (one active fruit).
 * The old fruit is not returned; its mastery stays with it.
 */
export function buyFruit(p, id) {
  const f = fruitDef(id);
  if (!f) return { ok: false, reason: 'That fruit is not sold here.' };
  if (p.fruit === id) return { ok: false, reason: `You already eat the ${f.name}.` };
  if (p.beli < f.price) return { ok: false, reason: `The ${f.name} costs $${f.price}. You have $${p.beli}.` };
  p.beli -= f.price;
  p.fruit = id;
  return { ok: true, fruit: f };
}

/** Use a move once (turn-based). Adds fruit mastery, capped. Returns the move's fight bonus. */
export function useMove(p, key) {
  const f = equippedFruit(p);
  if (!f) return { ok: false, reason: 'You have no fruit equipped. Buy one from a Fruit Dealer.' };
  const move = unlockedMoves(p).find((m) => m.key === key);
  if (!move) return { ok: false, reason: `${key} is locked. Keep training this fruit to unlock it.` };
  const cur = fruitMastery(p, f.id);
  p.fruitMastery = p.fruitMastery || {};
  p.fruitMastery[f.id] = Math.min(RULES.FRUIT_MASTERY_CAP, cur + RULES.FRUIT_MASTERY_PER_USE);
  return { ok: true, move, fruit: f, mastery: p.fruitMastery[f.id] };
}
