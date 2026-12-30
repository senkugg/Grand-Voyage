// Captain profile pictures. A captain sends a photo in private chat with the caption !setpic.
// Saved as a square JPG under the art folder (artDir/pfp/), so it survives redeploys like owner artwork.
import fs from 'node:fs';
import path from 'node:path';
import { Jimp, JimpMime } from 'jimp';

export const PIC_SIZE = 512;
export const PIC_MAX_BYTES = 8 * 1024 * 1024;

export function picKey(senderId) {
  return String(senderId).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 60) || 'captain';
}
export function picFile(artDir, senderId) {
  return path.join(artDir, 'pfp', picKey(senderId) + '.jpg');
}
/** Image key the game uses in replies; resolved from the art folder by the adapter. */
export function picImageKey(senderId) {
  return 'pfp/' + picKey(senderId) + '.jpg';
}
export function hasPlayerPic(artDir, senderId) {
  return !!artDir && fs.existsSync(picFile(artDir, senderId));
}

/** Validates, crops to a square and saves. Throws a short message for bad input. */
export async function savePlayerPic(artDir, senderId, buf) {
  if (!artDir) throw new Error('no art folder configured');
  if (!buf || buf.length === 0) throw new Error('empty image');
  if (buf.length > PIC_MAX_BYTES) throw new Error('image is over 8 MB');
  let img;
  try { img = await Jimp.read(buf); } catch { throw new Error('not a PNG or JPG image'); }
  img.cover({ w: PIC_SIZE, h: PIC_SIZE });
  const out = await img.getBuffer(JimpMime.jpeg, { quality: 85 });
  const file = picFile(artDir, senderId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, out);
  fs.renameSync(tmp, file);
  return file;
}

export function removePlayerPic(artDir, senderId) {
  if (!artDir) return false;
  const f = picFile(artDir, senderId);
  if (!fs.existsSync(f)) return false;
  fs.unlinkSync(f);
  return true;
}
