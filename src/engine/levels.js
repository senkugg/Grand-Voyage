// Levels and EXP. Per-level requirement uses the Phase 3 research formula ceil(2 * L^2.3 + 84)
// (Phase 3 §12.2, community-derived; the research flags it as not official).
import { RULES } from '../content/rules.js';

export function expToNextLevel(level) {
  return Math.ceil(2 * Math.pow(level, 2.3) + 84);
}

// Adds EXP and applies level-ups up to the First Sea cap. EXP is kept as progress into the current level.
// At the cap, EXP is not gained (research §B/§E: no EXP at max level).
export function addExp(player, amount) {
  const result = { gained: 0, levelsGained: 0, from: player.level, to: player.level, capped: false };
  if (player.level >= RULES.FIRST_SEA_LEVEL_CAP) {
    player.exp = 0;
    result.capped = true;
    return result;
  }
  player.exp += amount;
  result.gained = amount;
  while (player.level < RULES.FIRST_SEA_LEVEL_CAP && player.exp >= expToNextLevel(player.level)) {
    player.exp -= expToNextLevel(player.level);
    player.level += 1;
    player.statPoints += RULES.STAT_POINTS_PER_LEVEL;
    result.levelsGained += 1;
  }
  if (player.level >= RULES.FIRST_SEA_LEVEL_CAP) {
    player.exp = 0;
    result.capped = true;
  }
  result.to = player.level;
  return result;
}
