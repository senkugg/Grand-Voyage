// Durable blob store — the piece that makes an ephemeral host survivable.
//
// WHY THIS EXISTS: Render's free tier has NO persistent disk, and its free Postgres expires 30 days
// after creation and is deleted at day 44. Railway without a volume is the same story — its container
// filesystem is wiped on every redeploy with no recovery. So both the WhatsApp session and the game
// save have to live somewhere that outlives the process. This module is that somewhere.
//
// WHY TURSO OVER PLAIN HTTP, NOT AN SDK: Turso/libSQL exposes a v2 pipeline HTTP API, so fetch is
// enough. That adds no dependency and no native module to a host that builds with Nixpacks. Turso's
// free tier needs no card, which is the owner's binding constraint.
//
// WHY MIRROR A FILE INSTEAD OF MIGRATING THE DATABASE: the game is better-sqlite3 and synchronous from
// top to bottom, with prepared statements throughout db.js. Rewriting that against an async network
// client is a large, risky change with no gameplay benefit. Keeping better-sqlite3 on the local disk
// for speed and mirroring the file to durable storage leaves every existing call site untouched — and
// if the owner ever gets a real volume, the fs backend below makes the mirror a no-op.
//
// CRITICAL, AND THE OWNER'S ACTUAL BUG: the session must NOT ride a slow timer. Baileys rotates Signal
// keys as messages flow, so a session restored from a minutes-old blob is rejected by WhatsApp as 401
// or 440 — exactly the "inconsistency, or one crazy bug, every redeploy" the owner described from their
// earlier attempts, and exactly what the current GitHub `saves`-branch sync (every 5 minutes) would do
// to a WhatsApp session. Session flushes are therefore triggered by creds.update and debounced by
// milliseconds, not by an interval. The game save can tolerate an interval; the session cannot.
//
// Leaf module: no src/index.js, no Discord, no Baileys.

import fs from 'node:fs';
import path from 'node:path';

const TABLE_SQL = 'CREATE TABLE IF NOT EXISTS kv_blobs (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at INTEGER NOT NULL)';

/**
 * Normalise a Turso/libSQL URL into something fetch() can actually request.
 *
 * The Turso dashboard shows the connection string as  libsql://mydb-myorg.turso.io  and that is what
 * the owner copies. fetch() cannot resolve a libsql:// scheme, so passing it through untouched fails
 * with an unsupported-protocol error — which reads exactly like "my credentials are wrong" and sends
 * someone hunting for a token problem that does not exist. The HTTP API lives at the same host under
 * https://, so the scheme is swapped and ws/wss are handled too.
 */
export function normalizeTursoUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  u = u.replace(/^(libsql|ws|wss):\/\//i, 'https://');
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return u.replace(/\/+$/, '');
}

/** Run statements against Turso's v2 pipeline endpoint. Returns the per-statement results array. */
async function tursoPipeline(url, token, requests, log) {
  const r = await fetch(normalizeTursoUrl(url) + '/v2/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests }),
  });
  const text = await r.text();
  if (!r.ok) throw new Error('turso http ' + r.status + ': ' + text.slice(0, 200));
  let j;
  try { j = JSON.parse(text); } catch (e) { throw new Error('turso returned non-JSON: ' + text.slice(0, 120)); }
  // A pipeline reports per-statement errors inside a 200, so they must be read, not assumed away.
  for (const res of j.results || []) {
    if (res && res.type === 'error') throw new Error('turso statement error: ' + JSON.stringify(res.error || res).slice(0, 200));
  }
  return j.results || [];
}

const textArg = (v) => ({ type: 'text', value: String(v) });
// Turso's pipeline encodes 64-bit integers as STRINGS in JSON, because JSON numbers lose precision.
// Sending a bare number makes the REAL API answer 400 "expected a borrowed string" — while a lenient
// test fake stays silent, which is exactly how every mirror write failed for a day and nobody could
// see why from outside. Value as string, type as integer: the shape the real endpoint accepts.
const intArg = (v) => ({ type: 'integer', value: String(Number(v)) });

/** Read a single text value out of a pipeline rows result, or null. */
function firstCell(results) {
  for (const res of results || []) {
    // Documented shape (docs.turso.tech/sdk/http/reference): results[].response.result.rows — the rows
    // live ONE level deeper than a casual reading suggests. Reading response.rows directly yields
    // undefined forever: every save looks fine (writes never parse rows) while every load returns
    // null, so every boot believes nothing was stored and re-registers a stranger. The extra shapes
    // are tolerated so no future API tweak can silently blind restores again.
    const rows = (res && res.response && res.response.result && res.response.result.rows)
      || (res && res.response && res.response.rows)
      || (res && res.result && res.result.rows);
    if (rows && rows.length) {
      const cell = rows[0][0];
      if (cell && typeof cell === 'object' && 'value' in cell) return cell.value === null ? null : String(cell.value);
      if (cell === null || cell === undefined) return null;
      return String(cell);
    }
  }
  return null;
}

/**
 * @param {object} opts
 * @param {'turso'|'fs'|'memory'} [opts.backend] Auto-detected from what is configured if omitted.
 * @param {string} [opts.tursoUrl]   e.g. https://mydb-myorg.turso.io
 * @param {string} [opts.tursoToken]
 * @param {string} [opts.dir]        For the fs backend: a REAL mounted volume. Default <cwd>/data.
 * @param {function} [opts.log]
 */
export function createStore(opts = {}) {
  const log = opts.log || (() => {});
  const backend = opts.backend
    || (opts.tursoUrl && opts.tursoToken ? 'turso' : opts.dir ? 'fs' : 'memory');

  if (backend === 'memory') {
    // Tests and local runs. Deliberately loses everything, which is the honest behaviour of an
    // ephemeral host with no store configured — better to be obviously empty than to look durable.
    const m = new Map();
    return {
      kind: 'memory',
      durable: false,
      async init() { log('[store] backend=memory — NOTHING PERSISTS; set TURSO_URL and TURSO_TOKEN for a real store'); },
      async save(k, buf) { m.set(k, Buffer.from(buf)); return true; },
      async load(k) { return m.has(k) ? Buffer.from(m.get(k)) : null; },
      async remove(k) { m.delete(k); return true; },
      async close() {},
    };
  }

  if (backend === 'fs') {
    // For a host that really does have a mounted volume. Then mirroring is unnecessary and the file is
    // the truth; this backend exists so the same call sites work unchanged on either kind of host.
    const dir = opts.dir || path.join(process.cwd(), 'data');
    const p = (k) => path.join(dir, String(k).replace(/[^\w.-]/g, '_') + '.blob');
    return {
      kind: 'fs',
      durable: true,
      async init() { fs.mkdirSync(dir, { recursive: true }); log('[store] backend=fs dir=' + dir); },
      async save(k, buf) {
        // Write-then-rename: a container killed mid-write must never leave a truncated blob behind,
        // which is the exact failure mode that silently re-registered the old Baileys file auth store.
        const tmp = p(k) + '.tmp';
        fs.writeFileSync(tmp, Buffer.from(buf));
        fs.renameSync(tmp, p(k));
        return true;
      },
      async load(k) { try { return fs.readFileSync(p(k)); } catch (e) { return null; } },
      async remove(k) { try { fs.unlinkSync(p(k)); } catch (e) {} return true; },
      async close() {},
    };
  }

  // turso
  const url = opts.tursoUrl, token = opts.tursoToken;
  if (!url || !token) throw new Error('backend=turso needs both tursoUrl and tursoToken');
  return {
    kind: 'turso',
    durable: true,
    async init() {
      await tursoPipeline(url, token, [{ type: 'execute', stmt: { sql: TABLE_SQL } }, { type: 'close' }], log);
      // Log the host actually being called, never the token: the log is public on a hosted service.
      log('[store] backend=turso host=' + normalizeTursoUrl(url).replace(/^https?:\/\//, ''));
    },
    async save(k, buf) {
      const b64 = Buffer.from(buf).toString('base64');
      await tursoPipeline(url, token, [
        {
          type: 'execute',
          stmt: {
            sql: 'INSERT INTO kv_blobs (k, v, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at',
            args: [textArg(k), textArg(b64), intArg(Date.now())],
          },
        },
        { type: 'close' },
      ], log);
      return true;
    },
    async load(k) {
      const res = await tursoPipeline(url, token, [
        { type: 'execute', stmt: { sql: 'SELECT v FROM kv_blobs WHERE k = ?1', args: [textArg(k)] } },
        { type: 'close' },
      ], log);
      const v = firstCell(res);
      return v ? Buffer.from(v, 'base64') : null;
    },
    async remove(k) {
      await tursoPipeline(url, token, [
        { type: 'execute', stmt: { sql: 'DELETE FROM kv_blobs WHERE k = ?1', args: [textArg(k)] } },
        { type: 'close' },
      ], log);
      return true;
    },
    async close() {},
  };
}

/**
 * Debounced flush of a local file to the durable store.
 *
 * The debounce is MILLISECONDS, not minutes, and it exists only to collapse a burst of creds updates
 * into one write. It must never grow into a timer-based sync: a session that lags WhatsApp's key
 * rotation is rejected as 401/440 on restore, which is the bug this whole port is trying to end.
 *
 * @returns {{schedule: function, flush: function, pending: function, stats: function}}
 */
export function createFileMirror(store, key, opts = {}) {
  const log = opts.log || (() => {});
  const filePath = opts.filePath;
  // SQLite WAL sidecar: in WAL mode every committed write lives in <file>-wal until a checkpoint, and
  // the main file can stay arbitrarily stale — proven locally with Baileys' exact auth-store shape:
  // after writing creds, the main file ALONE was unreadable (even the schema lives in the WAL) while
  // main+wal recovered everything. Mirroring the main file alone therefore uploaded pre-link bytes
  // forever while counting every upload as a success. The sidecar rides under its own store key, read
  // in the same tick: WAL frames are checksum-guarded, so a concurrent copy can lose the newest
  // transaction but never corrupts (the principle litestream ships on).
  const sidecar = opts.sidecar || null; // { path, key }
  const delayMs = Number.isFinite(opts.delayMs) ? opts.delayMs : 1500;
  let timer = null;
  let inFlight = null;
  let queued = false;
  const stats = { writes: 0, bytes: 0, failures: 0, lastOkAt: 0 };

  async function flush() {
    if (inFlight) { queued = true; return inFlight; }
    inFlight = (async () => {
      try {
        let buf;
        try { buf = fs.readFileSync(filePath); }
        catch (e) { return false; } // no local file yet: nothing to mirror, and that is not an error
        // Read order matters: main FIRST, WAL second. That ordering can only ever pair a stale main
        // with a newer WAL (the safe direction — SQLite recovers forward), never a fresh main with an
        // old WAL. If the WAL vanished between the reads, a checkpoint just folded it into the main
        // file, so re-read the main file rather than strand pre-checkpoint bytes in the store.
        let sideBuf = null;
        if (sidecar) {
          try { sideBuf = fs.readFileSync(sidecar.path); }
          catch (e) {
            sideBuf = null;
            try { buf = fs.readFileSync(filePath); } catch (e2) { /* keep the first read */ }
          }
        }
        await store.save(key, buf);
        if (sideBuf) await store.save(sidecar.key, sideBuf);
        stats.writes += 1; stats.bytes += buf.length + (sideBuf ? sideBuf.length : 0); stats.lastOkAt = Date.now();
        return true;
      } catch (e) {
        stats.failures += 1;
        log('[store] MIRROR FAILED for ' + key + ': ' + ((e && e.message) || e) + ' — the session may not survive a restart');
        return false;
      } finally { inFlight = null; }
    })();
    const r = await inFlight;
    // A creds update arrived while we were writing, so the stored copy is already behind. Write again
    // rather than waiting for the next debounce — this is what keeps the mirror from going stale.
    if (queued) { queued = false; return flush(); }
    return r;
  }

  return {
    schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; flush(); }, delayMs);
      if (timer && typeof timer.unref === 'function') timer.unref(); // never hold the process open
    },
    flush,
    pending: () => !!timer || !!inFlight,
    stats: () => ({ ...stats }),
  };
}

/** Restore a local file from the durable store if, and only if, the local file is absent. */
export async function restoreIfMissing(store, key, filePath, log = () => {}) {
  if (fs.existsSync(filePath)) { log('[store] local ' + key + ' present, not overwriting it from the mirror'); return false; }
  const buf = await store.load(key);
  if (!buf) { log('[store] no stored copy of ' + key + ' — starting fresh'); return false; }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = filePath + '.restore-tmp';
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, filePath);
  log('[store] restored ' + key + ' (' + buf.length + ' bytes) from the ' + store.kind + ' mirror');
  return true;
}
