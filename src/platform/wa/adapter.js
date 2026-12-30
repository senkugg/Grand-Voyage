// WhatsApp adapter for the game core. Written for this game; it is not the soul-gacha adapter.
//
// Inbound:  Baileys 'messages.upsert' message  ->  { channel, senderId, text, chatJid }  ->  game.handle()
//   - group JID === GENERAL_GROUP_JID   -> channel 'general' (only !start, !help, !profile <name> work there)
//   - any other group                   -> ignored
//   - private chat (@s.whatsapp.net / @lid) -> channel 'dm'
//   - status broadcasts, newsletters, own messages, and non-'notify' upserts -> ignored
// Outbound: game outputs  ->  { to, channel, text, image?, caption?, factionCard?, buttons? }  ->  Baileys sendMessage
//   - buttons use Baileys 7 replyButtons (native flow quick replies), optionally with a header image
//   - sends are queued per chat, spaced by SEND_GAP_MS, and each send is raced against a timeout
//   - redelivered inbound messages (same message id) are processed once
//
// Player identity: Baileys 7 can report a LID (<id>@lid) instead of a phone JID. When the message
// carries the alternate phone JID (participantAlt / remoteJidAlt) we use that, so one player keeps one
// id across the General Group and private chat. UNVERIFIED on a live account; see the test checklist.

import fs from 'node:fs';
import path from 'node:path';
import { composeFactionCard } from './factionCard.js';
import { renderMapPng } from './mapImage.js';
import { downloadMediaMessage } from 'baileys';
import { savePlayerPic, removePlayerPic } from './playerPic.js';

export const SEND_GAP_MS = 450;
export const SEND_TIMEOUT_MS = 25000;
const DEDUPE_TTL_MS = 10 * 60 * 1000;

const isPrivateJid = (j) => typeof j === 'string' && (j.endsWith('@s.whatsapp.net') || j.endsWith('@lid'));

/**
 * Read a tapped interactive button as { id, text } (Baileys native flow).
 * Display text comes FIRST: some WhatsApp clients return a 1-based button index as `selectedId`
 * ("1" for the second button), so trusting the id alone can turn "Choose Marines" into "1" (Pirate).
 */
export function buttonOf(m) {
  const c = (m && m.message) || {};
  const tpl = c.templateButtonReplyMessage;
  if (tpl) return { id: tpl.selectedId ?? '', text: tpl.selectedDisplayText ?? '' };
  const btn = c.buttonsResponseMessage;
  if (btn) return { id: btn.selectedButtonId ?? '', text: btn.selectedDisplayText ?? '' };
  const flow = c.interactiveResponseMessage && c.interactiveResponseMessage.nativeFlowResponseMessage;
  if (flow && flow.paramsJson) {
    try {
      const p = JSON.parse(flow.paramsJson);
      if (p && (p.id || p.display_text)) return { id: p.id ?? '', text: p.display_text ?? '' };
    } catch (e) { /* malformed payload: fall through */ }
  }
  return null;
}

/** Plain text of a message, preferring the visible button label over its (possibly indexed) id. */
export function textOf(m) {
  const b = buttonOf(m);
  if (b) {
    const v = b.text || b.id;
    if (v) return String(v).trim();
  }
  const c = (m && m.message) || {};
  return String(
    c.conversation
    || (c.extendedTextMessage && c.extendedTextMessage.text)
    || (c.imageMessage && c.imageMessage.caption)
    || ''
  ).trim();
}

// Prefer the phone-number JID when Baileys supplies it, so the same person keeps one id.
export function canonicalId(jid, alt) {
  if (alt && alt.endsWith('@s.whatsapp.net')) return alt;
  return jid;
}

/** Turn a raw Baileys message into a game input, or null when it should be ignored. */
export function parseInbound(msg, generalJid, sea1Jid = null) {
  if (!msg || !msg.message || !msg.key) return null;
  if (msg.key.fromMe) return null;
  const jid = msg.key.remoteJid;
  if (!jid || jid === 'status@broadcast' || jid.endsWith('@newsletter') || jid.endsWith('@broadcast')) return null;
  const text = textOf(msg);
  if (!text) return null;

  if (jid.endsWith('@g.us')) {
    // The First Sea group runs the guided tour; the General Group handles registration. Other groups: not ours.
    const channel = sea1Jid && jid === sea1Jid ? 'sea1' : (generalJid && jid === generalJid ? 'general' : null);
    if (!channel) return null;
    const senderId = canonicalId(msg.key.participant, msg.key.participantAlt);
    if (!senderId) return null;
    return { channel, senderId, text, chatJid: jid, msgId: msg.key.id, button: buttonOf(msg), pushName: msg.pushName || '' };
  }
  if (isPrivateJid(jid)) {
    const senderId = canonicalId(jid, msg.key.remoteJidAlt);
    return { channel: 'dm', senderId, text, chatJid: jid, msgId: msg.key.id, button: buttonOf(msg), pushName: msg.pushName || '' };
  }
  return null;
}

/** Map a game output to the chat it should be sent to. */
export function destinationOf(out, generalJid, sea1Jid) {
  if (out.channel === 'general') return generalJid;
  if (out.channel === 'sea1') return sea1Jid || null;
  return out.to;
}

// Island and faction art: a configured path may omit the extension; the first existing file wins.
// `roots` is a folder or an ordered list of folders (first match wins). A path may omit its extension.
export function resolveImage(roots, rel) {
  for (const root of [].concat(roots).filter(Boolean)) {
    const base = path.resolve(root, rel);
    for (const f of [base, base + '.png', base + '.jpg', base + '.jpeg']) {
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
    }
  }
  return null;
}

/**
 * @param {object} opts
 * @param {() => object} opts.getSock   Returns the live Baileys socket (or null while reconnecting).
 * @param {object} opts.game            createGame() result: { handle, tick }.
 * @param {() => string|null} opts.getGeneralJid  Returns the General Group JID (e.g. 123456789@g.us).
 * @param {string} [opts.assetRoot]     Folder that image paths are relative to.
 * @param {function} [opts.log]
 */
export function createWaAdapter(opts) {
  const log = opts.log || (() => {});
  const getSock = opts.getSock;
  const generalOf = () => (typeof opts.getGeneralJid === 'function' ? opts.getGeneralJid() : null) || null;
  const sea1Of = () => (typeof opts.getSea1Jid === 'function' ? opts.getSea1Jid() : null) || null;
  const assetRoot = opts.assetRoot || process.cwd();
  const artDir = opts.artDir || null;
  const mapDir = opts.mapDir || path.join(assetRoot, 'data', 'maps');
  const imageRoots = () => [artDir, assetRoot, path.join(assetRoot, 'assets')];
  const seen = new Map();   // msgId -> expiry
  const queues = new Map(); // chatJid -> promise chain
  const stats = { rx: 0, ignored: 0, tx: 0, txErr: 0, lastError: null };

  function withTimeout(p, ms) {
    let timer;
    const t = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('send timed out')), ms); });
    return Promise.race([p, t]).finally(() => clearTimeout(timer));
  }

  function enqueue(chatJid, job) {
    const prev = queues.get(chatJid) || Promise.resolve();
    const next = prev
      .then(() => new Promise((r) => setTimeout(r, opts.sendGapMs ?? SEND_GAP_MS)))
      .then(job)
      .catch((e) => { stats.txErr += 1; stats.lastError = String(e && e.message || e); log('[wa] send failed: ' + stats.lastError); });
    queues.set(chatJid, next);
    next.finally(() => { if (queues.get(chatJid) === next) queues.delete(chatJid); });
    return next;
  }

  async function sendOne(out) {
    const sock = getSock();
    if (!sock) throw new Error('socket is down');
    const jid = destinationOf(out, generalOf(), sea1Of());
    if (!jid) throw new Error('no destination for output');
    const timeout = opts.sendTimeoutMs || SEND_TIMEOUT_MS;
    // Captain's own chart: rendered per captain, sent as the image for this message.
    let mapFile = null;
    if (out.mapView) {
      try { mapFile = await renderMapPng(out.mapView, mapDir, { islandFile: (id) => resolveImage(imageRoots(), 'islands/' + id) }); }
      catch (e) { log('[wa] map could not be drawn: ' + ((e && e.message) || e)); }
    }
    if (out.buttons && out.buttons.length) {
      // Real interactive quick-reply buttons (Baileys 7 native flow interactiveMessage).
      // The combined faction visual rides in the message header so welcome, artwork and buttons
      // arrive as ONE cohesive WhatsApp message instead of three separate ones.
      let headerImage = null;
      if (out.factionCard) {
        try { headerImage = await composeFactionCard({ assetRoot, artDir }); }
        catch (e) { log('[wa] faction card could not be composed: ' + ((e && e.message) || e)); }
      } else if (mapFile) {
        headerImage = fs.readFileSync(mapFile);
      } else if (out.image) {
        const file = resolveImage(imageRoots(), out.image);
        if (file) headerImage = fs.readFileSync(file);
        else log('[wa] image missing: ' + out.image + ' (buttons sent without artwork)');
      }
      // WhatsApp allows up to 10 quick replies per message; menus are capped in game.js.
      const buttons = out.buttons.slice(0, 10);
      const content = { replyButtons: {
        body: out.text || 'Choose an option:',
        ...(headerImage ? { header: { image: headerImage } } : {}),
        buttons: buttons.map((b) => ({ id: b.id, text: b.text })),
      } };
      try {
        await withTimeout(sock.sendMessage(jid, content, out.quoted ? { quoted: out.quoted } : undefined), timeout);
        stats.tx += 1;
        return;
      } catch (e) {
        log('[wa] interactive buttons failed (' + ((e && e.message) || e) + ') — using text fallback');
        if (headerImage) {
          await withTimeout(sock.sendMessage(jid, { image: headerImage }), timeout);
          stats.tx += 1;
        }
        // Numbered fallback only if buttons cannot be delivered; typed numbers still work.
        const numbered = buttons.map((b, i) => `${i + 1}) ${b.text}`).join('\n');
        const body = [out.text || '', numbered ? `\n${numbered}\nReply with a number.` : ''].join('');
        if (body.trim()) {
          await withTimeout(sock.sendMessage(jid, { text: body }), timeout);
          stats.tx += 1;
        }
        return;
      }
    }
    let content;
    if (mapFile) {
      content = { image: fs.readFileSync(mapFile), caption: out.text || out.caption || undefined };
    } else if (out.image) {
      const file = resolveImage(imageRoots(), out.image);
      if (file) {
        content = { image: fs.readFileSync(file), caption: out.text || out.caption || undefined };
      } else {
        log('[wa] image missing: ' + out.image + ' (sending text only)');
      }
    }
    if (!content) {
      const body = out.text || out.caption;
      if (!body) return;
      content = { text: body };
    }
    if (out.mentions && out.mentions.length && content.text !== undefined) {
      content.mentions = out.mentions;
    }
    await withTimeout(sock.sendMessage(jid, content, out.quoted ? { quoted: out.quoted } : undefined), timeout);
    stats.tx += 1;
  }

  function deliver(outs) {
    for (const out of outs || []) {
      const chat = destinationOf(out, generalOf(), sea1Of());
      if (!chat) continue;
      // Image first (when present) then text, both in order for this chat.
      enqueue(chat, () => sendOne(out));
    }
  }

  function pruneSeen(now) {
    for (const [k, exp] of seen) if (exp < now) seen.delete(k);
  }

  /** Called for every Baileys messages.upsert entry. */
  async function onUpsert(msg, type) {
    if (type && type !== 'notify') return; // history / append sync is not a player command
    stats.rx += 1;
    const now = Date.now();
    pruneSeen(now);
    const input = parseInbound(msg, generalOf(), sea1Of());
    if (!input) { stats.ignored += 1; return; }
    if (input.msgId) {
      if (seen.has(input.msgId)) return;
      seen.set(input.msgId, now + DEDUPE_TTL_MS);
    }
    // Profile picture commands are handled here: they need the photo file, not game state.
    if (input.channel === 'dm' && /^!(setpic|removepic)\b/i.test(input.text || '')) {
      const replyTo = (text) => deliver([{ channel: 'dm', to: input.senderId, text, quoted: msg }]);
      if (/^!removepic\b/i.test(input.text)) {
        const removed = removePlayerPic(artDir, input.senderId);
        replyTo(removed ? 'Your profile picture is removed.' : 'You have no profile picture set.');
        return;
      }
      if (msg.message && msg.message.imageMessage) {
        try {
          const download = opts.download || downloadMediaMessage;
          const sock = getSock();
          const buf = await download(msg, 'buffer', {}, sock ? { reuploadRequest: sock.updateMediaMessage } : undefined);
          await savePlayerPic(artDir, input.senderId, buf);
          replyTo('✅ Profile picture saved. Type !profile to see it.');
          log('[pic] captain picture saved');
        } catch (e) {
          const why = (e && e.message) || String(e);
          log('[pic] not saved: ' + why);
          replyTo(`Could not save that picture (${why}). Send a PNG or JPG photo with the caption !setpic.`);
        }
        return;
      }
      // Caption only: the game explains how to set a picture.
    }
    let outs;
    try {
      outs = opts.game.handle({ channel: input.channel, senderId: input.senderId, text: input.text, button: input.button, pushName: input.pushName });
    } catch (e) {
      stats.lastError = String(e && e.message || e);
      log('[wa] game error: ' + stats.lastError);
      outs = [{ to: input.channel === 'sea1' ? input.chatJid : input.senderId, channel: input.channel === 'general' || input.channel === 'sea1' ? input.channel : 'dm',
        text: 'Something went wrong on our side. Please try again in a moment.' }];
    }
    // WhatsApp-style reply: the first reply in the same chat quotes the captain's message.
    const first = (outs || []).find((o) => o && (o.channel === 'general' || o.channel === 'sea1'
      ? destinationOf(o, generalOf(), sea1Of()) === input.chatJid
      : (o.to === input.senderId || o.to === input.chatJid)));
    if (first && !first.quoted) first.quoted = msg;
    deliver(outs);
  }

  /** Arrival notices for finished voyages. Call on an interval. */
  function tick() {
    deliver(opts.game.tick());
  }

  return { onUpsert, tick, deliver, stats, _queues: queues };
}
