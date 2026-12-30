// First Sea quest table — Phase 1 §D.2 (38 data rows), with placeholder names.
// Numbers (level requirement, count, XP, Beli) are from the research.
// Giver and enemy names are PLACEHOLDERS (research §H: names must be ours; owner approval required).
// Enemy level is modelled as max(quest level, 5); the research only gives the Bandit as Lv 5. FLAGGED.

// [questId, island, giverName, questName, reqLevel, enemyId, enemyName, count, xp, beli, isBoss]
const ROWS = [
  ['pirate_bandits', 'pirate_start', 'Pirate Quartermaster', 'Rustwater Raider hunt', 0, 'raider', 'Rustwater Raider', 5, 300, 350, false],
  ['marine_trainees', 'marine_start', 'Bastion Sergeant', 'Recruit drill', 0, 'recruit', 'Training Recruit', 5, 300, 350, false],
  ['jungle_monkeys', 'jungle', 'Jungle Scout', 'Monkey cull', 10, 'jungle_monkey', 'Jungle Monkey', 6, 2300, 800, false],
  ['jungle_gorillas', 'jungle', 'Jungle Scout', 'Gorilla cull', 15, 'jungle_gorilla', 'Jungle Gorilla', 8, 4500, 1200, false],
  ['jungle_gorilla_king', 'jungle', 'Jungle Scout', 'Gorilla King', 20, 'gorilla_king', 'Gorilla King', 1, 9500, 2000, true],
  ['gallows_pirates', 'pirate_village', 'Gallows Adventurer', 'Pirate sweep', 30, 'gallows_pirate', 'Gallows Pirate', 8, 13000, 3000, false],
  ['gallows_brutes', 'pirate_village', 'Gallows Adventurer', 'Brute sweep', 40, 'gallows_brute', 'Gallows Brute', 8, 22000, 3500, false],
  ['gallows_chef', 'pirate_village', 'Gallows Adventurer', 'The Galley Chef', 55, 'galley_chef', 'Galley Chef', 1, 45000, 8000, true],
  ['dunes_bandits', 'desert', 'Dune Adventurer', 'Dune bandit sweep', 60, 'dune_bandit', 'Dune Bandit', 8, 45000, 4000, false],
  ['dunes_officers', 'desert', 'Dune Adventurer', 'Dune officer sweep', 75, 'dune_officer', 'Dune Officer', 6, 65000, 4500, false],
  ['frost_bandits', 'frozen_village', 'Frostmere Villager', 'Snow bandit sweep', 90, 'snow_bandit', 'Snow Bandit', 7, 90000, 5000, false],
  ['frost_snowmen', 'frozen_village', 'Frostmere Villager', 'Snowman sweep', 100, 'snowman', 'Snowman', 10, 150000, 5500, false],
  ['frost_yeti', 'frozen_village', 'Frostmere Villager', 'The Frost Yeti', 105, 'frost_yeti', 'Frost Yeti', 1, 220000, 10000, true],
  ['bastion_officers', 'marine_fortress', 'Iron Bastion Marine', 'Petty officer sweep', 120, 'petty_officer', 'Petty Officer', 8, 225000, 6000, false],
  ['bastion_commander', 'marine_fortress', 'Iron Bastion Marine', 'The Vice Commander', 130, 'vice_commander', 'Vice Commander', 1, 415000, 15000, true],
  ['cloud_bandits', 'skylands', 'Cloudreach Scout', 'Sky bandit sweep', 150, 'sky_bandit', 'Sky Bandit', 7, 315000, 7000, false],
  ['cloud_dark_masters', 'skylands', 'Cloudreach Scout', 'Dark master sweep', 175, 'dark_master', 'Dark Master', 8, 450000, 7500, false],
  ['keep_prisoners', 'prison', 'Keep Jailer', 'Prisoner sweep', 190, 'prisoner', 'Prisoner', 8, 550000, 7000, false],
  ['keep_dangerous', 'prison', 'Keep Jailer', 'Dangerous prisoner sweep', 210, 'dangerous_prisoner', 'Dangerous Prisoner', 8, 780000, 7500, false],
  ['keep_ruthless', 'prison', 'Head Jailer', 'Ruthless prisoner sweep', 225, 'ruthless_prisoner', 'Ruthless Prisoner', 8, 900000, 8000, false],
  ['keep_warden', 'prison', 'Head Jailer', 'The Keep Warden', 230, 'keep_warden', 'Keep Warden', 1, 1000000, 10000, true],
  ['arena_toga', 'colosseum', 'Arena Herald', 'Toga warrior sweep', 250, 'toga_warrior', 'Toga Warrior', 7, 1100000, 7000, false],
  ['arena_gladiators', 'colosseum', 'Arena Herald', 'Gladiator sweep', 275, 'gladiator', 'Gladiator', 8, 1300000, 7500, false],
  ['cinder_soldiers', 'magma_village', "Mayor's Envoy", 'Soldier sweep', 300, 'cinder_soldier', 'Cinder Soldier', 9, 1700000, 8250, false],
  ['cinder_spies', 'magma_village', "Mayor's Envoy", 'Spy sweep', 325, 'cinder_spy', 'Cinder Spy', 8, 2000000, 8500, false],
  ['cinder_general', 'magma_village', "Mayor's Envoy", 'The Magma General', 350, 'magma_general', 'Magma General', 1, 3000000, 15000, true],
  ['tidal_warriors', 'underwater_city', 'Tidal Herald', 'Fishman warrior sweep', 375, 'fishman_warrior', 'Fishman Warrior', 8, 3050000, 8750, false],
  ['tidal_commandos', 'underwater_city', 'Tidal Herald', 'Fishman commando sweep', 400, 'fishman_commando', 'Fishman Commando', 7, 3350000, 9000, false],
  ['tidal_lord', 'underwater_city', 'Tidal Herald', 'The Fishman Lord', 425, 'fishman_lord', 'Fishman Lord', 1, 4250000, 15000, true],
  ['spire_guards', 'upper_skylands', 'Spire Guard', "God's guard sweep", 450, 'gods_guard', "God's Guard", 7, 4250000, 8750, false],
  ['spire_shanda', 'upper_skylands', 'Spire Guard', 'Shanda sweep', 475, 'shanda', 'Shanda', 9, 5000000, 9000, false],
  ['spire_warlord', 'upper_skylands', 'Spire Guard', 'The Sky Warlord', 500, 'sky_warlord', 'Sky Warlord', 1, 5700000, 15000, true],
  ['spire_royal_squad', 'upper_skylands', 'Spire Envoy', 'Royal squad sweep', 525, 'royal_squad', 'Royal Squad', 7, 5800000, 9500, false],
  ['spire_royal_soldiers', 'upper_skylands', 'Spire Envoy', 'Royal soldier sweep', 550, 'royal_soldier', 'Royal Soldier', 8, 6300000, 9750, false],
  ['spire_lightning', 'upper_skylands', 'Spire Envoy', 'The Lightning God', 575, 'lightning_god', 'Lightning God', 1, 8000000, 20000, true],
  ['fountain_pirates', 'fountain_city', 'Fountain Quartermaster', 'Galley pirate sweep', 625, 'galley_pirate', 'Galley Pirate', 8, 7500000, 10000, false],
  ['fountain_captains', 'fountain_city', 'Fountain Quartermaster', 'Galley captain sweep', 650, 'galley_captain', 'Galley Captain', 9, 8500000, 10000, false],
  ['fountain_cyborg', 'fountain_city', 'Fountain Quartermaster', 'The Cyborg', 675, 'cyborg', 'Cyborg', 1, 10000000, 20000, true],
];

export const QUESTS = {};
for (const [id, island, giver, name, level, enemyId, enemyName, count, xp, beli, isBoss] of ROWS) {
  QUESTS[id] = { id, island, giver, name, level, enemyId, enemyName, count, xp, beli, isBoss };
}

// Bosses (Phase 1 §D.1, §D.2, §D.4). Respawn is a PLACEHOLDER (see rules.js).
export const BOSSES = {
  gorilla_king: { id: 'gorilla_king', name: 'Gorilla King', level: 20, island: 'jungle' },
  galley_chef: { id: 'galley_chef', name: 'Galley Chef', level: 55, island: 'pirate_village' },
  frost_yeti: { id: 'frost_yeti', name: 'Frost Yeti', level: 105, island: 'frozen_village' },
  vice_commander: { id: 'vice_commander', name: 'Vice Commander', level: 130, island: 'marine_fortress' },
  keep_warden: { id: 'keep_warden', name: 'Keep Warden', level: 230, island: 'prison' },
  magma_general: { id: 'magma_general', name: 'Magma General', level: 350, island: 'magma_village' },
  fishman_lord: { id: 'fishman_lord', name: 'Fishman Lord', level: 425, island: 'underwater_city' },
  sky_warlord: { id: 'sky_warlord', name: 'Sky Warlord', level: 500, island: 'upper_skylands' },
  lightning_god: { id: 'lightning_god', name: 'Lightning God', level: 575, island: 'upper_skylands' },
  cyborg: { id: 'cyborg', name: 'Cyborg', level: 675, island: 'fountain_city' },
  mob_boss: { id: 'mob_boss', name: 'Mob Boss', level: 120, island: 'hidden_cave' },
  // Research §D.1: The Saw, Middle Town hub, Lv 100. Spawn timer is single-source (⚠️) and uses the placeholder respawn.
  saw: { id: 'saw', name: 'The Saw', level: 100, island: 'middle_town' },
  // Sea-gate boss (Phase 1 §D.4 step 3): Ice Admiral, Lv 700, behind the cave's brown door + key.
  // Name is a PLACEHOLDER ("Frost Admiral").
  frost_admiral: { id: 'frost_admiral', name: 'Frost Admiral [PLACEHOLDER]', level: 700, island: 'frozen_village', gate: true },
};

// Enemy types per island, derived from the quest table (only enemies that appear in quests are hunted).
export const ENEMIES = {};
for (const q of Object.values(QUESTS)) {
  if (q.isBoss) continue;
  ENEMIES[q.enemyId] = ENEMIES[q.enemyId] || { id: q.enemyId, name: q.enemyName, island: q.island, level: Math.max(q.level, 5) };
}
// Starter enemies are Lv 5 per research (Bandit [Lv.5]); the Trainee is modelled at Lv 5 as well.
export const ENEMIES_ON = (islandId) => Object.values(ENEMIES).filter((e) => e.island === islandId);
