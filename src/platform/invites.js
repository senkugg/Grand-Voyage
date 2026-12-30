// Sea invitations. A link is only ever returned for a sea the player has unlocked.
// Links come from persistent configuration (see platform/config.js: host env or !set).
// When a link is not configured, inviteFor returns { missing: true } and NO link: the game
// tells the player the gate is still being prepared, and never shows placeholder text.

export const SEA_GROUPS = {
  1: { name: 'First Sea', settingKey: 'sea1_invite' },
  2: { name: 'Second Sea', settingKey: 'sea2_invite' },
};

export class AccessError extends Error {}

// `config` is a createConfig() object. A plain env object is also accepted for older callers.
export function inviteFor(player, sea, config = {}) {
  const group = SEA_GROUPS[sea];
  if (!group) throw new AccessError(`unknown sea ${sea}`);
  if (!player.unlockedSeas.includes(sea)) {
    throw new AccessError(`${player.name} has not unlocked ${group.name}`);
  }
  let link = null;
  if (typeof config.get === 'function') {
    const found = config.get(group.settingKey);
    link = found ? found.value : null;
  } else {
    link = config[`SEA${sea}_INVITE_LINK`] || null;
  }
  return link ? { sea, name: group.name, link } : { sea, name: group.name, link: null, missing: true };
}
