// PHASE 4 CORE — PLACEHOLDER FRUITS. Names, prices, unlock levels and bonuses are NOT final.
// They exist to build and test the system (one active fruit, mastery-gated moves, turn-based use).
// The research (docs/research/PHASE4_ABILITY_FRUIT_REFERENCE.md) is Blox Fruits design reference only:
// no Blox Fruit names or values are copied here. Original fruits come later, owner-approved.
//
// Moves: Z, X, C, V. `unlock` = fruit mastery needed. `bonus` = levels of margin the move adds to a
// contract fight (turn-based stand-in for damage until the damage model is designed).

export const FRUITS = {
  placeholder_a: {
    id: 'placeholder_a', name: 'Ember Fruit', price: 1000,
    moves: {
      Z: { name: 'Ember Jab', unlock: 1, bonus: 4 },
      X: { name: 'Ember Burst', unlock: 50, bonus: 7 },
      C: { name: 'Ember Wall', unlock: 100, bonus: 10 },
      V: { name: 'Ember Storm', unlock: 300, bonus: 14 },
    },
  },
  placeholder_b: {
    id: 'placeholder_b', name: 'Tide Fruit', price: 3000,
    moves: {
      Z: { name: 'Tide Lash', unlock: 1, bonus: 5 },
      X: { name: 'Tide Pull', unlock: 75, bonus: 8 },
      C: { name: 'Tide Crash', unlock: 150, bonus: 11 },
      V: { name: 'Tide Surge', unlock: 300, bonus: 16 },
    },
  },
  placeholder_c: {
    id: 'placeholder_c', name: 'Stone Fruit', price: 6000,
    moves: {
      Z: { name: 'Stone Tap', unlock: 1, bonus: 6 },
      X: { name: 'Stone Shell', unlock: 60, bonus: 9 },
      C: { name: 'Stone Slam', unlock: 120, bonus: 12 },
      V: { name: 'Stone Form', unlock: 280, bonus: 18 },
    },
  },
};

export const FRUIT_IDS = Object.keys(FRUITS);
export const MOVE_KEYS = ['Z', 'X', 'C', 'V'];
