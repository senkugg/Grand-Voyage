// One combined faction visual for registration: configured Pirate art on the left, Marine art on
// the right, a vertical divider, and a label under each. Composes the two existing files — it never
// downloads or generates artwork, and both paths stay configurable in src/content/assets.js.
// Pure JS (Jimp), so no native build is needed on Bot-Hosting.

import fs from 'node:fs';
import path from 'node:path';
import { Jimp, JimpMime, loadFont, measureText } from 'jimp';
import { SANS_32_WHITE } from '@jimp/plugin-print/fonts';
import { FACTION_ARTWORK, FACTION_CARD } from '../../content/assets.js';

const cache = new Map(); // cacheKey -> PNG Buffer
let fontPromise = null;

function stamp(file) {
  const s = fs.statSync(file);
  return s.mtimeMs + ':' + s.size;
}

function rect(w, h, color) {
  return new Jimp({ width: w, height: h, color });
}

// Accept the configured path OR the same filename with another supported image extension, so
// dropping in a .jpg/.jpeg without editing src/content/assets.js works out of the box.
export function resolveArtwork(assetRoot, configured, artDir = null) {
  const ext = path.extname(configured);
  const stem = ext ? configured.slice(0, -ext.length) : configured;
  // Owner art in the persistent artDir always wins. A redeploy checks out the repo copy with a new
  // timestamp, so comparing mtimes across the two folders would let the repo copy override the owner's upload.
  if (artDir) {
    const base = path.basename(stem);
    const variants = ['.png', '.jpg', '.jpeg', '.PNG', '.JPG', '.JPEG'].map((v) => path.join(artDir, base + v));
    const owned = variants.filter((f) => fs.existsSync(f) && fs.statSync(f).isFile());
    if (owned.length) {
      owned.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
      return owned[0];
    }
  }
  const candidates = [
    configured,
    stem + '.jpg', stem + '.jpeg', stem + '.png',
    stem + '.JPG', stem + '.JPEG', stem + '.PNG',
  ];
  // Prefer the most recently modified file, so adding a new .jpg alongside an old .png wins.
  let best = null;
  for (const c of candidates) {
    const full = path.resolve(assetRoot, c);
    if (!fs.existsSync(full)) continue;
    const st = fs.statSync(full);
    if (!st.isFile()) continue;
    if (!best || st.mtimeMs > best.mtimeMs) best = { full, mtimeMs: st.mtimeMs };
  }
  return best ? best.full : null;
}

export function invalidateFactionCard() {
  cache.clear();
}

/**
 * @param {object} opts
 * @param {string} [opts.assetRoot]  Root folder that artwork paths are relative to.
 * @param {object} [opts.artwork]    { pirate: { path, label, panel, accent }, marine: {...} }
 * @param {object} [opts.layout]     Canvas dimensions and colours.
 * @returns {Promise<Buffer>} PNG bytes of the combined visual.
 */
export async function composeFactionCard({ assetRoot = process.cwd(), artDir = null, artwork = FACTION_ARTWORK, layout = FACTION_CARD } = {}) {
  const leftFile = resolveArtwork(assetRoot, artwork.pirate.path, artDir);
  const rightFile = resolveArtwork(assetRoot, artwork.marine.path, artDir);
  if (!leftFile || !rightFile) {
    const expected = path.resolve(assetRoot, leftFile ? artwork.marine.path : artwork.pirate.path);
    throw new Error('faction artwork missing: ' + expected + ' (use .png, .jpg or .jpeg with the same base name)');
  }

  // Recompose automatically when the owner replaces either file.
  const key = leftFile + '|' + stamp(leftFile) + '|' + rightFile + '|' + stamp(rightFile);
  if (cache.has(key)) return cache.get(key);

  if (!fontPromise) fontPromise = loadFont(SANS_32_WHITE);
  const font = await fontPromise;

  const { width, height, padding, divider, dividerWidth } = layout;
  const canvas = rect(width, height, layout.background);

  const panelW = Math.floor((width - padding * 3) / 2);
  const panelH = height - padding * 2;
  const panels = [
    { side: artwork.pirate, x: padding },
    { side: artwork.marine, x: padding * 2 + panelW },
  ];

  for (const { side, x } of panels) {
    // Subtle faction-tinted panel, so both sides read as one balanced composition.
    canvas.composite(rect(panelW, panelH, side.panel), x, padding);

    const artW = panelW - 24;
    const artH = panelH - 84;
    const fitted = (await Jimp.read(x === padding ? leftFile : rightFile)).contain({ w: artW, h: artH });
    canvas.composite(fitted, x + Math.floor((panelW - fitted.width) / 2), padding + 12 + Math.floor((artH - fitted.height) / 2));

    const textW = measureText(font, side.label);
    canvas.print({ font, x: x + Math.floor((panelW - textW) / 2), y: padding + panelH - 52, text: side.label });
    canvas.composite(rect(48, 3, side.accent), x + Math.floor((panelW - 48) / 2), padding + panelH - 10);
  }

  // Clean vertical divider down the middle.
  canvas.composite(rect(dividerWidth, height - padding * 2, divider), Math.floor(width / 2 - dividerWidth / 2), padding);

  const png = await canvas.getBuffer(JimpMime.png);
  cache.clear();
  cache.set(key, png);
  return png;
}
