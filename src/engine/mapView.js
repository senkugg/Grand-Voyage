// Map view: which islands a captain can see, and where the camera sits.
// Pure data: the renderer (platform/wa/mapImage.js) draws it. Uncharted islands are never included.
import { ISLANDS, CHART_POS } from '../content/islands.js';
import { knownDestinations, compassTarget } from './world.js';

export const MAP_SIZE = { width: 1000, height: 700 };
const PAD = 90;          // breathing room around the charted islands (chart units)
const MIN_SPAN = 220;    // closest zoom: a lone starter island fills about this much width

export function mapView(p) {
  const known = knownDestinations(p).filter((id) => CHART_POS[id] && ISLANDS[id]);
  const ids = [...new Set([p.location, ...known])].filter((id) => CHART_POS[id]);
  const pts = ids.map((id) => CHART_POS[id]);
  // The compass's next island, only when charted (an uncharted one is never drawn).
  const target = compassTarget(p);
  const nextId = target && target.charted ? target.id : null;
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  // Keep the chart's aspect ratio; the camera grows as more islands are charted (zooms out), shrinks when it has only one.
  const w = Math.max(maxX - minX, MIN_SPAN) + 2 * PAD;
  const h = Math.max(maxY - minY, MIN_SPAN * MAP_SIZE.height / MAP_SIZE.width) + 2 * PAD;
  const scale = Math.max(w / MAP_SIZE.width, h / MAP_SIZE.height);
  const vw = MAP_SIZE.width * scale;
  const vh = MAP_SIZE.height * scale;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return {
    width: MAP_SIZE.width,
    height: MAP_SIZE.height,
    view: { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh },
    islands: ids.map((id) => ({
      id,
      name: ISLANDS[id].name,
      x: CHART_POS[id][0],
      y: CHART_POS[id][1],
      state: id === p.location ? 'current' : id === nextId ? 'next' : (p.visited || []).includes(id) ? 'visited' : 'charted',
    })),
    // Used to name the per-captain file, so each captain's map is separate.
    key: String(p.id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 60) || 'captain',
  };
}
