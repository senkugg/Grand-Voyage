// Owner-only faction artwork upload / diagnostics over WhatsApp private chat.
//
//   !setart pirate    (send as a photo caption)  -> replaces the Pirate (left) image
//   !setart marine    (send as a photo caption)  -> replaces the Marine (right) image
//   !art              -> shows exactly which files the bot sees, their sizes and dates
//
// Avoids depending on the host's file manager: the bot saves the decrypted image itself in
// assets/ using the same base names as src/content/assets.js, then clears the card cache.

import fs from 'node:fs';
import path from 'node:path';
import { ISLANDS } from '../../content/islands.js';
import { downloadMediaMessage } from 'baileys';
import { FACTION_ARTWORK } from '../../content/assets.js';
import { isOwner } from '../owner.js';
import { canonicalId, textOf } from './adapter.js';
import { resolveArtwork, invalidateFactionCard } from './factionCard.js';

const VARIANTS = ['.png', '.jpg', '.jpeg', '.PNG', '.JPG', '.JPEG'];

function detectExt(buf) {
  if (buf.length > 8 && buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  return null;
}

function statusText(assetRoot, artDir) {
  return ['Faction artwork the bot is using:'].concat(['pirate', 'marine'].map((side) => {
    const configured = FACTION_ARTWORK[side].path;
    const found = resolveArtwork(assetRoot, configured, artDir);
    const stem = configured.slice(0, -path.extname(configured).length);
    const all = VARIANTS.filter((e) => fs.existsSync(path.resolve(assetRoot, stem + e)))
      .map((e) => stem + e);
    if (!found) return `${side}: MISSING — send !setart ${side} with a photo, or put faction-${side}.png/.jpg in ${artDir || 'assets/'}`;
    const st = fs.statSync(found);
    return `${side}: ${path.relative(assetRoot, found)} (${Math.round(st.size / 1024)} KB, ${st.mtime.toISOString()})${all.length > 1 ? ' | also present: ' + all.join(', ') : ''}`;
  })).join('\n');
}

/**
 * @returns {Promise<boolean>} true when this message was an owner art command and was consumed.
 */
export async function handleOwnerArt(msg, { env, assetRoot, artDir = null, send, log = () => {}, download = downloadMediaMessage }) {
  if (!msg || !msg.key || (msg.type && msg.type !== 'notify')) return false;
  const jid = msg.key.remoteJid;
  if (typeof jid !== 'string' || (!jid.endsWith('@s.whatsapp.net') && !jid.endsWith('@lid'))) return false;
  const sender = canonicalId(jid, msg.key.remoteJidAlt);
  if (!isOwner(sender, env)) return false;

  const text = textOf(msg).trim();
  if (!/^!setart\b/i.test(text) && !/^!art\b/i.test(text)) return false;

  const reply = (t) => send(sender, t);
  if (/^!art\b/i.test(text)) {
    await reply(statusText(assetRoot, artDir) + (artDir ? `\nArtwork folder: ${artDir} (persistent, survives redeploys)` : ''));
    return true;
  }

  const side = (/^!setart\s+(pirate|marine)\b/i.exec(text) || [])[1];
  // Island artwork: !setart pirate_start (or !setart island pirate_start). The id must be a real island.
  const islandId = side ? null : ((/^!setart\s+(?:island\s+)?([a-z_]+)\b/i.exec(text) || [])[1] || '').toLowerCase();
  const island = islandId && ISLANDS[islandId] ? islandId : null;
  if (!side && !island) {
    await reply('Send a photo with caption !setart pirate, !setart marine, or an island id such as !setart pirate_start.');
    return true;
  }
  const label = side || ('island ' + island);
  const image = msg.message && msg.message.imageMessage;
  if (!image) {
    await reply('Send your image as a photo with the caption !setart ' + label + '.');
    return true;
  }
  if (image.mimetype && !/^image\/(png|jpe?g)$/i.test(image.mimetype)) {
    await reply('Please send a PNG or JPG image.');
    return true;
  }

  try {
    const buf = await download(msg, 'buffer', {});
    const ext = detectExt(buf);
    if (!ext) { await reply('That file is not a PNG or JPG image.'); return true; }
    const dir = artDir ? path.resolve(artDir) : path.resolve(assetRoot, 'assets');
    fs.mkdirSync(dir, { recursive: true });
    const stem = side ? path.join(dir, 'faction-' + side) : path.join(dir, 'islands', island);
    fs.mkdirSync(path.dirname(stem), { recursive: true });
    // Remove old variants so a stale .png can never shadow the freshly uploaded .jpg.
    for (const v of VARIANTS) {
      const f = stem + v;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    const dest = stem + '.' + ext;
    fs.writeFileSync(dest, buf);
    invalidateFactionCard();
    log('[art] owner replaced ' + side + ' artwork: ' + dest + ' (' + buf.length + ' bytes)');
    await reply(side
      ? `Saved ${side} artwork (${Math.round(buf.length / 1024)} KB). Send !start in the General Group to see the new card.`
      : `Saved artwork for ${ISLANDS[island].name} (${Math.round(buf.length / 1024)} KB). Players see it on their island screen.`);
  } catch (e) {
    log('[art] upload failed: ' + ((e && e.message) || e));
    await reply('Could not download that image (' + ((e && e.message) || e) + '). Try sending it again.');
  }
  return true;
}
