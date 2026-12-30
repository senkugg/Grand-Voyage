// Finds the First Sea group's JID from its invite link, so the owner does not have to copy it by hand.
// Runs when the socket connects. A value already set (host env or !set) is never overwritten.
import { normalizeLink } from '../config.js';

const JID_RE = /^\d{6,}(-\d+)?@g\.us$/;

/**
 * @param {object} o
 * @param {object} o.sock     Baileys socket (groupGetInviteInfo).
 * @param {object} o.config   createConfig() result.
 * @param {function} o.log
 * @returns {Promise<string|null>} the JID now in use, or null.
 */
export async function resolveSea1Group({ sock, config, log = () => {} }) {
  const existing = config.get('sea1_group');
  if (existing) return existing.value;
  const invite = config.get('sea1_invite');
  if (!invite) { log('[sea1] no First Sea invite link set yet; the group JID cannot be looked up'); return null; }
  const link = normalizeLink(invite.value);
  const code = link ? link.split('/').pop() : null;
  if (!code) { log('[sea1] the saved First Sea invite is not a valid link'); return null; }
  try {
    const meta = await sock.groupGetInviteInfo(code);
    const jid = meta && meta.id;
    if (!jid || !JID_RE.test(jid)) { log('[sea1] invite lookup returned no group ID'); return null; }
    const r = config.set('sea1_group', jid);
    if (!r.ok) { log('[sea1] could not save the group ID: ' + r.error); return null; }
    log('[sea1] First Sea group found from the invite link (ID saved)');
    return jid;
  } catch (e) {
    log('[sea1] invite lookup failed: ' + ((e && e.message) || e));
    return null;
  }
}
