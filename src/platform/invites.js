// Sea invitations. A link is only ever returned for a sea the player has unlocked.
// Links come from environment variables. Without them, a clearly labelled placeholder is returned.
// Research basis: none (WhatsApp Community limits are in the dev report, §WhatsApp limitations).

export const SEA_GROUPS = {
  1: { name: 'Sea 1 — First Sea', envKey: 'SEA1_INVITE_LINK' },
  2: { name: 'Sea 2 — Second Sea', envKey: 'SEA2_INVITE_LINK' },
};

export class AccessError extends Error {}

export function inviteFor(player, sea, env = {}) {
  const group = SEA_GROUPS[sea];
  if (!group) throw new AccessError(`unknown sea ${sea}`);
  if (!player.unlockedSeas.includes(sea)) {
    throw new AccessError(`${player.name} has not unlocked ${group.name}`);
  }
  const link = env[group.envKey];
  return link
    ? { sea, name: group.name, link }
    : { sea, name: group.name, link: `[PLACEHOLDER — set ${group.envKey} to the real invite link]`, placeholder: true };
}
