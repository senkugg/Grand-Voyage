// Tuning constants for Development Phase 1.
// Each value is tagged with its source. Values tagged PLACEHOLDER are NOT in the research
// and need owner approval before they are treated as final (see the Phase 1 dev report).

export const RULES = {
  // Research: Phase 1 §B.2, §C — spawn state.
  START_LEVEL: 1,
  START_BELI: 100,            // research: $100
  // Research (Phase 3): Health = 5 × (Defense + 19), Energy = 5 × (Melee + 19). New captains start at 1 in each, so both read 100.
  STAT_FORMULA_BASE: 19,
  START_HP: 100,              // research: Health 100/100
  START_ENERGY: 100,          // research: Energy 100/100

  // Research: Phase 1 §D.4 — hard lock at Lv 700; Phase 3 §12 — 3 stat points per level.
  FIRST_SEA_LEVEL_CAP: 700,
  STAT_POINTS_PER_LEVEL: 3,

  // Research: Phase 1 §B.5 — one Melee point = +5 Energy (observed 100 -> 160 at 12 points).
  // Phase 3 §12.4 gives 5x(Melee+19), which contradicts its own "start at 100" note.
  // We use 100 + 5 per point (matches the observation). FLAGGED for approval.
  ENERGY_PER_MELEE_POINT: 5,
  // Research: Phase 3 §12.5 — Defense = +5 HP per point. Base 100 (same contradiction note).
  HP_PER_DEFENSE_POINT: 5,

  // Research: Phase 1 §B.6 — Katana/Cutlass $1,000 at the Sword Dealer.
  // Boat prices (Blox Fruits values, used as a reference). Sloop: no PvP gate, so it is buyable now.
  // Brigade (PvP gate) and Grand Brigade (secret quest) come later.
  SLOOP_PRICE: { pirate: 300, marine: 150 },
  // Research: Phase 3 §5–6 — Sword mastery: per-weapon counter, cap 600, pays automatic bonus Sword points.
  // The per-kill gain and the points-per-bonus rate are PLACEHOLDERS chosen for this build (owner to confirm).
  SWORD_MASTERY_CAP: 600,
  // Phase 4 core (placeholders, owner to tune): fruit mastery per move use, cap per fruit.
  FRUIT_MASTERY_CAP: 600,
  FRUIT_MASTERY_PER_USE: 1,
  SWORD_MASTERY_PER_KILL: 1,
  SWORD_MASTERY_PER_BONUS_POINT: 50,
  // Research: Phase 3 §6 — resets return allocated points to the pool. The research's costs (fragments, Robux, codes) do not exist here.
  // PLACEHOLDER Beli price for !respec (owner to confirm).
  RESPEC_PRICE_BELI: 500,
  // Research: Phase 3 — EXP boost is always ×2 and stacks in duration only. Sold by the Sword Dealer; price rises with time.
  // Times and prices are PLACEHOLDERS (owner to confirm).
  EXP_BOOST_MULTIPLIER: 2,
  EXP_BOOST_OPTIONS: [
    { minutes: 30, price: 300 },
    { minutes: 60, price: 550 },
    { minutes: 120, price: 1000 },
  ],
  // Limited stock so boosts cannot be spammed: each captain may buy this many per window; the window restarts on a fixed clock.
  // PLACEHOLDERS (owner to confirm).
  EXP_BOOST_STOCK_PER_WINDOW: 2,
  EXP_BOOST_WINDOW_MINUTES: 360,
  // Research: Phase 3 — low-level EXP penalty. Threshold and effect are undocumented; sources claim 50–200 levels below.
  // Our choice (owner delegated): 50 levels below the enemy, EXP from the kill halved. PLACEHOLDERS, owner may change.
  LOW_LEVEL_EXP_THRESHOLD: 50,
  LOW_LEVEL_EXP_FACTOR: 0.5,
  // Grind (Hunt all): time to clear a whole contract on one island, in minutes. Owner: about 2 min on the first island.
  // Later islands take longer. PLACEHOLDER values (owner to confirm). No energy cost in this version.
  GRIND_MINUTES_BY_ISLAND: {
    pirate_start: 2, marine_start: 2, jungle: 3, pirate_village: 4, desert: 5, frozen_village: 6,
    marine_fortress: 7, skylands: 8, prison: 9, colosseum: 10, magma_village: 11, underwater_city: 12,
    upper_skylands: 13, fountain_city: 14,
  },
  GRIND_MINUTES_DEFAULT: 2,
  CUTLASS_PRICE: 1000,        // a Cutlass unlocks the Sword stat row (Sword row gating: research §B.5 "presumably")

  // Research: Phase 1 §B.6 — free Dinghy at the Boat Dealer.
  DINGHY_IS_FREE: true,

  // Research: Phase 1 §E — Home Point button unlocks at Level 30.

  // PLACEHOLDER — per-kill rewards. Research only observed ~$38–42 and ~40–43 XP per Bandit kill at Lv 1–5.
  KILL_XP: 40,
  KILL_BELI: 40,

  // PLACEHOLDER — the research specifies no combat resolution (Phase 1 §G.4: combat design deferred).
  // Win rule: a hunt is won when player.level + margin >= enemy level. Margin 10 is chosen so that a
  // Lv 1 character can beat a Lv 5 Bandit (observed in research §B.4). FLAGGED for approval.
  COMBAT_WIN_MARGIN: 10,

  // PLACEHOLDER — travel time. Research §G.2 proposes timed travel of 2–10 minutes; no value is fixed.
  TRAVEL_MINUTES: 3,

  // PLACEHOLDER — boss respawn. Research §C/§D.5 cites 5 min for the Chef and ~1 min for Mob Island; others unknown.
  BOSS_RESPAWN_MINUTES: 5,

  // PLACEHOLDER — First Sea discovery (chest) rewards. Research gives no amounts; discoveries record only.
  DISCOVERY_REWARD_BELI: 0,

  // Name rules (PLACEHOLDER — no research basis; needed for registration).
  NAME_MIN: 3,
  NAME_MAX: 16,

  // Public profile rule (PLACEHOLDER — research for public profiles is Phase 15 §8 / later).
  PUBLIC_PROFILE_FIELDS: ['name', 'faction', 'level', 'sea', 'stats'],
};
