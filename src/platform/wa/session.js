// WhatsApp session lifecycle — owns the socket, the pairing and the reconnects.
//
// WHY THIS FILE EXISTS IN THIS SHAPE (owner's history, diagnosed at v0.39.13):
// every previous Baileys attempt broke the same way, and each cause is answered here explicitly.
//
//   1. Creds were stored with useMultiFileAuthState, which Baileys' own authors call a demo helper.
//      It truncates creds.json in place; a container killed mid-write (which is what a redeploy or a
//      Render spin-down does) leaves an empty file, the parse fails, and Baileys SILENTLY invents a
//      fresh identity instead of erroring — so the owner re-paired and could never tell why. This
//      file uses useSqliteAuthState: WAL, atomic, and it raises AuthFileCorruptError rather than
//      quietly starting over.
//   2. Baileys does not reconnect on its own. A closed socket is gone for good, and even a
//      SUCCESSFUL pairing ends with WhatsApp closing the socket (515 restartRequired). Without an
//      explicit state machine the bot is silently dead until someone notices. See onClosed().
//   3. The owner reports that pairing codes have never worked for them. So this module treats the QR
//      as the primary route and the code as the fallback, and publishes both to the web page in
//      pairServer.js — the owner scans a live QR from a browser on their PC, which is the flow they
//      asked for. Neither route is the only way in.
//   4. Two processes holding one session evict each other in a 440 loop, so 440 is fatal here and
//      deployment configs must pin exactly one replica.
//
// DURABILITY: the session lives in a local SQLite file and every change is reported through
// opts.onPersist so the host layer can push it somewhere that survives the container. On an ephemeral
// host (Render free, Railway without a volume) that hook is MANDATORY: a local file alone is lost on
// every restart, and a stale session restored later is rejected by WhatsApp as 401 or 440. Never
// weaken this to a slow timer — creds rotate as messages flow.
//
// Leaf module: never imports src/index.js, never boots Discord.

import path from 'node:path';
import makeWASocket, {
  useSqliteAuthState,
  makeCacheableSignalKeyStore,
  DisconnectReason,
  UNAUTHORIZED_CODES,
  AuthFileCorruptError,
  Browsers,
  fetchLatestBaileysVersion, initAuthCreds } from 'baileys';

/**
 * "Is this session linked?" — answered the way Baileys 7 actually behaves on a LINKED device:
 * creds.registered can stay false after a successful pairing (observed live: state=open, phone shows
 * the device Active, reg=false), while creds.me is set exactly when pairing completes. Keying the
 * watchdog and the pairing guards on registered alone recycled a healthy linked socket every 55
 * idle seconds — churn WhatsApp sees, and message windows inbound messages can fall into.
 */
export const isLinkedCreds = (creds) => !!(creds && (creds.registered || creds.me));
import pino from 'pino';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 401 loggedOut / 403 forbidden / 419: the session is gone and reconnecting cannot help.
const isUnauthorized = (code) => UNAUTHORIZED_CODES.includes(code);
// 440 connectionReplaced: another client took the session. Retrying makes two processes evict each
// other forever, so this is fatal and must be shouted about rather than looped on.
const isReplaced = (code) => code === DisconnectReason.connectionReplaced;
const labelFor = (code) => Object.keys(DisconnectReason).find((k) => DisconnectReason[k] === code && isNaN(Number(k))) || String(code);

/**
 * Open (or resume) the WhatsApp session.
 *
 * @param {object} opts
 * @param {string}  [opts.dbPath]      Session SQLite file. Default <cwd>/data/wa-session.sqlite.
 * @param {string}  [opts.driver]      'node:sqlite' or 'better-sqlite3'. Auto-detected when omitted:
 *                                     Baileys prefers better-sqlite3 if it imports, else falls back to
 *                                     Node's built-in node:sqlite. No native build is required on hosts
 *                                     like Bot-Hosting where compiling better-sqlite3 fails.
 * @param {function} [opts.log]        Logger. Default console.log.
 * @param {function} [opts.onQr]       Called with the current QR payload string, and with null when
 *                                     it dies. The QR ROTATES roughly every 20s and the first expires
 *                                     in about 60s, so a page that renders once is useless — it must
 *                                     watch this and repaint. Never log the payload: it is a
 *                                     credential, and anyone who scans it links a device.
 * @param {function} [opts.onStatus]   Called with ('connecting'|'awaiting-pair'|'open'|'fatal', info).
 * @param {function} [opts.onPersist]  Called with the dbPath after every creds write, so the host can
 *                                     flush it to durable storage. Debounce there, never here.
 * @param {function} [opts.onReady]    Called with the socket once the connection is open.
 * @param {function} [opts.onFatal]    Called with (code, label) when the session cannot be recovered.
 * @param {function} [opts.onMessage]  Called with each inbound WhatsApp message object.
 * @param {string}  [opts.pairWith]    Number for the headless pairing-code route, used only together
 *                                     with opts.autoPairingCode. The web page does not need either.
 * @returns {Promise<object>} wrapper: { sock, state, qr, fatal, registered, requestPairing(), close() }
 *          The wrapper is STABLE across reconnects — its getters always read the live socket, so a
 *          caller (the pairing page) never has to re-subscribe after a drop.
 */
export async function openSession(opts = {}) {
  const log = opts.log || ((m) => console.log(m));
  const dbPath = opts.dbPath || path.join(process.cwd(), 'data', 'wa-session.sqlite');

  // Auth state is created ONCE and reused by every reconnect: the creds are the thing that survives.
  // Let Baileys pick the SQLite driver (better-sqlite3 if installed, else built-in node:sqlite) so
  // hosts that cannot compile native addons still boot without a build step.
  let state, saveCreds;
  let sockWatch = null;
  try {
    ({ state, saveCreds } = await useSqliteAuthState({ dbPath, driver: opts.driver }));
  } catch (e) {
    if (e instanceof AuthFileCorruptError || /corrupt/i.test(String(e && e.message))) {
      log('[wa] session file is CORRUPT at ' + dbPath + ' — it cannot be repaired in place.');
      log('[wa] delete that file and pair again. Refusing to silently start a new identity.');
      if (opts.onFatal) opts.onFatal(0, 'corrupt-auth');
      return deadWrapper('corrupt-auth');
    }
    throw e;
  }

  // Cache Signal key lookups in memory. On an ephemeral host every read is otherwise a disk
  // round-trip per message, which is the biggest cause of a sluggish Baileys bot.
  const authed = { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) };

  // Liveness: the moment WhatsApp last said ANYTHING. On some hosts (observed on a free Render web
  // service) the outbound socket goes half-open — no close event, no error, just silence — so the QR
  // never rotates, scans half-complete into ghost devices, and nothing ever reaches the log. A
  // watchdog on this timestamp is the only instrument that can see a socket that refuses to die loudly.
  let lastEventAt = Date.now();
  const touch = () => { lastEventAt = Date.now(); };

  let version;
  try { version = (await fetchLatestBaileysVersion()).version; } catch (e) { version = undefined; }

  // Mutable session state, read through the stable wrapper's getters.
  let sock = null;
  let latestQr = null;
  let status = 'connecting';
  let fatalLabel = null;
  let closed = false;
  let attempts = 0;

  const publishStatus = (s, extra) => {
    status = s;
    if (extra !== undefined) fatalLabel = extra;
    if (opts.onStatus) {
      try { opts.onStatus(s, { qr: latestQr, fatal: fatalLabel, registered: !!state.creds.registered }); }
      catch (e) { /* a listener must never break the socket */ }
    }
  };
  const publishQr = (q) => {
    latestQr = q || null;
    if (opts.onQr) { try { opts.onQr(latestQr); } catch (e) { /* ditto */ } }
    publishStatus('awaiting-pair');
  };

  /**
   * Ask WhatsApp for an 8-character pairing code. The fallback route beside the QR.
   * @param {string} number E.164 digits, with or without the leading +.
   */
  async function requestPairing(number) {
    if (!sock) throw new Error('the socket is not up yet');
    const digits = String(number || '').replace(/[^\d]/g, '');
    if (digits.length < 8) throw new Error('that does not look like a phone number');
    if (isLinkedCreds(state.creds)) throw new Error('a session is already linked');
    const code = await sock.requestPairingCode(digits);
    // Log a truncated number only. The number itself is personal data and the log is public on a host.
    log('[wa] issued a pairing code for +' + digits.slice(0, 4) + '…');
    return code;
  }

  function attachHandlers() {
    sock.ev.on('creds.update', async () => {
      touch();
      try {
        await saveCreds();
        if (opts.onPersist) await opts.onPersist(dbPath);
      } catch (e) {
        log('[wa] FAILED to persist creds: ' + ((e && e.message) || e) + ' — the session may not survive a restart');
      }
    });

    sock.ev.on('connection.update', async (u) => {
      const { connection, qr } = u;
      touch();
      // Baileys 7 emits NO 'connection.close' event: the close arrives here, inside
      // connection.update, as { connection:'close', lastDisconnect }. Routing it to onClosed is what
      // makes the reconnect machine real — without it a socket that ends (including the 515
      // restartRequired that NORMALLY concludes a successful pairing) stays dead in silence forever.
      if (connection === 'close') { onClosed({ lastDisconnect: u.lastDisconnect }); return; }
      if (connection === 'open') {
        latestQr = null; // the QR is dead once linked; the page must stop offering it
        attempts = 0;
        log('[wa] LINKED · session open as ' + (sock.user && sock.user.id ? sock.user.id : '?'));
        publishStatus('open');
        if (opts.onReady) { try { await opts.onReady(sock); } catch (e) { log('[wa] onReady threw: ' + ((e && e.message) || e)); } }
        return;
      }
      if (qr) { publishQr(qr); return; }

      // Headless pairing-code route, for a host with no reachable HTTP endpoint at all. Must run from
      // inside connection.update: calling requestPairingCode before the socket has begun connecting
      // throws or returns junk.
      if (!isLinkedCreds(state.creds) && opts.pairWith && opts.autoPairingCode) {
        try { log('[wa] PAIRING CODE: ' + (await requestPairing(opts.pairWith)) + ' — WhatsApp > Linked Devices > Link with phone number'); }
        catch (e) { log('[wa] could not get a pairing code: ' + ((e && e.message) || e)); }
      }
    });

    // 55s of silence while unlinked = a zombie socket. Recycle it: onClosed treats the close as
    // transient and reconnects, which yields a fresh QR well inside WhatsApp's ~60s code lifetime.
    // It only runs while unlinked, so a linked bot is never touched.
    sockWatch = setInterval(() => {
      if (closed || fatalLabel) return;
      const silent = Date.now() - lastEventAt;
      // Unlinked: 55s keeps every offered code inside WhatsApp's ~60s lifetime. Linked: ten minutes
      // of TOTAL silence on a host that half-opens sockets means a deaf socket wearing an 'open'
      // mask; recycling resumes from creds (no re-pair) and cures the silence.
      const limit = isLinkedCreds(state.creds) ? 600000 : 55000;
      if (silent > limit) {
        log('[wa] watchdog: no WhatsApp events for ' + Math.round(silent / 1000) + 's while ' + (isLinkedCreds(state.creds) ? 'linked' : 'unlinked') + ' — recycling a silent socket');
        lastEventAt = Date.now();
        try { sock.end(); } catch (e) { /* already gone */ }
      }
    }, 10000);

    if (opts.onGroupUpdate) {
      // Baileys: { id: group JID, author, participants, action: 'add' | 'remove' | 'promote' | 'demote' | 'modify' }
      sock.ev.on('group-participants.update', async (u) => {
        try { await opts.onGroupUpdate(u); } catch (e) { log('[wa] onGroupUpdate threw: ' + ((e && e.message) || e)); }
      });
    }
    if (opts.onMessage) {
      sock.ev.on('messages.upsert', async (m) => {
        for (const msg of m.messages || []) {
          // Receive-logging: a bot that silently drops inbound messages is undiagnosable from outside.
          log('[wa] upsert ' + ((msg.key && msg.key.remoteJid) || '?') + ' participant=' + ((msg.key && msg.key.participant) || 'none') + ' type=' + (m.type || '?'));
          try { await opts.onMessage(msg, m.type); } catch (e) { log('[wa] onMessage threw: ' + ((e && e.message) || e)); }
        }
      });
    }
  }

  // The reconnect state machine. Baileys will never do this for us.
  async function onClosed(update) {
    if (sockWatch) { clearInterval(sockWatch); sockWatch = null; }
    if (closed || fatalLabel) return;
    const code = (update && update.lastDisconnect && update.lastDisconnect.error && update.lastDisconnect.error.output
      && update.lastDisconnect.error.output.statusCode) || DisconnectReason.connectionClosed;
    const label = labelFor(code);

    if (isReplaced(code)) {
      fatalLabel = 'replaced';
      log('[wa] FATAL 440 connectionReplaced — another client is holding this session.');
      log('[wa] Only ONE process may run. Check the replica count and any other bot on this number.');
      publishStatus('fatal', 'replaced');
      if (opts.onFatal) opts.onFatal(code, label);
      return;
    }
    if (isUnauthorized(code)) {
      // v0.39.14: the server rejected these creds — the owner logged the device out, or WhatsApp
      // withdrew the link. The old behaviour parked here forever ("delete the file and pair again"),
      // waiting for a human with shell access while the pairing page sat idle; and a restart could
      // not help, because the dead creds ride the mirror straight back into the next boot. Now the
      // session heals itself INTO pairing mode: reset creds to a fresh identity, persist immediately
      // (so the mirror stops carrying the poison), and reconnect unauthenticated. The QR flows to the
      // page, the owner scans, and 515 closes the loop as it does at first pair. Old Signal keys left
      // in the store are unused garbage under a new identity — harmless, and pruned with the store.
      log('[wa] FATAL ' + code + ' ' + label + ' — creds rejected. Resetting to a fresh identity and entering pairing mode.');
      try {
        Object.assign(state.creds, initAuthCreds());
        // initAuthCreds carries no identity, so assign() would leave the DEAD identity's me/account
        // in place — and Baileys reads creds.me as "resume me", yielding a 401 loop that never
        // registers and never shows a QR. Identity fields must be removed, not overwritten.
        delete state.creds.me;
        delete state.creds.account;
        state.creds.registered = false;
        await saveCreds();
        if (opts.onPersist) { try { opts.onPersist(dbPath); } catch (e) { /* mirror is best-effort */ } }
      } catch (e) { log('[wa] creds reset failed: ' + ((e && e.message) || e)); }
      publishStatus('awaiting-pair');
      if (opts.onFatal) opts.onFatal(code, label);
      attempts = 0;
      await sleep(1000);
      if (closed) return;
      try { await connect(); } catch (e) { log('[wa] pairing-mode reconnect failed: ' + ((e && e.message) || e)); onClosed(null); }
      return;
    }

    // Everything else is transient: 515 restartRequired (the NORMAL end of a successful pairing —
    // WhatsApp closes the socket so we reconnect holding full credentials), 408 timedOut,
    // 428 connectionClosed, 500 badSession, 503 unavailableService.
    attempts += 1;
    const wait = Math.min(30000, 1000 * 2 ** Math.min(attempts, 5)); // 2,4,8,16,30,30…
    log('[wa] disconnected (' + code + ' ' + label + ') — reconnecting in ' + Math.round(wait / 1000) + 's, attempt ' + attempts);
    publishStatus('connecting');
    await sleep(wait);
    if (closed || fatalLabel) return;
    // Persist before reconnecting: creds rotated during the finished connection are the only thing
    // that makes the next handshake resume the link instead of registering a stranger.
    try { await saveCreds(); } catch (e) { /* best effort; connect() still uses the in-memory copy */ }
    try { await connect(); } catch (e) { log('[wa] reconnect failed: ' + ((e && e.message) || e)); onClosed(null); }
  }

  async function connect() {
    sock = makeWASocket({
      auth: authed,
      version,
      browser: Browsers.ubuntu('Grand Voyage'), // reads as a normal linked WhatsApp Web session
      logger: pino({ level: 'silent' }),
      printQRInTerminal: false, // deprecated and a no-op in v7; the QR goes to the web page instead
      syncFullHistory: false,   // we need our own chats, not the phone's whole archive
      markOnlineOnConnect: false,
      generateHighQualityLinkPreview: true,
    });
    attachHandlers();
  }

  await connect();

  return {
    get sock() { return sock; },
    get state() { return status; },
    get qr() { return latestQr; },
    get fatal() { return fatalLabel; },
    get registered() { return !!state.creds.registered; },
    get dbPath() { return dbPath; },
    requestPairing,
    async close() {
      closed = true;
      try { await saveCreds(); } catch (e) { /* best effort on the way out */ }
      try { sock.end(); } catch (e) { /* ditto */ }
    },
  };
}

// Returned when the auth file is unusable, so a caller always gets the same shape and never has to
// null-check before reading .state.
function deadWrapper(reason) {
  return {
    sock: null, state: 'fatal', qr: null, fatal: reason, registered: false, dbPath: null,
    requestPairing: async () => { throw new Error('the session file is corrupt; delete it and pair again'); },
    close: async () => {},
  };
}

export const WA_DISCONNECT = DisconnectReason;
