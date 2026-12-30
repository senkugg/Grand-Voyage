// Renders a captain's First Sea map to a PNG with Jimp. Original art: a drawn sea, no Blox Fruits assets.
// The camera (view) comes from engine/mapView.js; this file only paints it.
import fs from 'node:fs';
import path from 'node:path';
import { Jimp, loadFont, measureText } from 'jimp';
import { SANS_16_WHITE } from '@jimp/plugin-print/fonts';

const STATE = {
  current: { fill: [245, 197, 66], label: 'You are here' },
  visited: { fill: [76, 175, 80], label: 'Visited' },
  charted: { fill: [58, 155, 220], label: 'Charted' },
};

let fontPromise = null;
const getFont = () => (fontPromise ||= loadFont(SANS_16_WHITE));

function blend(data, W, x, y, [r, g, b], a) {
  if (x < 0 || y < 0 || x >= W || y >= (data.length / 4 / W)) return;
  const i = (y * W + x) * 4;
  data[i] = data[i] * (1 - a) + r * a;
  data[i + 1] = data[i + 1] * (1 - a) + g * a;
  data[i + 2] = data[i + 2] * (1 - a) + b * a;
  data[i + 3] = 255;
}

function disc(data, W, cx, cy, r, rgb, a = 1) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r) blend(data, W, x, y, rgb, a);
    }
  }
}

function ring(data, W, cx, cy, r, width, rgb) {
  for (let y = Math.floor(cy - r - width); y <= Math.ceil(cy + r + width); y++) {
    for (let x = Math.floor(cx - r - width); x <= Math.ceil(cx + r + width); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r + width / 2 && d >= r - width / 2) blend(data, W, x, y, rgb, 1);
    }
  }
}

/**
 * @param {object} view  Output of engine/mapView.js mapView(p).
 * @param {string} outDir  Folder for per-captain files (created if missing).
 * @returns {Promise<string>} absolute path of the PNG.
 */
export async function renderMapPng(view, outDir) {
  const W = view.width;
  const H = view.height;
  const img = new Jimp({ width: W, height: H, color: 0x1b4f72ff });
  const data = img.bitmap.data;
  const { x: vx, y: vy, w: vw, h: vh } = view.view;
  const sx = (X) => ((X - vx) / vw) * W;
  const sy = (Y) => ((Y - vy) / vh) * H;

  // Sea gradient, top to bottom.
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const rgb = [Math.round(27 + (11 - 27) * t), Math.round(79 + (43 - 79) * t), Math.round(114 + (64 - 114) * t)];
    for (let x = 0; x < W; x++) blend(data, W, x, y, rgb, 1);
  }
  // Grid every 100 chart units, so zooming is visible.
  const step = 100;
  for (let gx = Math.ceil(vx / step) * step; gx < vx + vw; gx += step) {
    for (let y = 0; y < H; y++) blend(data, W, Math.round(sx(gx)), y, [255, 255, 255], 0.07);
  }
  for (let gy = Math.ceil(vy / step) * step; gy < vy + vh; gy += step) {
    for (let x = 0; x < W; x++) blend(data, W, x, Math.round(sy(gy)), [255, 255, 255], 0.07);
  }

  const font = await getFont();
  img.print({ font, x: 16, y: 12, text: 'First Sea - your chart' });

  for (const isl of view.islands) {
    const st = STATE[isl.state] || STATE.charted;
    const cx = sx(isl.x);
    const cy = sy(isl.y);
    const r = isl.state === 'current' ? 24 : 16;
    disc(data, W, cx, cy, r + 6, [10, 25, 40], 0.5);
    disc(data, W, cx, cy, r, st.fill, 1);
    ring(data, W, cx, cy, r, 3, [255, 255, 255]);
    const tw = measureText(font, isl.name);
    const lx = Math.round(cx - tw / 2);
    const ly = Math.round(cy + r + 8);
    // Dark plate behind the name so it reads on any water.
    for (let y = ly - 3; y < ly + 19; y++) for (let x = lx - 5; x < lx + tw + 5; x++) blend(data, W, x, y, [8, 20, 32], 0.7);
    img.print({ font, x: lx, y: ly, text: isl.name });
  }

  // Legend, bottom left.
  let ly = H - 100;
  const plate = { x0: 12, y0: ly - 12, x1: 260, y1: H - 10 };
  for (let y = plate.y0; y < plate.y1; y++) for (let x = plate.x0; x < plate.x1; x++) blend(data, W, x, y, [8, 20, 32], 0.7);
  for (const key of ['current', 'visited', 'charted']) {
    const st = STATE[key];
    disc(data, W, 30, ly + 10, 8, st.fill, 1);
    img.print({ font, x: 46, y: ly, text: st.label });
    ly += 26;
  }

  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `map-${view.key}.png`);
  const tmp = path.join(outDir, `map-${view.key}.tmp.png`);
  await img.write(tmp);
  fs.renameSync(tmp, file);
  return file;
}
