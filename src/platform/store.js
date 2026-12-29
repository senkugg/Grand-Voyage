// Persistence. JSON file with atomic writes (write temp file, then rename).
// A corrupt file is an error, never a silent reset (lesson from the earlier bot: silent resets lose saves).
import fs from 'node:fs';
import path from 'node:path';

export function emptyState() {
  return { version: 1, players: {}, pending: {}, names: {} };
}

export function createJsonStore(file) {
  return {
    file,
    load() {
      if (!fs.existsSync(file)) return emptyState();
      const raw = fs.readFileSync(file, 'utf8');
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.players) throw new Error('missing players');
        return parsed;
      } catch (err) {
        throw new Error(`State file ${file} is unreadable (${err.message}). Refusing to start; restore a backup.`);
      }
    },
    save(state) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
      fs.renameSync(tmp, file);
    },
  };
}

// In-memory store for tests and the console demo.
export function createMemoryStore(initial = emptyState()) {
  let snapshot = JSON.stringify(initial);
  return {
    load() { return JSON.parse(snapshot); },
    save(state) { snapshot = JSON.stringify(state); },
  };
}
