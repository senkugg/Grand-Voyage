import { createGame } from '../src/game.js';
import { createMemoryStore } from '../src/platform/store.js';

export function makeGame(env = {}) {
  const clock = { now: 1_700_000_000_000 };
  const store = createMemoryStore();
  const game = createGame({ store, clock: () => clock.now, env });
  return { game, clock, store };
}

export const text = (outs) => outs.flat(Infinity).map((o) => o.text ?? '').join('\n');

// Speak in a channel. dm => private chat with the sender; general => General Group.
export function say(g, senderId, msg, channel = 'dm') {
  return g.handle({ channel, senderId, text: msg });
}

// Full registration through the General Group. Returns the outbound list of the final step.
export function register(g, senderId, faction = '1', name = 'Ada Ross') {
  say(g, senderId, '!start', 'general');
  say(g, senderId, faction, 'general');
  return say(g, senderId, name, 'general');
}

// Pick the menu option with this key (test helper: reads the open menu, then sends its number).
export function pick(g, senderId, key) {
  const p = g.state.players[senderId];
  if (!p || !p.menu) throw new Error(`no open menu for ${senderId}`);
  const idx = p.menu.options.findIndex((o) => o.key === key);
  if (idx < 0) throw new Error(`option ${key} not in menu: ${p.menu.options.map((o) => o.key).join(', ')}`);
  return say(g, senderId, String(idx + 1));
}

// Test setup only: place a registered player on an island and at a level.
export function setup(g, senderId, { location, level, beli, dinghy, cutlass, key } = {}) {
  const p = g.state.players[senderId];
  if (location) { p.location = location; if (!p.visited.includes(location)) p.visited.push(location); }
  if (level !== undefined) p.level = level;
  if (beli !== undefined) p.beli = beli;
  if (dinghy !== undefined) p.owned.dinghy = dinghy;
  if (cutlass !== undefined) p.owned.cutlass = cutlass;
  if (key !== undefined) p.keyOwned = key;
}
