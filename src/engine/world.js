// World rules: travel, map visibility, the compass and the sea gate. (No Home Point in the First Sea — research: NPC removed in Update 30.)
import { ISLANDS, MAP_ORDER } from '../content/islands.js';
import { RULES } from '../content/rules.js';

const MIN = 60 * 1000;

export function islandName(id) {
  return ISLANDS[id]?.name ?? id;
}

// Returns { ok, reason } for a boat trip from the current location to `to`.
export function canTravel(p, to) {
  const dest = ISLANDS[to];
  if (!dest) return { ok: false, reason: 'That island is not on the map.' };
  if (dest.sea !== 1 || !p.unlockedSeas.includes(dest.sea)) return { ok: false, reason: 'That sea is locked.' };
  if (to === p.location) return { ok: false, reason: 'You are already here.' };
  if (p.travel) return { ok: false, reason: 'You are already sailing. Wait for arrival.' };
  if (p.grind) return { ok: false, reason: 'You are grinding. Stop the grind before you sail.' };
  if (!knownDestinations(p).includes(to)) return { ok: false, reason: 'Those waters are not charted yet. Sail to a known destination to discover more.' };
  if (dest.requiresVisited && !p.visited.includes(dest.requiresVisited)) {
    return { ok: false, reason: `Route blocked. Visit ${islandName(dest.requiresVisited)} first.` };
  }
  if (!p.owned.dinghy && !p.owned.sloop) return { ok: false, reason: 'You need a boat. Claim the free Dinghy at a Boat Dealer.' };
  // Level gate: an island's level band is the level a captain needs to sail there.
  if (p.level < dest.band[0]) {
    return { ok: false, reason: `${dest.name} is for Level ${dest.band[0]}+. You are Level ${p.level}.` };
  }
  return { ok: true };
}

export function startTravel(p, to, now, { requireBoat = true } = {}) {
  const check = requireBoat ? canTravel(p, to) : { ok: true };
  if (!check.ok) return check;
  p.travel = { to, arriveAt: now + RULES.TRAVEL_MINUTES * MIN };
  p.updatedAt = now;
  return { ok: true, arriveAt: p.travel.arriveAt };
}

// Applies arrival if the timer has passed. Returns a notice or null.
export function resolveTravel(p, now) {
  if (!p.travel || now < p.travel.arriveAt) return null;
  const to = p.travel.to;
  p.location = to;
  if (!p.visited.includes(to)) p.visited.push(to);
  revealAround(p);
  p.travel = null;
  p.tutorial.travelled = true;
  p.updatedAt = now;
  return { arrivedAt: to };
}

// Discovery-oriented adaptation: the world data holds 16 First Sea islands, but the player only
// charts the ones they have reached or heard about. Reaching an island reveals its immediate sailing
// neighbours in the First Sea ladder; claiming a Dinghy charts the Crossroads Hub as a known port.
// Undiscovered islands stay unnamed on the map and cannot be sailed to directly.
const NEIGHBORS = {
  pirate_start: ['jungle'],
  marine_start: ['jungle'],
  middle_town: ['jungle', 'pirate_start', 'marine_start'],
  jungle: ['pirate_start', 'marine_start', 'pirate_village', 'middle_town'],
  pirate_village: ['jungle', 'desert', 'middle_town'],
  desert: ['pirate_village', 'frozen_village'],
  frozen_village: ['desert', 'marine_fortress'],
  marine_fortress: ['frozen_village', 'skylands'],
  skylands: ['marine_fortress', 'prison', 'upper_skylands'],
  prison: ['skylands', 'colosseum'],
  colosseum: ['prison', 'magma_village'],
  magma_village: ['colosseum', 'underwater_city'],
  underwater_city: ['magma_village', 'fountain_city'],
  upper_skylands: ['skylands', 'fountain_city'],
  fountain_city: ['underwater_city', 'upper_skylands'],
  hidden_cave: ['frozen_village'],
};

export function knownDestinations(p) {
  if (!Array.isArray(p.discovered)) p.discovered = [p.location];
  return p.discovered;
}

export function revealAround(p) {
  const known = knownDestinations(p);
  const add = (id) => { if (ISLANDS[id] && !known.includes(id)) known.push(id); };
  add(p.location);
  for (const id of NEIGHBORS[p.location] || []) add(id);
  if (p.owned.dinghy) add('middle_town');
  return known;
}

// Compass (Blox Fruits: the compass points to the next suitable quest location by level).
// The target is the quest island whose level band holds the captain's level, charted or not, so a
// captain who has outgrown the starter island is pointed at the next one. Check isCharted() before
// sending them there. If the level is above every band, the highest band below it. Null if none.
export function compassIsland(p) {
  const questIslands = Object.values(ISLANDS)
    .filter((isl) => isl && isl.quests && isl.quests.length > 0);
  const inBand = questIslands.find((isl) => p.level >= isl.band[0] && p.level <= isl.band[1]);
  if (inBand) return inBand.id;
  const below = questIslands.filter((isl) => isl.band[0] <= p.level)
    .sort((a, b) => b.band[0] - a.band[0]);
  return below.length ? below[0].id : null;
}

export function isCharted(p, id) {
  return knownDestinations(p).includes(id);
}

// What the compass may say. An uncharted target is never named (uncharted islands stay hidden).
export function compassTarget(p) {
  const id = compassIsland(p);
  if (!id) return null;
  return isCharted(p, id) ? { id, charted: true } : { id: null, charted: false };
}

// Map view: charted islands show their name and band; uncharted ones stay mystery entries.
export function mapLines(p) {
  const known = knownDestinations(p);
  const lines = ['🗺️ First Sea — charted waters'];
  let hidden = 0;
  for (const id of MAP_ORDER) {
    const isl = ISLANDS[id];
    if (!known.includes(id)) { hidden += 1; continue; }
    const inRange = p.level >= isl.band[0] && p.level <= isl.band[1];
    let status;
    const target = compassTarget(p);
    if (id === p.location) status = '📍 you are here';
    else if (target && target.charted && target.id === id) status = '➡️ next suitable island';
    else if (p.visited.includes(id)) status = 'visited';
    else status = 'charted';
    const rec = inRange ? ' ⭐ suits your level' : '';
    lines.push(`${isl.name} — Lv ${isl.band[0]}–${isl.band[1]} · ${status}${rec}`);
  }
  const next = compassTarget(p);
  if (next && !next.charted) lines.push('➡️ Next suitable island is not on your chart yet. Sail to a neighbouring island to chart it.');
  if (hidden) lines.push(`${hidden} uncharted island${hidden === 1 ? '' : 's'} — discover them by sailing.`);
  return lines;
}

// Sea gate state (Phase 1 §D.4). Steps:
// 1 level 700 · 2 Military Detective key (Stonegate Keep) · 3 gate boss in Frostmere cave · 4 Captain at Crossroads Hub.
export function seaGateStatus(p) {
  return [
    { step: 1, label: `Reach Level ${RULES.FIRST_SEA_LEVEL_CAP}`, done: p.level >= RULES.FIRST_SEA_LEVEL_CAP },
    { step: 2, label: 'Get the key from the Military Detective (Stonegate Keep)', done: p.keyOwned },
    { step: 3, label: 'Defeat the gate boss in the Frostmere cave', done: p.seaGate.gateBossDefeated },
    { step: 4, label: 'Sail with the Experienced Captain (Crossroads Hub)', done: p.unlockedSeas.includes(2) },
  ];
}
