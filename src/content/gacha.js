// Fruit Gacha — researched rules (docs/research/PHASE4_ABILITY_FRUIT_REFERENCE.md §4), FULLY SPECIFIED:
// Level 50 minimum, price 25,000 + 150 × (level − 1), 2-hour cooldown per captain, physical fruit result.
// The odds and the roster are PROPOSED (docs/research/PHASE4_DESIGN_PROPOSALS.md §1, §3b) and are not
// approved yet. The roll stays locked until the owner sets APPROVED to true.
export const GACHA = {
  LEVEL_REQUIRED: 50,
  PRICE_BASE: 25000,
  PRICE_PER_LEVEL: 150,
  COOLDOWN_MINUTES: 120,
  APPROVED: false,
};

// PROPOSED rarity weights (percent). Within a rarity, every fruit is equally likely.
export const PROPOSED_RARITY_WEIGHTS = { common: 45, uncommon: 25, rare: 14, legendary: 10, mythical: 6 };
