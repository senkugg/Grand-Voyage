// Player model and profile views. Pure functions, no I/O.
import { RULES } from '../content/rules.js';
import { expToNextLevel } from './levels.js';
import { STARTER_BY_FACTION, ISLANDS } from '../content/islands.js';
import { QUESTS } from '../content/quests.js';

export function createPlayer({ id, name, faction, now }) {
  const start = STARTER_BY_FACTION[faction];
  if (!start) throw new Error(`unknown faction: ${faction}`);
  return {
    id,
    name,
    faction,
    level: RULES.START_LEVEL,
    exp: 0,
    beli: RULES.START_BELI,
    statPoints: 0,
    stats: { melee: 1, defense: 1, sword: 0 },   // Gun and Blox Fruit rows are not in Phase 1
    owned: { cutlass: false, dinghy: false, sloop: false },
    mastery: { sword: 0 },
    fruit: null,              // id of the one equipped fruit (src/content/fruits.js)
    fruitMastery: {},         // fruit id -> mastery, kept when switching fruits
    grind: null,              // { questId, island, startedAt, endsAt, left, perKill } while grinding
    expBoostUntil: 0,         // ms timestamp; EXP is doubled while now < this
    boostWindow: -1,          // which stock window the purchase count belongs to
    boostBought: 0,
    location: start,
    visited: [start],
    discovered: [start],      // only the starting island is charted at first; see world.revealAround
    quest: null,              // quests begin with the island's Quest Giver NPC, never auto-activated
    completedQuests: [],
    bossRespawn: {},          // bossId -> ms timestamp when it can be fought again
    discoveries: [],
    keyOwned: false,
    seaGate: { gateBossDefeated: false, captainUnlocked: false },
    unlockedSeas: [1],
    travel: null,             // { to, arriveAt }
    menu: null,               // { kind, options: [{ key, label }] }
    tutorial: { stage: 'arrive', kills: 0, questsCompleted: 0, statSpent: 0, shopped: false, travelled: false },
    createdAt: now,
    updatedAt: now,
  };
}

export function maxEnergy(p) {
  return RULES.ENERGY_PER_MELEE_POINT * (p.stats.melee + RULES.STAT_FORMULA_BASE);
}
export function maxHp(p) {
  return RULES.HP_PER_DEFENSE_POINT * (p.stats.defense + RULES.STAT_FORMULA_BASE);
}
export function statRows(p) {
  return [
    { key: 'melee', label: 'Melee', value: p.stats.melee, open: true },
    { key: 'defense', label: 'Defense', value: p.stats.defense, open: true },
    { key: 'sword', label: 'Sword', value: p.stats.sword, open: p.owned.cutlass, reason: 'Buy a Cutlass to open' },
    { key: 'gun', label: 'Gun', value: null, open: false, reason: 'Locked' },
    { key: 'blox_fruit', label: 'Fruit', value: null, open: false, reason: 'Not in this version' },
  ];
}

// Full private profile (only for the owner).
export function ownProfileLines(p, now = 0) {
  const need = expToNextLevel(p.level);
  return [
    `${p.faction === 'pirate' ? '🏴‍☠️' : '⚓'} *${p.name}* · ${p.faction === 'pirate' ? 'Pirate' : 'Marine'}`,
    `⭐ Level ${p.level}/${RULES.FIRST_SEA_LEVEL_CAP} · EXP ${p.exp}/${need}`,
    `💰 Beli: $${p.beli} · Stat points: ${p.statPoints}`,
    `❤️ HP ${maxHp(p)} · ⚡ Energy ${maxEnergy(p)}`,
    `📊 Melee ${p.stats.melee} · Defense ${p.stats.defense}` + (p.owned.cutlass ? ` · Sword ${p.stats.sword}` : ' · Sword 🔒'),
    ...(p.owned.cutlass ? [`🗡️ Sword mastery ${p.mastery?.sword ?? 0}/${RULES.SWORD_MASTERY_CAP}`] : []),
    ...((p.expBoostUntil || 0) > now ? [`⚡ EXP boost: ${Math.ceil((p.expBoostUntil - now) / 60000)} min left (×${RULES.EXP_BOOST_MULTIPLIER} EXP)`] : []),
    `⛵ ${p.unlockedSeas.includes(2) ? 'Sea 1 + Sea 2' : 'Sea 1 (First Sea)'}`,
    `📍 Location: ${ISLANDS[p.location]?.name ?? p.location}`,
    p.quest ? `🎯 Active quest: ${QUESTS[p.quest.id]?.name ?? p.quest.id}` : '🎯 No active contract — speak to the Quest Giver here',
  ];
}

// Public inspection: only fields in RULES.PUBLIC_PROFILE_FIELDS. No Beli, quest or location.
export function publicProfileLines(p) {
  const lines = [
    `🏴 ${p.name} (${p.faction === 'pirate' ? 'Pirate' : 'Marine'})`,
    `Level ${p.level}`,
    `Sea: ${p.unlockedSeas.includes(2) ? 'Sea 1 + Sea 2' : 'Sea 1'}`,
    `Melee ${p.stats.melee} · Defense ${p.stats.defense}` + (p.owned.cutlass ? ` · Sword ${p.stats.sword}` : ''),
  ];
  return lines;
}
