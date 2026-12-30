// Renders a captain's First Sea chart to a PNG with Jimp. Original art: a painted sea, glowing island halos,
// island artwork from assets/islands, and a cloud border. The camera (view) comes from engine/mapView.js.
import fs from 'node:fs';
import path from 'node:path';
import { Jimp, loadFont, measureText } from 'jimp';
import { SANS_16_WHITE } from '@jimp/plugin-print/fonts';

const STATE = {
  current: { ring: [245, 197, 66], label: 'You are here' },
  next: { ring: [255, 120, 40], label: 'Next island' },
  visited: { ring: [120, 220, 90], label: 'Visited' },
  charted: { ring: [255, 255, 255], label: 'Charted' },
};
const ISLAND_W = 150;   // island artwork width on the chart (px)
const CLOUD = [248, 250, 255];

let fontPromise = null;
const getFont = () => (fontPromise ||= loadFont(SANS_16_WHITE));

function blend(data, W, H, x, y, [r, g, b], a) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 4;
  data[i] = data[i] * (1 - a) + r * a;
  data[i + 1] = data[i + 1] * (1 - a) + g * a;
  data[i + 2] = data[i + 2] * (1 - a) + b * a;
  data[i + 3] = 255;
}

function disc(data, W, H, cx, cy, r, rgb, a = 1) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) blend(data, W, H, x, y, rgb, a);
    }
  }
}

// Soft glow: alpha falls off smoothly from the centre (the painted halo under each island).
function glow(data, W, H, cx, cy, r, rgb, strength) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const t = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
      if (t > 0) blend(data, W, H, x, y, rgb, strength * t * t);
    }
  }
}

function ring(data, W, H, cx, cy, r, width, rgb) {
  for (let y = Math.floor(cy - r - width); y <= Math.ceil(cy + r + width); y++) {
    for (let x = Math.floor(cx - r - width); x <= Math.ceil(cx + r + width); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r + width / 2 && d >= r - width / 2) blend(data, W, H, x, y, rgb, 1);
    }
  }
}

// Filled diamond (used for the compass points).
function diamond(data, W, H, cx, cy, len, half, rgb) {
  const pts = [[cx, cy - len], [cx + half, cy], [cx, cy + len], [cx - half, cy]];
  for (let y = Math.floor(cy - len); y <= Math.ceil(cy + len); y++) {
    for (let x = Math.floor(cx - len); x <= Math.ceil(cx + len); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) blend(data, W, H, x, y, rgb, 1);
    }
  }
}

function cloudAt(data, W, H, cx, cy, scale) {
  const blobs = [[0, 0, 46], [-50, 10, 34], [50, 8, 38], [-22, -20, 36], [24, -18, 32]];
  for (const [dx, dy, r] of blobs) disc(data, W, H, cx + dx * scale, cy + dy * scale, r * scale, CLOUD, 0.95);
}

async function loadIsland(file, cache) {
  if (!file) return null;
  if (!cache.has(file)) cache.set(file, Jimp.read(file).then((img) => img).catch(() => null));
  return cache.get(file);
}

/**
 * @param {object} view  Output of engine/mapView.js mapView(p).
 * @param {string} outDir  Folder for per-captain files (created if missing).
 * @param {object} [opts]
 * @param {(islandId:string)=>string|null} [opts.islandFile]  Returns the artwork path for an island, or null.
 * @returns {Promise<string>} absolute path of the PNG.
 */
export async function renderMapPng(view, outDir, opts = {}) {
  const W = view.width;
  const H = view.height;
  const img = new Jimp({ width: W, height: H, color: 0x3aa8dcff });
  const data = img.bitmap.data;
  const { x: vx, y: vy, w: vw, h: vh } = view.view;
  const sx = (X) => ((X - vx) / vw) * W;
  const sy = (Y) => ((Y - vy) / vh) * H;
  const s = W / 1000; // scale factor for pixel sizes designed on a 1000px chart

  // Painted sea: bright turquoise at the top, deeper blue at the bottom.
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const rgb = [Math.round(70 + (30 - 70) * t), Math.round(190 + (120 - 190) * t), Math.round(235 + (200 - 235) * t)];
    for (let x = 0; x < W; x++) blend(data, W, H, x, y, rgb, 1);
  }
  // Faint chart grid every 100 chart units.
  const step = 100;
  for (let gx = Math.ceil(vx / step) * step; gx < vx + vw; gx += step) {
    for (let y = 0; y < H; y++) blend(data, W, H, Math.round(sx(gx)), y, [255, 255, 255], 0.09);
  }
  for (let gy = Math.ceil(vy / step) * step; gy < vy + vh; gy += step) {
    for (let x = 0; x < W; x++) blend(data, W, H, x, Math.round(sy(gy)), [255, 255, 255], 0.09);
  }

  // Yellow-green halos under every charted island.
  for (const isl of view.islands) {
    glow(data, W, H, sx(isl.x), sy(isl.y), 130 * s, [200, 235, 90], 0.55);
  }

  // Cloud border: soft clouds along the top, bottom and corners of the frame.
  const cloudSpots = [[0.05, 0.0], [0.35, 0.02], [0.62, 0.0], [0.93, 0.02], [0.0, 0.5], [1.0, 0.6], [0.04, 1.0], [0.5, 1.0], [0.96, 1.0]];
  for (const [fx, fy] of cloudSpots) cloudAt(data, W, H, fx * W, fy * H, 1.1 * s);

  // Wooden frame.
  const frame = Math.round(12 * s);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < frame || y < frame || x >= W - frame || y >= H - frame) blend(data, W, H, x, y, [150, 102, 52], 1);
  }

  // Compass in the top right.
  const cx0 = Math.round(W - 90 * s);
  const cy0 = Math.round(90 * s);
  disc(data, W, H, cx0, cy0, 44 * s, [40, 70, 100], 0.35);
  diamond(data, W, H, cx0, cy0 - 14 * s, 34 * s, 9 * s, [255, 250, 240]);
  diamond(data, W, H, cx0, cy0 + 14 * s, 34 * s, 9 * s, [255, 250, 240]);
  diamond(data, W, H, cx0 - 14 * s, cy0, 34 * s, 9 * s, [255, 250, 240]);
  diamond(data, W, H, cx0 + 14 * s, cy0, 34 * s, 9 * s, [255, 250, 240]);

  const font = await getFont();
  // Title plate so it reads over clouds.
  for (let y = Math.round(18 * s); y < Math.round(50 * s); y++) for (let x = frame; x < Math.round(300 * s); x++) blend(data, W, H, x, y, [30, 60, 40], 0.75);
  img.print({ font, x: Math.round(30 * s), y: Math.round(26 * s), text: 'First Sea - your chart' });

  // Islands: artwork when available, a dot otherwise. Labels sit under each island.
  const cache = new Map();
  for (const isl of view.islands) {
    const st = STATE[isl.state] || STATE.charted;
    const cx = sx(isl.x);
    const cy = sy(isl.y);
    const file = typeof opts.islandFile === 'function' ? opts.islandFile(isl.id) : null;
    const art = await loadIsland(file, cache);
    let bottom = cy + 16 * s;
    if (art) {
      const w = Math.round(ISLAND_W * s * (isl.state === 'current' ? 1.15 : 1));
      const copy = art.clone();
      copy.resize({ w });
      const left = Math.round(cx - copy.bitmap.width / 2);
      const top = Math.round(cy - copy.bitmap.height / 2);
      if (isl.state === 'current') ring(data, W, H, cx, cy, Math.max(copy.bitmap.width, copy.bitmap.height) * 0.55, 4 * s, st.ring);
      img.composite(copy, left, top);
      bottom = top + copy.bitmap.height;
    } else {
      const r = isl.state === 'current' ? 22 * s : 15 * s;
      disc(data, W, H, cx, cy, r + 5 * s, [10, 35, 50], 0.45);
      disc(data, W, H, cx, cy, r, st.ring, 1);
      ring(data, W, H, cx, cy, r, 3 * s, [255, 255, 255]);
      bottom = cy + r + 8 * s;
    }
    if (isl.state === 'visited') disc(data, W, H, sx(isl.x) + 40 * s, sy(isl.y) - 40 * s, 9 * s, STATE.visited.ring, 1);
    const tw = measureText(font, isl.name);
    const lx = Math.round(cx - tw / 2);
    const ly = Math.round(bottom + 4 * s);
    for (let y = ly - 4; y < ly + 20; y++) for (let x = lx - 6; x < lx + tw + 6; x++) blend(data, W, H, x, y, [30, 60, 40], 0.75);
    img.print({ font, x: lx, y: ly, text: isl.name });
  }

  // Legend, bottom left.
  const legendTop = Math.round(72 * s);
  for (let y = legendTop - 12; y < legendTop + 72 * s; y++) for (let x = frame + 8; x < 200 * s; x++) blend(data, W, H, x, y, [30, 60, 40], 0.7);
  let ly = legendTop;
  for (const key of ['current', 'next', 'visited', 'charted']) {
    const st = STATE[key];
    disc(data, W, H, 40 * s, ly + 10, 8 * s, st.ring, 1);
    img.print({ font, x: Math.round(56 * s), y: ly, text: st.label });
    ly += Math.round(26 * s);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `map-${view.key}.png`);
  const tmp = path.join(outDir, `map-${view.key}.tmp.png`);
  await img.write(tmp);
  fs.renameSync(tmp, file);
  return file;
}
