// Local console adapter. Simulates the WhatsApp General Group and private chats in a terminal.
//   /as <name>     switch to another simulated player (creates a sender id)
//   /g <message>   send to the General Group (for !start, !help, !profile <name>)
//   anything else  private chat with the current simulated player
//   /quit          exit
// This is NOT a WhatsApp connection. See the dev report for what a real adapter needs.
import readline from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame } from './game.js';
import { createJsonStore } from './platform/store.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const stateFile = process.env.GAME_STATE_FILE || path.join(here, '..', 'data', 'state.json');
const game = createGame({ store: createJsonStore(stateFile), env: process.env });

let me = process.env.GAME_PLAYER || 'player1';
const show = (outs) => {
  for (const o of outs) {
    const tag = o.channel === 'general' ? '[GENERAL GROUP]' : `[private chat with ${o.to}]`;
    if (o.image) console.log(`${tag} 🖼  ${o.image}${o.caption ? `  — ${o.caption}` : ""}`);
    if (o.text) console.log(`${tag}\n${o.text}\n`);
  }
};

console.log(`WhatsApp RPG — local console (Development Phase 1). State: ${stateFile}`);
console.log(`Playing as "${me}". Type /as <name> to switch, /g <msg> for the General Group, /quit to exit.\n`);

// Arrival timer: check every 10 seconds.
setInterval(() => show(game.tick()), 10_000).unref();

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: `${me}> ` });
rl.prompt();
rl.on('line', (line) => {
  const msg = line.trim();
  if (!msg) return rl.prompt();
  if (msg === '/quit') { rl.close(); return; }
  if (msg.startsWith('/as ')) {
    me = msg.slice(4).trim().replace(/\s+/g, '_');
    rl.setPrompt(`${me}> `);
    console.log(`Now playing as "${me}".`);
  } else if (msg.startsWith('/g ')) {
    show(game.handle({ channel: 'general', senderId: me, text: msg.slice(3) }));
  } else {
    show(game.handle({ channel: 'dm', senderId: me, text: msg }));
  }
  rl.prompt();
});
rl.on('close', () => { console.log('Bye.'); process.exit(0); });
