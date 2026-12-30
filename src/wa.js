// Grand Voyage entrypoint (Development Phase 1).
//
// Start:  npm run wa          (after setting the environment variables below)
//
// Required env:
//   PAIR_KEY            >= 16 chars. Protects the pairing page. Generate one:
//                       node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
// Optional env:
//   SERVER_PORT / PORT  Port for the pairing page and /health. Bot-Hosting sets SERVER_PORT; default 3000.
//   GENERAL_GROUP_JID   The General Group JID (ends in @g.us). Until this is set, the bot logs the JID
//                       of the first group it sees so you can copy it; other groups are ignored.
//   DATA_DIR            Default ./data. Holds state.json (game) and wa-session.sqlite (WhatsApp link).
//   TURSO_URL/TURSO_TOKEN  Optional durable mirror. Use a DATABASE SEPARATE from any other bot: keys are
//                       prefixed 'rpg-' but never share a database with another WhatsApp bot.
//                       Without them, state lives only on this disk.
//   SEA1_INVITE_LINK / SEA2_INVITE_LINK  Sea invite links. Optional: owners can instead send
//                       !set sea1_invite <link> in private chat (saved to DATA_DIR/config.json).
//   SEA1_GROUP_JID      The First Sea group JID (ends in @g.us). A join to this group starts the tour.
//                       Also settable with !set sea1_group <jid>. Until set, joins are not detected;
//                       players can type !tutorial instead.
//   ART_DIR             Owner artwork folder. Default DATA_DIR/art. Put faction-pirate.png and
//                       faction-marine.png (and islands/<island>.png) here, or use !setart.
//   OWNER_PHONE (or OWNER_JID)  Owner identity for private admin commands (!wipe, !setart, !art)
//                       (digits only for OWNER_PHONE, e.g. 234...). No owner set = disabled for everyone.
//
// Run exactly ONE replica. Two processes on one WhatsApp session evict each other.

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGame } from './game.js';
import { createConfig } from './platform/config.js';
import { createJsonStore } from './platform/store.js';
import { openSession } from './platform/wa/session.js';
import { createPairServer } from './platform/wa/pairServer.js';
import { createWaAdapter } from './platform/wa/adapter.js';
import { handleOwnerArt } from './platform/wa/ownerArt.js';
import { hasPlayerPic, picImageKey } from './platform/wa/playerPic.js';
import { resolveSea1Group } from './platform/wa/sea1Group.js';
import { isOwner } from './platform/owner.js';
import { createStore, createFileMirror, restoreIfMissing } from './platform/wa/store.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const log = (m) => console.log(new Date().toISOString() + ' ' + m);

const PORT = Number(process.env.SERVER_PORT || process.env.PORT || 3000); // Bot-Hosting sets SERVER_PORT
const PAIR_KEY = process.env.PAIR_KEY || '';
const DATA_DIR = path.resolve(root, process.env.DATA_DIR || 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const SESSION_DB = path.join(DATA_DIR, 'wa-session.sqlite');
// Read from persistent config on every use (host env GENERAL_GROUP_JID, or !set general_group).
const generalJidOf = () => (config.get('general_group') || {}).value || null;

fs.mkdirSync(DATA_DIR, { recursive: true });

// ---- durable mirror (optional) ----
const durable = process.env.TURSO_URL && process.env.TURSO_TOKEN
  ? createStore({ tursoUrl: process.env.TURSO_URL, tursoToken: process.env.TURSO_TOKEN, log })
  : null;
if (durable) {
  await durable.init();
  await restoreIfMissing(durable, 'rpg-game-state', STATE_FILE, log);
  await restoreIfMissing(durable, 'rpg-wa-session', SESSION_DB, log);
  await restoreIfMissing(durable, 'rpg-wa-session-wal', SESSION_DB + '-wal', log);
} else {
  log('[boot] no TURSO_URL/TURSO_TOKEN: state and session live on this disk only (lost on an ephemeral host)');
}
const stateMirror = durable ? createFileMirror(durable, 'rpg-game-state', { filePath: STATE_FILE, log }) : null;
const sessionMirror = durable
  ? createFileMirror(durable, 'rpg-wa-session', { filePath: SESSION_DB, sidecar: { path: SESSION_DB + '-wal', key: 'rpg-wa-session-wal' }, log })
  : null;

// ---- game ----
const jsonStore = createJsonStore(STATE_FILE);
// Persistent settings: host env first, then DATA_DIR/config.json (written by the owner's !set). See docs/CONFIG.md.
const config = createConfig({ dataDir: DATA_DIR, env: process.env, log });
const ART_DIR = config.artDir;
if (ART_DIR) fs.mkdirSync(ART_DIR, { recursive: true });
for (const w of config.warnings()) log('[config] ' + w);
log('[config] artwork folder: ' + ART_DIR + ' (owner images here survive redeploys)');
const game = createGame({
  config,
  profilePicOf: (id) => (hasPlayerPic(ART_DIR, id) ? picImageKey(id) : null),
  store: {
    load: () => jsonStore.load(),
    save: (s) => { jsonStore.save(s); if (stateMirror) stateMirror.schedule(); },
  },
  env: process.env,
});

// ---- WhatsApp ----
let session = null;
const adapter = createWaAdapter({
  getSock: () => (session ? session.sock : null),
  game,
  getGeneralJid: () => generalJidOf(),
  getSea1Jid: () => (config.get('sea1_group') || {}).value || null,
  artDir: ART_DIR,
  assetRoot: root,
  mapDir: path.join(DATA_DIR, 'maps'),
  log,
});

const origOnUpsert = adapter.onUpsert;
// Group JIDs the bot has seen this run (messages and membership events). Owner-only: !groups lists them
// so the owner can copy the right JID into !set general_group / sea1_group. Not persisted.
const seenGroups = new Map();
const noteGroup = (jid, how) => {
  if (!jid || !String(jid).endsWith('@g.us') || seenGroups.has(jid)) return;
  seenGroups.set(jid, how);
  log('[wa] group seen: ' + jid + ' (' + how + ')');
};
const groupsReply = () => {
  if (!seenGroups.size) return 'No group seen yet since the bot started. Send any message in a group, then send !groups again.';
  const lines = ['📋 Groups the bot has seen (copy a JID into !set general_group or !set sea1_group):'];
  for (const [jid, how] of seenGroups) lines.push('• ' + jid + ' — ' + how);
  return lines.join('\n');
};
const onMessage = async (msg, type) => {
  const jid = msg && msg.key && msg.key.remoteJid;
  if (jid && String(jid).endsWith('@g.us')) noteGroup(jid, 'message');
  if (jid && !String(jid).endsWith('@g.us') && /^\s*!groups\s*$/i.test(String((msg.message && (msg.message.conversation || (msg.message.extendedTextMessage || {}).text)) || ''))) {
    const sender = msg.key.remoteJidAlt || jid;
    if (isOwner(jid, process.env) || isOwner(sender, process.env)) {
      await adapter.deliver([{ to: jid, channel: 'dm', text: groupsReply() }]);
    }
    return;
  }
  const handled = await handleOwnerArt(msg, {
    env: process.env,
    assetRoot: root,
    artDir: ART_DIR,
    log,
    send: (to, text) => adapter.deliver([{ to, channel: 'dm', text }]),
  });
  if (handled) return;
  return origOnUpsert(msg, type);
};

// ---- pairing page + health ----
const pair = createPairServer({
  key: PAIR_KEY,
  log,
  healthExtra: () => {
    const c = adapter.stats;
    return 'general=' + (generalJidOf() ? 'set' : 'unset') + ' rx=' + c.rx + ' tx=' + c.tx + ' txErr=' + c.txErr
      + ' ignored=' + c.ignored + (stateMirror ? ' mirrorFails=' + stateMirror.stats().failures : '');
  },
});
await pair.listen(PORT);

session = await openSession({
  dbPath: SESSION_DB,
  log,
  onQr: () => {},
  onStatus: (s, info) => {
    log('[wa] status: ' + s + (info && info.fatal ? ' (' + info.fatal + ')' : ''));
  },
  onPersist: () => { if (sessionMirror) sessionMirror.schedule(); },
  onReady: async (sock) => {
    log('[wa] ready. General Group: ' + (generalJidOf() || 'NOT SET'));
    // Look up the First Sea group from its invite link if it is not set yet (so joins can start the tour).
    await resolveSea1Group({ sock, config, log });
  },
  onFatal: (code, label) => log('[wa] fatal session event: ' + label),
  onMessage,
  onGroupUpdate: async (u) => {
    if (u && u.id) noteGroup(u.id, 'membership');
    // Log group membership changes so the owner can copy the First Sea JID if SEA1_GROUP_JID is unset.
    log('[wa] group update ' + (u && u.id) + ' action=' + (u && u.action) + ' count=' + ((u && u.participants || []).length));
    adapter.deliver(game.handleGroupUpdate(u));
  },
});
pair.attach(session);

setInterval(() => adapter.tick(), 10000);

process.on('SIGTERM', async () => {
  log('[boot] SIGTERM: flushing');
  try { if (stateMirror) await stateMirror.flush(); if (sessionMirror) await sessionMirror.flush(); } catch (e) { /* best effort */ }
  try { await session.close(); } catch (e) { /* ignore */ }
  process.exit(0);
});
