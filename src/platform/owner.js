// Shared owner-identity check. Fail closed: no OWNER_PHONE / OWNER_JID in env => nobody is owner.
// Phone JIDs match by digits (Baileys adds a :device suffix); @lid JIDs match only by exact OWNER_JID.

export const digitsOf = (s) => String(s || '').split(':')[0].split('@')[0].replace(/\D/g, '');

export function isOwner(senderId, env = {}) {
  const ownerPhone = digitsOf(env.OWNER_PHONE || env.OWNER_JID);
  const ownerLid = String(env.OWNER_JID || '').split(':')[0];
  if (!ownerPhone && !ownerLid.includes('@lid')) return false;
  if (String(senderId).endsWith('@lid')) return !!ownerLid && String(senderId).split(':')[0] === ownerLid;
  return !!ownerPhone && digitsOf(senderId) === ownerPhone;
}
