// First Sea island ladder — Phase 1 §D.1 (levels, bosses, bossless islands, travel notes).
// ALL NAMES ARE PLACEHOLDERS. The research forbids inventing names (§H); the owner asked for original
// names, so each island carries a placeholder name marked for approval. The mechanics (level bands,
// boss levels, bossless islands, services) come from the research.

export const SEA_1 = 1;

export const ISLANDS = {
  pirate_start: {
    id: 'pirate_start', name: 'Rustwater Cove [PLACEHOLDER]', kind: 'starter', faction: 'pirate',
    band: [0, 10], sea: SEA_1, bossId: null,
    services: ['sword', 'dinghy'], quests: ['pirate_bandits'], discoveries: [],
    blurb: 'A rough harbour where new pirates find their first work.',
    note: 'Pirate starter. Safe zone (PvP disabled — PvP itself is Phase 15).',
  },
  marine_start: {
    id: 'marine_start', name: 'Bastion Quay [PLACEHOLDER]', kind: 'starter', faction: 'marine',
    band: [0, 10], sea: SEA_1, bossId: null,
    services: ['sword', 'dinghy'], quests: ['marine_trainees'], discoveries: ['quay_supply_crate'],
    blurb: 'A fortified quay where Marine recruits take their first orders. Safe for new recruits.',
    note: 'Marine starter. Safe zone. Chest count in research is unverified (⚠️ S26); one crate modelled.',
  },
  jungle: {
    id: 'jungle', name: 'Verdant Reach [PLACEHOLDER]', kind: 'leveling', band: [10, 30], sea: SEA_1,
    bossId: 'gorilla_king', services: [], quests: ['jungle_monkeys', 'jungle_gorillas', 'jungle_gorilla_king'], discoveries: [],
  },
  pirate_village: {
    id: 'pirate_village', name: 'Gallows Bay [PLACEHOLDER]', kind: 'leveling', band: [30, 60], sea: SEA_1,
    bossId: 'galley_chef', services: [], quests: ['gallows_pirates', 'gallows_brutes', 'gallows_chef'], discoveries: [],
  },
  desert: {
    id: 'desert', name: 'Ashen Dunes [PLACEHOLDER]', kind: 'leveling', band: [60, 90], sea: SEA_1,
    bossId: null, services: [], quests: ['dunes_bandits', 'dunes_officers'], discoveries: [], bossless: true,
  },
  frozen_village: {
    id: 'frozen_village', name: 'Frostmere [PLACEHOLDER]', kind: 'leveling', band: [90, 120], sea: SEA_1,
    bossId: 'frost_yeti', services: [], quests: ['frost_bandits', 'frost_snowmen', 'frost_yeti'], discoveries: [],
    note: 'Sea-gate cave (brown door + key) holds the gate boss; see Sea Gate.',
  },
  marine_fortress: {
    id: 'marine_fortress', name: 'Iron Bastion [PLACEHOLDER]', kind: 'leveling', band: [120, 150], sea: SEA_1,
    bossId: 'vice_commander', services: [], quests: ['bastion_officers', 'bastion_commander'], discoveries: [],
    note: 'Optional raid (Greybeard) in research is Phase 10 — not implemented here.',
  },
  skylands: {
    id: 'skylands', name: 'Cloudreach [PLACEHOLDER]', kind: 'leveling', band: [150, 190], sea: SEA_1,
    bossId: null, services: [], quests: ['cloud_bandits', 'cloud_dark_masters'], discoveries: [], bossless: true,
    note: 'Reached by climbing/flying in the research (⚠️ unverified). Modelled as boat-reachable.',
  },
  prison: {
    id: 'prison', name: 'Stonegate Keep [PLACEHOLDER]', kind: 'leveling', band: [190, 250], sea: SEA_1,
    bossId: 'keep_warden', services: [], quests: ['keep_prisoners', 'keep_dangerous', 'keep_ruthless', 'keep_warden'], discoveries: [],
    gateNpc: 'military_detective',
  },
  colosseum: {
    id: 'colosseum', name: 'Arena Isle [PLACEHOLDER]', kind: 'leveling', band: [250, 300], sea: SEA_1,
    bossId: null, services: [], quests: ['arena_toga', 'arena_gladiators'], discoveries: [], bossless: true,
  },
  magma_village: {
    id: 'magma_village', name: 'Cindervale [PLACEHOLDER]', kind: 'leveling', band: [300, 375], sea: SEA_1,
    bossId: 'magma_general', services: [], quests: ['cinder_soldiers', 'cinder_spies', 'cinder_general'], discoveries: [],
  },
  underwater_city: {
    id: 'underwater_city', name: 'Tidal Sanctum [PLACEHOLDER]', kind: 'leveling', band: [375, 450], sea: SEA_1,
    bossId: 'fishman_lord', services: [], quests: ['tidal_warriors', 'tidal_commandos', 'tidal_lord'], discoveries: [],
    note: 'Research: reached by whirlpool teleport. Modelled as normal boat travel (simplification).',
  },
  upper_skylands: {
    id: 'upper_skylands', name: 'Skyspire [PLACEHOLDER]', kind: 'leveling', band: [450, 625], sea: SEA_1,
    bossId: 'sky_warlord', services: [], discoveries: [], quests: ['spire_guards', 'spire_shanda', 'spire_warlord', 'spire_royal_squad', 'spire_royal_soldiers', 'spire_lightning'],
    secondBossId: 'lightning_god',
    requiresVisited: 'skylands',
    note: 'Post-Update-30 route is a portal in the Skylands (single source ⚠️). Modelled as: must have visited Cloudreach first.',
  },
  fountain_city: {
    id: 'fountain_city', name: 'Crystal Fountain [PLACEHOLDER]', kind: 'leveling', band: [625, 700], sea: SEA_1,
    bossId: 'cyborg', services: [], quests: ['fountain_pirates', 'fountain_captains', 'fountain_cyborg'], discoveries: [],
  },
  middle_town: {
    id: 'middle_town', name: 'Crossroads Hub [PLACEHOLDER]', kind: 'hub', band: [0, 700], sea: SEA_1,
    bossId: null, services: ['sword', 'dinghy', 'captain'], quests: [], discoveries: [],
    blurb: 'A crossroads hub where sailors trade news and the sea charts are kept.',
    note: 'Hub: dealers and the Experienced Captain (Sea 2 gate). Gacha, teleporter and Secrets Master are later phases.',
  },
  hidden_cave: {
    id: 'hidden_cave', name: 'Hidden Cave Isle [PLACEHOLDER]', kind: 'side', band: [120, 120], sea: SEA_1,
    bossId: 'mob_boss', services: [], quests: [], discoveries: ['diamond_chest'],
    note: 'Research: Mob Island — boss + diamond chest, no quests, no shops. Boss level 120.',
  },
};

// Order used by the map (First Sea leveling ladder, then hub and side islands).
export const MAP_ORDER = [
  'pirate_start', 'marine_start', 'middle_town', 'jungle', 'pirate_village', 'desert', 'frozen_village',
  'marine_fortress', 'skylands', 'prison', 'colosseum', 'magma_village', 'underwater_city',
  'upper_skylands', 'fountain_city', 'hidden_cave',
];

export const STARTER_BY_FACTION = { pirate: 'pirate_start', marine: 'marine_start' };
