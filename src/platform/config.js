// Persistent owner configuration: invitation links, group IDs and artwork folder.
//
// Where each value lives (see docs/CONFIG.md):
//   1. Host environment variables (e.g. SEA1_INVITE_LINK). Used first when set. Set them in the host panel.
//   2. DATA_DIR/config.json, written ONLY by the owner's !set command. Survives redeploys if DATA_DIR is on
//      persistent storage. Values from the environment always take priority; the file is never rewritten at startup.
//   3. Owner artwork lives in ART_DIR (default DATA_DIR/art), not in the deployed code folder, so a redeploy
//      from GitHub cannot overwrite it.
// Secrets (PAIR_KEY, TURSO_TOKEN) are never stored here and never logged.

import fs from 'node:fs';
import path from 'node:path';

export const SETTINGS = {
  sea1_invite: { env: 'SEA1_INVITE_LINK', label: 'First Sea invite link', kind: 'link' },
  sea2_invite: { env: 'SEA2_INVITE_LINK', label: 'Second Sea invite link', kind: 'link' },
  general_group: { env: 'GENERAL_GROUP_JID', label: 'General Group JID', kind: 'jid' },
  sea1_group: { env: 'SEA1_GROUP_JID', label: 'First Sea group JID', kind: 'jid' },
  sea2_group: { env: 'SEA2_GROUP_JID', label: 'Second Sea group JID', kind: 'jid' },
};

const LINK_RE = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]{10,}$/;
const JID_RE = /^\d{6,}(-\d+)?@g\.us$/;

// WhatsApp appends tracking parameters when an invite is copied (?s=cl&p=i&iam=2). They are not part of
// the invite code, so drop them: the stored link is always https://chat.whatsapp.com/<code>.
export function normalizeLink(value) {
  const raw = String(value || '').trim().split(/[?#]/)[0].replace(/\/+$/, '');
  return LINK_RE.test(raw) ? raw : null;
}

export function validateSetting(key, value) {
  const s = SETTINGS[key];
  if (!s) return `Unknown setting "${key}". Known: ${Object.keys(SETTINGS).join(', ')}.`;
  if (s.kind === 'link' && !normalizeLink(value)) return 'That is not a WhatsApp invite link (https://chat.whatsapp.com/…).';
  if (s.kind === 'jid' && !JID_RE.test(value)) return 'That is not a group ID (it ends in @g.us).';
  return null;
}

/**
 * @param {object} opts
 * @param {string|null} opts.dataDir  Folder for config.json and art. Null = environment only (tests).
 * @param {object} [opts.env]         process.env-like object.
 * @param {function} [opts.log]
 */
export function createConfig({ dataDir = null, env = {}, log = () => {} } = {}) {
  const file = dataDir ? path.join(dataDir, 'config.json') : null;
  const artDir = env.ART_DIR ? path.resolve(env.ART_DIR) : (dataDir ? path.join(dataDir, 'art') : null);

  function readFile() {
    if (!file || !fs.existsSync(file)) return {};
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      return data && typeof data === 'object' ? data : {};
    } catch (e) {
      // Never overwrite a file we cannot read: that would lose the owner's settings.
      log('[config] config.json could not be read (' + ((e && e.message) || e) + '). Using environment values only; fix the file to restore saved settings.');
      return { __unreadable: true };
    }
  }

  function get(key) {
    const s = SETTINGS[key];
    if (!s) return null;
    const fromEnv = env[s.env];
    if (fromEnv) return { value: fromEnv, source: 'env' };
    const fromFile = readFile()[key];
    if (typeof fromFile === 'string' && fromFile) return { value: fromFile, source: 'file' };
    return null;
  }

  function set(key, value) {
    const err = validateSetting(key, value);
    if (err) return { ok: false, error: err };
    if (SETTINGS[key].kind === 'link') value = normalizeLink(value);
    const data = readFile();
    if (data.__unreadable) return { ok: false, error: 'config.json is unreadable, so nothing was saved. Check the file on the host.' };
    const previous = data[key] || null;
    data[key] = value;
    if (!file) return { ok: false, error: 'No data folder is configured, so the setting cannot be saved.' };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
    const overriddenBy = env[SETTINGS[key].env] ? SETTINGS[key].env : null;
    log('[config] saved ' + key + ' (value not logged)');
    return { ok: true, previous: previous ? 'set' : 'not set', overriddenBy };
  }

  // Startup warnings for configuration that is missing. Never prints values.
  function warnings() {
    const out = [];
    for (const key of Object.keys(SETTINGS)) {
      if (!get(key)) out.push(`${SETTINGS[key].label} is not set. Owner: send !set ${key} <value>, or set ${SETTINGS[key].env} on the host.`);
    }
    return out;
  }

  return { get, set, warnings, artDir, file, SETTINGS };
}
