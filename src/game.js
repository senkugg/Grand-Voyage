// Game core: command routing, menus and rules. Platform-neutral: input is a normalised message,
// output is a list of outbound messages. No WhatsApp code lives here.
import { ISLANDS, MAP_ORDER, STARTER_BY_FACTION } from './content/islands.js';
import { FRUITS, FRUIT_IDS, MOVE_KEYS } from './content/fruits.js';
import { equippedFruit, fruitMastery, unlockedMoves, buyFruit, useMove } from './engine/fruit.js';
import { QUESTS, BOSSES, ENEMIES, ENEMIES_ON } from './content/quests.js';
import { RULES } from './content/rules.js';
import { addExp, expToNextLevel } from './engine/levels.js';
import { createPlayer, ownProfileLines, publicProfileLines, statRows, maxEnergy, maxHp } from './engine/player.js';
import { canTravel, startTravel, resolveTravel, mapLines, knownDestinations, revealAround, seaGateStatus, compassIsland, compassTarget, isCharted, islandName } from './engine/world.js';
import { mapView } from './engine/mapView.js';
import { inviteFor, AccessError } from './platform/invites.js';
import { createConfig, SETTINGS } from './platform/config.js';
import { dm, general, renderMenu, buttonTitle } from './platform/messages.js';
import { isOwner } from './platform/owner.js';

const MIN = 60 * 1000;
const FACTION_LABEL = { pirate: 'Pirates', marine: 'Marines' };
const FACTION_INTRO = {
  pirate: {
    icon: '🏴‍☠️',
    line: 'You sail with the Pirates — free to chart your own course and defy the Marines.',
  },
  marine: {
    icon: '⚓',
    line: 'You serve the Marines — sworn to defend the seas and keep order on the water.',
  },
};
const FACTION_WELCOME = [
  '⚓ *WELCOME TO GRAND SEAS*',
  '',
  'Islands to chart, crews to meet, contracts to claim. Your adventure starts now.',
  '',
  '*Choose your side*',
  '🏴‍☠️ *Pirates* — Free sailors who defy the Marines.',
  '⚓ *Marines* — Sworn protectors who keep order on the seas.',
  '',
  'Tap a button to choose your side.',
].join('\n');
const NAME_RE = /^[A-Za-z0-9 ]+$/;
// Captain names are echoed to the General Group, so slurs are refused. Matched on the name with spaces and
// digits-as-letters removed, so spacing and leetspeak do not get past it.
const BLOCKED_NAME_RE = /n[i1!l]+g+[ae3e4]*r*s?|f[a4@]+gg?[oe0i]*t?s?|c[u*]+n+t|r[e3]+t[a4]+rd|wh[o0]+re|b[i1]+tch/;
function nameIsBlocked(name) {
  const squashed = String(name).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/0/g, 'o');
  return BLOCKED_NAME_RE.test(squashed);
}

export function createGame({ store, clock = () => Date.now(), env = {}, config = null, profilePicOf = null }) {
  const state = store.load();
  const cfg = config || createConfig({ env });
  const seaJid = () => (cfg.get('sea1_group') || {}).value || null;
  const save = () => store.save(state);

  // ---------- helpers ----------
  const playerOf = (id) => state.players[id] || null;
  const isLocked = (p) => !p;

  function reply(text, extra = {}) { return general(text, extra); }

  // Menus are sent as WhatsApp buttons. The header is the message text; the options become
  // buttons attached when the turn's replies are assembled (see attachMenus).
  const menuPlayers = new Set();
  // Keys of the island screen for this captain right now, without changing the open menu. A button from an
  // older island message stays valid while the captain is still on that island (the group keeps old messages tappable).
  function islandOptionKeys(p) {
    const saved = p.menu;
    const wasQueued = menuPlayers.has(p.id);
    islandMenu(p);
    const keys = p.menu.options.map((o) => o.key);
    p.menu = saved;
    if (!wasQueued) menuPlayers.delete(p.id);
    return keys;
  }

  // One tap can run the whole contract's hunt (no repeated taps). Only for kill contracts, never bosses.
  function huntAllOption(p) {
    if (!p.quest) return null;
    const q = QUESTS[p.quest.id];
    if (!q || q.isBoss || q.island !== p.location) return null;
    const left = q.count - p.quest.progress;
    return left > 1 ? { key: 'hunt:all', label: `Grind all (${left} left)` } : null;
  }

  // Fruit moves usable in a contract fight on this island (turn-based). Boss fights do not use moves yet.
  function fruitMoveOpts(p) {
    if (!p.quest || p.grind) return [];
    const q = QUESTS[p.quest.id];
    if (!q || q.isBoss || q.island !== p.location) return [];
    return unlockedMoves(p).map((m) => ({ key: `fruit:use:${m.key}`, label: `${m.key} ${m.name}` }));
  }

  function withMenu(p, kind, header, options) {
    p.menu = { kind, options, header };
    menuPlayers.add(p.id);
    return header;
  }

  function attachMenus(outs, groupMode = false) {
    for (const id of menuPlayers) {
      menuPlayers.delete(id);
      const p = state.players[id];
      if (!p || !p.menu || !p.menu.options.length) continue;
      const buttons = p.menu.options.slice(0, 10).map((o) => ({ id: `menu:${o.key}`, text: buttonTitle(o.label) }));
      const target = [...outs].reverse().find((o) => o && ((o.channel === 'dm' && o.to === id) || (o.channel === 'sea1' && o.mentions && o.mentions[0] === id)));
      if (target) {
        target.buttons = buttons;
        // Map screens carry the captain's own chart (rendered by the platform layer).
        if (p.menu.kind === 'map') target.mapView = mapView(p);
        // Dealer screens carry the island's art, so a shop reads as part of the place.
        else if (p.menu.kind === 'npc' && !target.image) target.image = `islands/${p.location}`;
      }
      else if (groupMode && seaJid()) outs.push(toGroup({ ...dm(id, renderMenu(p.menu.header || '', p.menu.options)) }, p));
      else outs.push(dm(id, renderMenu(p.menu.header || '', p.menu.options)));
    }
    return outs;
  }

  // A captain's reply to a First Sea group action goes to the group, mentioning the captain.
  function toGroup(out, p) {
    if (!out || out.channel !== 'dm' || out.to !== p.id || !seaJid()) return out;
    return { ...out, channel: 'sea1', to: seaJid(), mentions: [p.id] };
  }

  function questGiverOf(isl) {
    return isl.quests.length ? QUESTS[isl.quests[0]].giver : null;
  }

  // An island is a place with people and activities. Every entry below is an NPC or a physical
  // location from the research — no generic "hunt ×5" or raw command shortcuts in the menu.

  // Short follow-up after a hunt: repeat the hunt, return to the Quest Giver, or step back to the island.
  function huntFollowUp(p) {
    const opts = [];
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (q && q.island === p.location && !q.isBoss) { opts.push({ key: 'hunt:1', label: `Hunt again (${p.quest.progress}/${q.count})` }); const all = huntAllOption(p); if (all) opts.push(all); }
    opts.push(...fruitMoveOpts(p));
    const giver = questGiverOf(ISLANDS[p.location]);
    if (giver) opts.push({ key: 'npc:quest', label: 'Quest Giver' });
    opts.push({ key: 'back', label: 'Back to island' });
    return withMenu(p, 'hunt', 'What next, captain?', opts);
  }

  // One turn of a contract fight with a fruit move. The move's bonus counts toward the win.
  function fruitUse(p, key, now) {
    if (p.grind) return [grindStatus(p, now)];
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (!q || q.isBoss || q.island !== p.location) return ['Fruit moves are used in a contract fight on this island.'];
    const u = useMove(p, key);
    if (!u.ok) return [u.reason];
    const r = hunt(p, u.move.bonus);
    const head = `✨ ${u.move.name} (${u.fruit.name}) · mastery ${u.mastery}/${RULES.FRUIT_MASTERY_CAP}`;
    return [[head, ...r.lines].join('\n'), p.quest ? huntFollowUp(p) : questGiverMenu(p)];
  }

  // !fruit: the eaten fruit, its mastery and its moves. Moves are used in a contract fight.
  function fruitStatus(p) {
    const f = equippedFruit(p);
    const opts = [...fruitMoveOpts(p), { key: 'back', label: 'My island' }];
    if (!f) {
      return withMenu(p, 'fruit', '🍈 *fruit*\nYou have not eaten a fruit yet. Visit a Fruit Dealer on Rustwater Cove or Bastion Quay.', opts);
    }
    const m = fruitMastery(p, f.id);
    const lines = MOVE_KEYS.map((k) => {
      const mv = f.moves[k];
      return m >= mv.unlock ? `▸ *${k}* ${mv.name} — ready` : `🔒 *${k}* ${mv.name} — at mastery ${mv.unlock}`;
    });
    return withMenu(p, 'fruit', `🍈 *${f.name}*\nMastery ${m}/${RULES.FRUIT_MASTERY_CAP}\n\n${lines.join('\n')}\n\n_Moves are used in a contract fight._`, opts);
  }

  function islandMenu(p) {
    const isl = ISLANDS[p.location];
    const opts = [];
    const giver = questGiverOf(isl);
    if (giver) opts.push({ key: 'npc:quest', label: 'Quest Giver' });
    // Once a contract from this island is active, the way out to hunt is on the island itself.
    if (p.quest && QUESTS[p.quest.id].island === isl.id && !QUESTS[p.quest.id].isBoss) {
      const q = QUESTS[p.quest.id];
      { opts.push({ key: 'hunt:1', label: `Hunt (${p.quest.progress}/${q.count})` }); const all = huntAllOption(p); if (all) opts.push(all); }
    }
    if (isl.services.includes('sword')) opts.push({ key: 'npc:sword', label: 'Sword Dealer' });
    if (isl.services.includes('dinghy')) opts.push({ key: 'npc:boat', label: 'Boat Dealer' });
    if (isl.services.includes('fruit')) opts.push({ key: 'npc:fruit', label: 'Fruit Dealer' });
    // Island bosses (Phase 1 §D.4) can be confronted on their island; quest bosses are also named in their contract.
    for (const b of Object.values(BOSSES)) {
      if (b.island === isl.id && !b.gate) {
        opts.push({ key: `boss:${b.id}`, label: `Fight ${b.name}` });
      }
    }
    for (const d of isl.discoveries) {
      if (!p.discoveries.includes(d)) opts.push({ key: `explore:${d}`, label: `Search ${discoveryLabel(d)}` });
    }
    if (isl.id === 'prison' && !p.keyOwned) opts.push({ key: 'npc:detective', label: 'Military Detective' });
    if (isl.id === 'frozen_village' && !p.seaGate.gateBossDefeated) opts.push({ key: 'gate:cave', label: 'Sealed cave' });
    if (isl.id === 'middle_town') opts.push({ key: 'npc:captain', label: 'Experienced Captain' });
    opts.push({ key: 'travel', label: 'Sailing chart' });
    opts.push({ key: 'stats', label: 'My stats' });
    opts.push({ key: 'profile', label: 'My profile' });
    const here = [];
    if (questGiverOf(isl)) here.push(questGiverOf(isl));
    if (isl.services.includes('sword')) here.push('Sword Dealer');
    if (isl.services.includes('dinghy')) here.push('Boat Dealer');
    if (isl.services.includes('fruit')) here.push('Fruit Dealer');
    let header = `📍 *${isl.name}* · Lv ${isl.band[0]}–${isl.band[1]}` + (isl.blurb ? `\n_${isl.blurb}_` : '')
      + (here.length ? `\n\n👥 *People here*\n${here.map((h) => `• ${h}`).join('\n')}` : '');
    const contract = p.quest && QUESTS[p.quest.id].island === isl.id ? `\n🎯 ${QUESTS[p.quest.id].name}: ${QUESTS[p.quest.id].isBoss ? 'defeat ' + QUESTS[p.quest.id].enemyName : `${p.quest.progress}/${QUESTS[p.quest.id].count} ${QUESTS[p.quest.id].enemyName}`}` : '';
    if (contract) header = header + contract;
    return withMenu(p, 'island', header.trimEnd(), opts);
  }

  // Step 2 of the quest loop: speak to the Quest Giver, see active progress and available contracts.
  // The Quest Giver speaks and offers one job for the captain's level. Other jobs sit behind a quiet button.
  function questGiverMenu(p, { all = false } = {}) {
    const isl = ISLANDS[p.location];
    const giver = questGiverOf(isl);
    if (!giver) return `${isl.name} has no Quest Giver.`;
    const open = isl.quests.filter((qid) => p.level >= QUESTS[qid].level);
    const lines = [`*${giver}*`, '“Looking for work, captain?”'];
    const opts = [];
    if (p.quest) {
      const q = QUESTS[p.quest.id];
      if (q.island === p.location) {
        lines.push(`🎯 Active: ${q.name} — ${q.isBoss ? q.enemyName : `${p.quest.progress}/${q.count} ${q.enemyName}`}`);
        if (q.isBoss) opts.push({ key: `boss:${q.enemyId}`, label: `Fight ${q.enemyName}` });
        else if (ENEMIES[q.enemyId]) { opts.push({ key: 'hunt:1', label: `Hunt (${p.quest.progress}/${q.count})` }); const all = huntAllOption(p); if (all) opts.push(all); }
        opts.push({ key: 'abandon', label: 'Give up contract' });
      } else {
        lines.push(`Current contract is on ${islandName(q.island)}: ${q.name}.`);
      }
    }
    const offered = open.length ? [open[open.length - 1]] : [];
    const list = all ? open : offered;
    if (!p.quest || QUESTS[p.quest.id].island !== p.location) {
      if (!open.length) lines.push('“Come back when you are stronger, captain.”');
      else if (!all) lines.push('“I have a job for you.”');
    }
    for (const qid of list) opts.push({ key: `inspect:${qid}`, label: QUESTS[qid].name.replace(/ hunt$/i, '') });
    if (!all && open.length > 1) opts.push({ key: 'giver:all', label: 'Other jobs' });
    const locked = isl.quests.length - open.length;
    if (locked) lines.push(`🔒 ${locked} more ${locked === 1 ? 'job needs' : 'jobs need'} a higher level.`);
    opts.push({ key: 'back', label: 'Step away' });
    return withMenu(p, 'giver', lines.join('\n'), opts);
  }

  // Step 3-4: inspect a contract's objective and reward before accepting or declining.
  function questDetailMenu(p, qid) {
    const q = QUESTS[qid];
    if (!q || q.island !== p.location) return 'That contract is not offered here.';
    if (p.level < q.level) return `${QUESTS[qid].giver}: "You need Level ${q.level} for that contract."`;
    const objective = q.isBoss
      ? `Defeat ${q.enemyName} (Lv ${BOSSES[q.enemyId]?.level ?? q.level})`
      : `Defeat ${q.count}× ${q.enemyName} (Lv ${ENEMIES[q.enemyId]?.level ?? q.level})`;
    const body = [
      `📜 *${q.name}*`,
      `Giver: ${q.giver}`,
      `Objective: ${objective}`,
      `Your level: ${p.level} · Required: Lv ${q.level}`,
      `Reward: ${q.xp} EXP · $${q.beli}`,
      'Completes automatically on the final kill.',
      '',
      'Take this contract?',
    ].join('\n');
    return withMenu(p, 'questDetail', body, [
      { key: `accept:${qid}`, label: 'Accept' },
      { key: `decline:${qid}`, label: 'Decline' },
    ]);
  }

  // The captain's profile, with their picture when they have set one.
  function profileOut(p, text) {
    const image = typeof profilePicOf === 'function' ? profilePicOf(p.id) : null;
    return image ? { channel: 'dm', to: p.id, text, image } : dm(p.id, text);
  }

  function npcMenu(p, kind, view = 'greet') {
    const isl = ISLANDS[p.location];
    if (kind === 'quest') return questGiverMenu(p);
    // Shop NPCs talk first (a greeting and a question), then list their goods when the captain asks.
    if (kind === 'sword') {
      if (!isl.services.includes('sword')) return 'There is no Sword Dealer here.';
      const head = '🗡️ *Sword Dealer*';
      if (view !== 'browse') {
        return withMenu(p, 'npc', `${head}\n_"A good blade opens new paths, captain. What are you after?"_`, [
          { key: 'npc:sword:browse', label: 'Browse goods' },
          { key: 'back', label: 'Back to island' },
        ]);
      }
      const opts = [];
      let body = `${head}\n_"Take your pick."_\n\n*Goods*`;
      if (p.owned.cutlass) {
        body += '\n\n*Cutlass* — you own it. Train your Sword stat to wield it well.';
      } else {
        const short = Math.max(0, RULES.CUTLASS_PRICE - p.beli);
        body += `\n\n*Cutlass* — $${RULES.CUTLASS_PRICE}\nOpens your Sword stat.` + (short ? ` Need $${short} more.` : ' You can afford it.');
        if (!short) opts.push({ key: 'shop:cutlass', label: `Buy Cutlass $${RULES.CUTLASS_PRICE}` });
      }
      // EXP boost: sold by time. Buying while one is active adds the minutes.
      const now = clock();
      const left = boostLeft(p, now);
      const stock = boostStock(p, now);
      body += `\n\n*EXP Boost* — ×${RULES.EXP_BOOST_MULTIPLIER} EXP for the time you buy.`;
      if (left) body += `\n⚡ Active: ${Math.ceil(left / MIN)} min left.`;
      body += stock.left > 0
        ? `\nStock: ${stock.left}/${RULES.EXP_BOOST_STOCK_PER_WINDOW} left · restocks in ${fmtWait(stock.resetsIn)}.`
        : `\nSold out for now. Restocks in ${fmtWait(stock.resetsIn)}.`;
      if (stock.left > 0) {
        for (const o of RULES.EXP_BOOST_OPTIONS) {
          if (p.beli >= o.price) opts.push({ key: `shop:boost:${o.minutes}`, label: `${o.minutes} min · $${o.price}` });
        }
      }
      opts.push({ key: 'npc:sword', label: 'Back to Sword Dealer' });
      opts.push({ key: 'back', label: 'Back to island' });
      return withMenu(p, 'npc', body, opts);
    }
    if (kind === 'fruit') {
      if (!isl.services.includes('fruit')) return 'There is no Fruit Dealer here.';
      const head = '🍈 *Fruit Dealer*';
      if (view !== 'browse') {
        return withMenu(p, 'npc', `${head}\n_"Something unusual for a captain? Take a look."_`, [
          { key: 'npc:fruit:browse', label: 'Browse fruits' },
          { key: 'back', label: 'Back to island' },
        ]);
      }
      const opts = [];
      const eaten = equippedFruit(p);
      let body = `${head}\n_"One fruit at a time. Eating a new one lets go of the old."_\n\n*Fruits*\nYou eat: ${eaten ? eaten.name : 'nothing yet'}`;
      for (const id of FRUIT_IDS) {
        const f = FRUITS[id];
        if (p.fruit === id) { body += `\n\n*${f.name}* — you eat it. Mastery ${fruitMastery(p, id)}/${RULES.FRUIT_MASTERY_CAP}`; continue; }
        const short = Math.max(0, f.price - p.beli);
        body += `\n\n*${f.name}* — $${f.price}` + (short ? ` Need $${short} more.` : ' You can afford it.');
        if (!short) opts.push({ key: `shop:fruit:${id}`, label: `Eat ${f.name} $${f.price}` });
      }
      opts.push({ key: 'npc:fruit', label: 'Back to Fruit Dealer' });
      opts.push({ key: 'back', label: 'Back to island' });
      return withMenu(p, 'npc', body, opts);
    }
    if (kind === 'boat') {
      if (!isl.services.includes('dinghy')) return 'There is no Boat Dealer here.';
      const head = '⛵ *Boat Dealer*';
      if (view !== 'browse') {
        return withMenu(p, 'npc', `${head}\n_"Every captain needs a hull. Where will you sail?"_`, [
          { key: 'npc:boat:browse', label: 'Browse boats' },
          { key: 'back', label: 'Back to island' },
        ]);
      }
      const opts = [];
      let body = `${head}\n_"Take your pick."_\n\n*Boats*`;
      if (p.owned.dinghy) {
        body += '\n\n*Dinghy* — you own it. Ready to sail?';
      } else {
        body += '\n\n*Free Dinghy*\nYour first boat, at no cost. It charts Crossroads Hub so you can sail there.';
        opts.push({ key: 'shop:dinghy', label: 'Claim free Dinghy' });
      }
      // Sloop: Marines pay half price (Blox Fruits: $300 Pirates, $150 Marines).
      const sloopPrice = RULES.SLOOP_PRICE[p.faction];
      if (p.owned.sloop) {
        body += '\n\n*Sloop* — you own it.';
      } else {
        const short = Math.max(0, sloopPrice - p.beli);
        body += `\n\n*Sloop* — $${sloopPrice}\nA faster hull for your voyages.` + (short ? ` Need $${short} more.` : ' You can afford it.');
        if (!short) opts.push({ key: 'shop:sloop', label: `Buy Sloop $${sloopPrice}` });
      }
      body += '\n\n_Brigade and Grand Brigade are not for sale yet._';
      opts.push({ key: 'npc:boat', label: 'Back to Boat Dealer' });
      opts.push({ key: 'travel', label: 'Sailing chart' });
      opts.push({ key: 'back', label: 'Back to island' });
      return withMenu(p, 'npc', body, opts);
    }
    if (kind === 'detective') {
      if (isl.id !== 'prison') return 'The Military Detective is at Stonegate Keep.';
      if (!p.keyOwned) {
        return withMenu(p, 'npc', 'Military Detective: "The sealed cave is guarded. Take this key — you will need it."', [
          { key: 'gate:detective', label: 'Take the key' },
          { key: 'back', label: 'Step away' },
        ]);
      }
      return 'Military Detective: "You already have the cave key. Head to Frostmere when you are ready."';
    }
    if (kind === 'captain') return gateAction(p, 'captain', clock());
    return 'There is no one here by that name.';
  }

  function travelMenu(p) {
    const dests = knownDestinations(p).filter((id) => id !== p.location);
    const opts = dests.map((id) => ({ key: `go:${id}`, label: ISLANDS[id].name }));
    if (!p.owned.dinghy) {
      const here = ISLANDS[p.location];
      if (here.services.includes('dinghy')) opts.push({ key: 'npc:boat', label: 'Boat Dealer' });
      opts.push({ key: 'back', label: 'Back to island' });
      return withMenu(p, 'travel', 'Sailing chart\nYou need a boat before you can sail. The Boat Dealer here gives out the free Dinghy.', opts);
    }
    opts.push({ key: 'back', label: 'Back to island' });
    if (!dests.length) return withMenu(p, 'travel', 'Sailing chart\nNo other islands are charted yet. Keep exploring to chart more waters.', opts);
    return withMenu(p, 'travel', `Sailing chart — about ${RULES.TRAVEL_MINUTES} min per trip. Pick a charted island to sail to.`, opts);
  }

  function statsMenu(p) {
    const rows = statRows(p).map((r) => (r.open
      ? `▸ *${r.label}*  ${r.value}`
      : `🔒 ${r.label} — _${r.reason}_`));
    const opts = [];
    if (p.statPoints > 0) {
      opts.push({ key: 'spend:melee:1', label: '+1 Melee' });
      opts.push({ key: 'spend:defense:1', label: '+1 Defense' });
      if (p.owned.cutlass) opts.push({ key: 'spend:sword:1', label: '+1 Sword' });
      if (p.statPoints >= 5) opts.push({ key: 'spend:melee:5', label: '+5 Melee' });
    }
    // Stat reset (!respec): offered only when there is something to give back.
    if (p.travel === null || p.travel === undefined) {
      const bonus = Math.floor((p.mastery?.sword ?? 0) / RULES.SWORD_MASTERY_PER_BONUS_POINT);
      const refund = (p.stats.melee - 1) + (p.stats.defense - 1) + (p.stats.sword - bonus);
      if (refund > 0 && p.beli >= RULES.RESPEC_PRICE_BELI) opts.push({ key: 'respec:confirm', label: `Reset stats $${RULES.RESPEC_PRICE_BELI}` });
    }
    opts.push({ key: 'back', label: 'Back to island' });
    const head = `📊 *Your stats*\n${p.statPoints > 0 ? `🟢 ${p.statPoints} point${p.statPoints === 1 ? '' : 's'} to spend` : 'No points to spend yet'}`;
    const hint = p.statPoints > 0 ? '\n\n_To add a set amount, type_ !spend melee 5 _(or defense, sword)._' : '';
    return withMenu(p, 'stats', `${head}\n\n${rows.join('\n')}${hint}`, opts);
  }

  function discoveryLabel(d) {
    return { quay_supply_crate: 'supply crate', diamond_chest: 'diamond chest' }[d] ?? d;
  }

  function bossRecovering(p, bossId, now) {
    const until = p.bossRespawn[bossId] ?? 0;
    return until > now ? Math.ceil((until - now) / MIN) : 0;
  }

  // Returns the list of level-up lines for a reward and applies the reward.
  // EXP boost: time left in ms, and the EXP a gain actually produces.
  function boostLeft(p, now) { return Math.max(0, (p.expBoostUntil || 0) - now); }
  function boostedXp(p, xp) { return boostLeft(p, clock()) > 0 ? xp * RULES.EXP_BOOST_MULTIPLIER : xp; }

  // Limited stock per captain per window, so boosts cannot be spammed.
  const BOOST_WINDOW = RULES.EXP_BOOST_WINDOW_MINUTES * MIN;
  const boostWindowId = (now) => Math.floor(now / BOOST_WINDOW);
  function boostStock(p, now) {
    const id = boostWindowId(now);
    const bought = p.boostWindow === id ? (p.boostBought || 0) : 0;
    return {
      left: Math.max(0, RULES.EXP_BOOST_STOCK_PER_WINDOW - bought),
      resetsIn: (id + 1) * BOOST_WINDOW - now,
    };
  }
  function recordBoostPurchase(p, now) {
    const id = boostWindowId(now);
    if (p.boostWindow !== id) { p.boostWindow = id; p.boostBought = 0; }
    p.boostBought = (p.boostBought || 0) + 1;
  }
  function fmtWait(ms) {
    const h = Math.floor(ms / 3600000);
    const m = Math.ceil((ms % 3600000) / 60000);
    return h ? `${h}h ${m}m` : `${m}m`;
  }

  function grant(p, { xp = 0, beli = 0 }) {
    const lines = [];
    if (beli) p.beli += beli;
    if (xp) {
      const r = addExp(p, boostedXp(p, xp));
      if (r.levelsGained) {
        lines.push(`⬆️ LEVEL UP! Lv ${r.from} → Lv ${r.to} (+${r.levelsGained * RULES.STAT_POINTS_PER_LEVEL} stat points)`);
        const hint = compassHint(p);
        if (hint) lines.push(hint);
      }
      if (r.capped && r.levelsGained) lines.push(`🏁 First Sea cap reached (Lv ${RULES.FIRST_SEA_LEVEL_CAP}). Check !sea.`);
    }
    return lines;
  }

  function completeQuest(p, q) {
    const lines = [];
    p.quest = null;
    p.completedQuests.push(q.id);
    p.tutorial.questsCompleted += 1;
    if (p.tutorial.questsCompleted === 1) p.tutorial.stage = 'return';
    lines.push(`🏆 Contract complete: ${q.name}\n+${q.xp} EXP · +$${q.beli}`);
    lines.push(...grant(p, { xp: q.xp, beli: q.beli }));
    lines.push(`Return to ${q.giver} on ${islandName(q.island)} for more work.`);
    return lines;
  }

  // One kill of `enemy`. Returns { lines, won }.
  // Kill EXP, halved when the enemy is far below the captain's level (low-level penalty).
  function killXp(p, enemyLevel) {
    const low = p.level - enemyLevel >= RULES.LOW_LEVEL_EXP_THRESHOLD;
    return low ? Math.floor(RULES.KILL_XP * RULES.LOW_LEVEL_EXP_FACTOR) : RULES.KILL_XP;
  }

  function resolveKill(p, enemy) {
    const lines = [];
    p.tutorial.kills += 1;
    const xp = killXp(p, enemy.level);
    lines.push(...grant(p, { xp, beli: RULES.KILL_BELI }));
    lines.unshift(`⚔️ Defeated ${enemy.name} (Lv ${enemy.level}). +${boostedXp(p, xp)} EXP${boostLeft(p, clock()) ? ' (boosted)' : ''}, +$${RULES.KILL_BELI}`);
    lines.push(...swordMastery(p));
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (q && !q.isBoss && q.enemyId === enemy.id && q.island === p.location) {
      p.quest.progress += 1;
      if (p.quest.progress >= q.count) lines.push(...completeQuest(p, q));
      else lines.push(`Quest progress: ${p.quest.progress}/${q.count} ${q.enemyName}  ${'▰'.repeat(p.quest.progress)}${'▱'.repeat(q.count - p.quest.progress)}`);
    }
    return lines;
  }

  // Sword mastery: each kill with a Cutlass adds mastery (capped). Every 50 points pays +1 Sword automatically.
  function swordMastery(p) {
    if (!p.owned.cutlass) return [];
    p.mastery = p.mastery || { sword: 0 };
    const cur = p.mastery.sword;
    if (cur >= RULES.SWORD_MASTERY_CAP) return [];
    const next = Math.min(RULES.SWORD_MASTERY_CAP, cur + RULES.SWORD_MASTERY_PER_KILL);
    p.mastery.sword = next;
    const per = RULES.SWORD_MASTERY_PER_BONUS_POINT;
    const bonus = Math.floor(next / per) - Math.floor(cur / per);
    if (bonus <= 0) return [];
    p.stats.sword += bonus;
    return [`🗡️ Sword mastery ${next}/${RULES.SWORD_MASTERY_CAP}: +${bonus} Sword, added automatically.`];
  }

  // ---------- Grind (Hunt all): one tap starts it; it runs on its own for the island's time. ----------
  function grindMinutes(islandId) {
    return RULES.GRIND_MINUTES_BY_ISLAND[islandId] ?? RULES.GRIND_MINUTES_DEFAULT;
  }

  function grindStatus(p, now) {
    const g = p.grind;
    const mins = Math.max(1, Math.ceil((g.endsAt - now) / MIN));
    return `⚔️ Grinding ${QUESTS[g.questId].enemyName} on ${islandName(g.island)}: ${g.left} left, about ${mins} min.`;
  }

  function startGrind(p, now) {
    if (p.grind) return { ok: false, lines: [grindStatus(p, now)], grinding: true };
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (!q) return { ok: false, lines: ['You have no active contract, so there is nothing to grind yet. Speak with the Quest Giver here first.'] };
    if (q.isBoss) return { ok: false, lines: [`${q.name} is a boss contract. Use the Fight button on its island.`] };
    if (q.island !== p.location) return { ok: false, lines: [`Your contract is on ${islandName(q.island)}. Sail there to grind.`] };
    const enemy = ENEMIES[q.enemyId];
    if (p.level + RULES.COMBAT_WIN_MARGIN < enemy.level) {
      return { ok: false, lines: [`💀 Defeated by ${enemy.name} (Lv ${enemy.level}). You retreat to ${ISLANDS[p.location].name}. No reward.`] };
    }
    const left = q.count - p.quest.progress;
    const total = grindMinutes(p.location) * MIN;
    p.grind = { questId: q.id, island: p.location, startedAt: now, endsAt: now + total, left, perKill: total / left };
    return {
      ok: true,
      lines: [
        `⚔️ You start grinding ${q.enemyName} on ${islandName(p.location)}.`,
        `${left} to clear, about ${Math.ceil(total / MIN)} min. It runs on its own: check back, or stop early and keep what you have won.`,
      ],
    };
  }

  // Ends the grind: pays every kill finished by now (all of them when it completed, or the ones so far when stopped).
  function settleGrind(p, now, { stop }) {
    const g = p.grind;
    if (!g) return [];
    p.grind = null;
    const enemy = ENEMIES[QUESTS[g.questId].enemyId];
    const done = stop ? Math.min(g.left, Math.floor((now - g.startedAt) / g.perKill)) : g.left;
    const lines = [];
    let kills = 0;
    for (let i = 0; i < done && p.quest && p.quest.id === g.questId; i++) {
      lines.push(...resolveKill(p, enemy));
      kills += 1;
    }
    if (stop) {
      lines.unshift(kills ? `🛑 Grind stopped after ${kills} kill${kills === 1 ? '' : 's'}.` : '🛑 Grind stopped before the first kill. No reward.');
    } else {
      lines.unshift(`✅ Grind finished: ${kills} defeated.`);
    }
    return lines;
  }

  // Hunting is tied to the active contract on this island (NPC-driven flow). One fight per call.
  // No contract means no fight and no reward: the player must accept a contract from the Quest Giver first.
  function hunt(p, bonus = 0) {
    if (p.grind) return { ok: false, lines: ['You are grinding right now. Check or stop the grind first.'] };
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (!q) return { ok: false, lines: ['You have no active contract, so there is nothing to hunt yet. Speak with the Quest Giver here first.'] };
    if (q.isBoss) return { ok: false, lines: [`${q.name} is a boss contract. Use the Fight button on its island.`] };
    if (q.island !== p.location) return { ok: false, lines: [`Your contract is on ${islandName(q.island)}. Sail there to hunt.`] };
    const enemy = ENEMIES[q.enemyId];
    if (p.level + RULES.COMBAT_WIN_MARGIN + bonus < enemy.level) {
      return { ok: false, lines: [`💀 Defeated by ${enemy.name} (Lv ${enemy.level}). You retreat to ${ISLANDS[p.location].name}. No reward.`] };
    }
    return { ok: true, lines: resolveKill(p, enemy) };
  }

  // Buttons for an active contract: fight it, return to the giver, or go back to the island.
  function contractOpts(p) {
    const q = QUESTS[p.quest.id];
    const opts = [];
    if (q.isBoss) opts.push({ key: `boss:${q.enemyId}`, label: `Fight ${q.enemyName}` });
    else if (q.island === p.location) { opts.push({ key: 'hunt:1', label: `Hunt (${p.quest.progress}/${q.count})` }); const all = huntAllOption(p); if (all) opts.push(all); }
    opts.push(...fruitMoveOpts(p));
    if (questGiverOf(ISLANDS[p.location])) opts.push({ key: 'npc:quest', label: 'Quest Giver' });
    opts.push({ key: 'back', label: 'My island' });
    return opts;
  }

  function acceptQuest(p, qid, now) {
    const q = QUESTS[qid];
    if (!q) return 'Unknown quest.';
    if (q.island !== p.location) return `${q.giver} is on ${islandName(q.island)}, not here.`;
    if (p.level < q.level) return `Requires Level ${q.level} (you are Level ${p.level}).`;
    if (q.isBoss) {
      const wait = bossRecovering(p, q.enemyId, now);
      if (wait) return `${BOSSES[q.enemyId].name} is recovering. Available again in ${wait} min.`;
    }
    const replaced = p.quest && p.quest.id !== qid ? ` (replaces ${QUESTS[p.quest.id].name})` : '';
    p.quest = { id: qid, progress: 0 };
    if (p.tutorial.stage === 'arrive' || p.tutorial.stage === 'inspect') {
      p.tutorial.stage = 'hunt';
      p.tutorial.acceptedFirst = true;
    }
    return `“Then get to it.” — ${q.giver}\n\n✅ Contract accepted: ${q.name}${replaced}\nObjective: ${q.isBoss ? `Defeat ${q.enemyName}` : `Defeat ${q.count}× ${q.enemyName}`} on ${islandName(q.island)}\nReward: ${q.xp} EXP · $${q.beli}, paid on the final kill.`;
  }

  function challengeBoss(p, bossId, now, { gate = false } = {}) {
    const b = BOSSES[bossId];
    if (b.island !== p.location) return `${b.name} is not on this island.`;
    if (!gate) {
      const wait = bossRecovering(p, bossId, now);
      if (wait) return `${b.name} is recovering. Available again in ${wait} min.`;
    }
    if (p.level + RULES.COMBAT_WIN_MARGIN < b.level) {
      return `💀 Defeated by ${b.name} (Lv ${b.level}). You retreat. No reward.`;
    }
    const out = [`⚔️ Defeated ${b.name} (Lv ${b.level}).`];
    if (gate) {
      p.seaGate.gateBossDefeated = true;
      out.push('The sealed door is open. Return to the Crossroads Hub and sail with the Experienced Captain.');
    } else {
      p.bossRespawn[bossId] = now + RULES.BOSS_RESPAWN_MINUTES * MIN;
    }
    out.push(...swordMastery(p));
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (q && q.isBoss && q.enemyId === bossId && q.island === p.location) {
      out.push(...completeQuest(p, q));
    } else {
      out.push(...grant(p, { xp: killXp(p, b.level), beli: RULES.KILL_BELI }));
    }
    return out.join('\n');
  }

  function unlockSea2(p) {
    p.unlockedSeas.push(2);
    p.seaGate.captainUnlocked = true;
  }

  // ---------- registration ----------
  // One cohesive onboarding message: combined side-by-side faction card above, welcome and choice
  // below, with two real tappable buttons in the WhatsApp adapter. Text replies still work.
  function startRegistration(senderId) {
    state.pending[senderId] = { step: 'faction' };
    return [reply(FACTION_WELCOME, {
      factionCard: true,
      buttons: [
        { id: 'faction:pirate', text: 'Choose Pirates' },
        { id: 'faction:marine', text: 'Choose Marines' },
      ],
    })];
  }

  // Button taps can carry a 1-based index as `id` on some WhatsApp clients. Resolve the visible
  // button label/id explicitly and NEVER treat a button's numeric id as a typed "1"/"2" reply.
  function factionFromButton(button) {
    if (!button) return null;
    const label = String(button.text || '').trim().toLowerCase();
    const id = String(button.id || '').trim().toLowerCase();
    if (label === 'choose pirates' || id === 'faction:pirate') return 'pirate';
    if (label === 'choose marines' || id === 'faction:marine') return 'marine';
    if (/\bpirates?\b/.test(label) && !/\bmarines?\b/.test(label)) return 'pirate';
    if (/\bmarines?\b/.test(label) && !/\bpirates?\b/.test(label)) return 'marine';
    return null;
  }

  function factionFromText(text) {
    const t = text.trim().toLowerCase();
    if (['1', 'pirate', 'pirates', 'choose pirates', 'faction:pirate'].includes(t)) return 'pirate';
    if (['2', 'marine', 'marines', 'choose marines', 'faction:marine'].includes(t)) return 'marine';
    return null;
  }

  function registrationReply(senderId, text, button) {
    const pend = state.pending[senderId];
    if (pend.step === 'faction') {
      const faction = button ? factionFromButton(button) : factionFromText(text);
      if (!faction) return [reply(button ? 'Tap Choose Pirates or Choose Marines.' : 'Reply 1 for Pirates or 2 for Marines.')];
      pend.step = 'name';
      pend.faction = faction;
      return [reply(`${FACTION_INTRO[faction].icon} *The ${FACTION_LABEL[faction]} welcome you.*\n\nEvery legend needs a name. What shall the seas call you? Send your captain name (${RULES.NAME_MIN}–${RULES.NAME_MAX} letters or numbers).`)];
    }
    // step === 'name'
    const name = text.trim();
    if (nameIsBlocked(name)) {
      return [reply('That name is not allowed on the seas. Choose another captain name.')];
    }
    if (name.length < RULES.NAME_MIN || name.length > RULES.NAME_MAX || !NAME_RE.test(name)) {
      return [reply(`That name won't fit on a ship's bow. Use ${RULES.NAME_MIN}–${RULES.NAME_MAX} letters or numbers.`)];
    }
    if (state.names[name.toLowerCase()]) return [reply('Another captain already sails under that name. Choose another.')];
    const now = clock();
    const p = createPlayer({ id: senderId, name, faction: pend.faction, now });
    state.players[senderId] = p;
    state.names[name.toLowerCase()] = senderId;
    delete state.pending[senderId];
    const tag = '@' + (curPushName || name);
    return [
      reply(`🌊 ${tag} has joined the ${FACTION_LABEL[p.faction]} as *${name}*. Welcome aboard, captain! Your first steps are in your private chat.`, { mentions: [senderId] }),
      dm(senderId, welcomeText(p)),
      dm(senderId, inviteText(p, 1)),
      ...joinedBeforeRegistration(p),
    ];
  }

  // Guided first message: identity, place, people, and one clear next step. No command dump.
  // Private welcome: who you are, where you start, what comes next. The invitation is its own message.
  function welcomeText(p) {
    const starter = ISLANDS[p.location];
    const fi = FACTION_INTRO[p.faction];
    return [
      `${fi.icon} *Welcome to Grand Seas, ${p.name}!*`,
      fi.line,
      '',
      'Your adventure begins in the *First Sea*. Your starting port:',
      `📍 *${starter.name}* · Lv ${starter.band[0]}–${starter.band[1]}`,
      `_${starter.blurb || ''}_`,
      '',
      '*Next step:* join the First Sea group with the invitation below. Your guide begins there.',
      'Type !island at any time to see where you are.',
    ].join('\n');
  }

  function inviteText(p, sea) {
    const inv = inviteFor(p, sea, cfg);
    if (inv.missing) return `🔑 The gate to the ${inv.name} is still being prepared. Your invitation will arrive here once it opens.`;
    return `🔑 *Your invitation to the ${inv.name}*\nJoin the group to begin your guided tour:\n${inv.link}\n\nAlready in the group? Send !tutorial here to start the tour.`;
  }

  // ---------- First Sea join and the guided tour ----------
  // Joining the First Sea group (SEA1_GROUP_JID) starts the tour once. A repeat join, a rejoin
  // or a restart never restarts it: p.tour.started is saved with the player.
  const TOUR_LAST = 8;

  function seaJoinIds(participant) {
    const ids = [];
    if (participant && typeof participant === 'object') {
      if (participant.phoneNumber) ids.push(String(participant.phoneNumber));
      if (participant.id) ids.push(String(participant.id));
    } else if (participant) ids.push(String(participant));
    return ids;
  }

  function handleGroupUpdate(update) {
    const sea1 = seaJid();
    if (!sea1 || !update || update.id !== sea1 || update.action !== 'add') return [];
    if (!state.seaJoins) state.seaJoins = {};
    const outs = [];
    for (const part of update.participants || []) {
      const ids = seaJoinIds(part);
      const p = ids.map((id) => state.players[id]).find(Boolean);
      if (p) {
        outs.push(...startTour(p, { announce: true, where: 'sea1' }));
      } else {
        // Joined before registering: remember it so the tour starts right after registration.
        for (const id of ids) state.seaJoins[id] = true;
      }
    }
    if (outs.length || Object.keys(state.seaJoins).length) save();
    return outs;
  }

  function joinedBeforeRegistration(p) {
    if (!state.seaJoins || !state.seaJoins[p.id]) return [];
    delete state.seaJoins[p.id];
    return startTour(p, { announce: true, where: 'sea1' });
  }

  // Tags use the captain's WhatsApp display name (what WhatsApp shows them as), falling back to the captain name.
  function mentionTag(p) {
    return '@' + (p.waName || p.name);
  }

  function startTour(p, { announce = false, where = 'dm' } = {}) {
    if (p.tour && p.tour.started) return [];
    p.tour = { started: true, step: 0, done: false, where: where === 'sea1' && seaJid() ? 'sea1' : 'dm' };
    const outs = [];
    if (announce && seaJid()) {
      outs.push({
        channel: 'sea1', to: seaJid(), mentions: [p.id],
        text: `🌊 ${mentionTag(p)} — ${p.name} has arrived in the First Sea!\n${FACTION_INTRO[p.faction].icon} ${FACTION_LABEL[p.faction]} captain. Check your private chat for your guide.`,
      });
    }
    outs.push(tourDm(p, 0));
    return outs;
  }

  function tourLines(p, i) {
    const isl = ISLANDS[p.location];
    const giver = questGiverOf(isl);
    const fi = FACTION_INTRO[p.faction];
    const people = [];
    if (giver) people.push(`• ${giver} — contracts to hunt for`);
    if (isl.services.includes('sword')) people.push('• Sword Dealer — blades and weapons');
    if (isl.services.includes('dinghy')) people.push('• Boat Dealer — your Dinghy and sailing');
    if (isl.services.includes('fruit')) people.push('• Fruit Dealer — fruits, one at a time');
    switch (i) {
      case 0: return `⚓ Welcome to the First Sea, ${p.name}!\nThis is where your voyage begins. Take the tour one step at a time.`;
      case 1: return `${fi.icon} ${fi.line}`;
      case 2: return `📍 You stand at ${isl.name}, your starting port.\n${isl.blurb || ''}`.trimEnd();
      case 3: return `Around ${isl.name} you will find:\n${people.join('\n')}`;
      case 4: return `Quests come from the Quest Giver. Open a contract to read the objective and reward, then accept it. Accepted quests finish automatically on the last kill.`;
      case 5: return `Once a contract is active, the island shows a Hunt button. Every fight updates your kills and quest progress here.`;
      case 6: return `Tap My profile for your captain card, and My stats to spend points as you level up.`;
      case 7: return `🧭 The compass suggests the next island for your level.\nThe sailing chart and sea map show the islands you have charted. You chart more by sailing.`;
      default: return `That is the basics, ${p.name}. Your island is waiting. Open it to begin.`;
    }
  }

  // Tour steps go to the First Sea group when the tour started there (joined or !tutorial in the group),
  // otherwise to the captain's private chat. The choice is saved on the player so button taps keep the same route.
  function tourDm(p, i) {
    const buttons = i >= TOUR_LAST
      ? [{ id: 'tour:done', text: 'Open my island' }]
      : [{ id: 'tour:next', text: 'Next' }];
    const text = `🎓 *Tour ${i + 1}/${TOUR_LAST + 1}*\n\n${tourLines(p, i)}`;
    if (p.tour && p.tour.where === 'sea1' && seaJid()) {
      return { channel: 'sea1', to: seaJid(), mentions: [p.id], text: `${mentionTag(p)}\n${text}`, buttons };
    }
    return dm(p.id, text, { buttons });
  }

  // Button taps from the tour: tour:next advances one step, tour:done opens the island.
  function tourButton(p, id, now) {
    if (!p.tour || !p.tour.started) return startTour(p, { announce: false });
    if (id === 'tour:next') {
      p.tour.step = Math.min(p.tour.step + 1, TOUR_LAST);
      return [tourDm(p, p.tour.step)];
    }
    p.tour.done = true;
    return [islandOut(p)];
  }

  // Island screen with its artwork (assets/islands/<island>.png|jpg|jpeg; text-only if missing).
  function islandOut(p) {
    return dm(p.id, islandMenu(p), { image: `islands/${p.location}` });
  }

  // ---------- commands ----------
  // Progressive guidance: one current objective and what to do next, never a command checklist.
  function tutorialText(p) {
    const t = p.tutorial || {};
    const stage = t.stage || (t.questsCompleted >= 1 ? 'next' : p.quest ? 'hunt' : 'arrive');
    const isl = ISLANDS[p.location];
    const giver = questGiverOf(isl);
    let objective;
    switch (stage) {
      case 'arrive':
        objective = `Speak with ${giver || 'the Quest Giver'} on ${isl.name} and inspect a contract.`;
        break;
      case 'inspect':
        objective = 'Review the objective and reward, then choose Accept or Decline.';
        break;
      case 'hunt':
        if (p.quest) {
          const q = QUESTS[p.quest.id];
          objective = q.isBoss
            ? `Defeat ${q.enemyName} on ${islandName(q.island)}.`
            : `Hunt ${Math.max(0, q.count - p.quest.progress)} more ${q.enemyName} on ${islandName(q.island)} (${p.quest.progress}/${q.count}).`;
        } else objective = `Speak with ${giver || 'the Quest Giver'} for a contract.`;
        break;
      case 'return':
        objective = 'Your contract completed automatically. Visit the Quest Giver for your next one.';
        break;
      default:
        objective = t.travelled
          ? 'Take on new contracts and explore the waters you have charted.'
          : 'Visit the Boat Dealer for a free Dinghy, then sail to a charted island.';
    }
    return [`Current objective: ${objective}`, `Contracts completed: ${t.questsCompleted ?? 0} · Enemies defeated: ${t.kills ?? 0}`].join('\n');
  }

  function compassText(p) {
    const t = compassTarget(p);
    if (!t) return 'Your compass has no suitable island yet. Keep sailing to explore.';
    if (!t.charted) return '🧭 Your next suitable island is not on your chart yet. Sail to a neighbouring island to chart it.';
    const isl = ISLANDS[t.id];
    const band = `Lv ${isl.band[0]}–${isl.band[1]}`;
    if (t.id === p.location) return `🧭 ${isl.name} suits your level (${band}). Speak with the Quest Giver here.`;
    return `🧭 Next suitable island: ${isl.name} (${band}). Sail there from the Boat Dealer.`;
  }

  // One line for the compass, used in level-up messages.
  function compassHint(p) {
    const t = compassTarget(p);
    if (!t) return null;
    // Only say something when the next island changes, not on every level-up.
    const key = t.charted ? `c:${t.id}` : `u:${compassIsland(p)}`;
    if (p.compassSeen === key) return null;
    p.compassSeen = key;
    if (!t.charted) return '🧭 Compass: your next suitable island is not on your chart yet. Sail to a neighbouring island to chart it.';
    const isl = ISLANDS[t.id];
    return `🧭 Compass: ${isl.name} suits your level (Lv ${isl.band[0]}–${isl.band[1]}).`;
  }

  // !quest: the contract status plus the next step as buttons (only buttons this screen can use).
  function questNav(p) {
    const opts = [];
    const isl = ISLANDS[p.location];
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (q && q.island === p.location && !q.isBoss) { opts.push({ key: 'hunt:1', label: 'Hunt' }); const all = huntAllOption(p); if (all) opts.push(all); }
    if (questGiverOf(isl)) opts.push({ key: 'npc:quest', label: 'Quest Giver' });
    opts.push({ key: 'back', label: 'My island' });
    return withMenu(p, 'quest', questStatus(p), opts);
  }

  // Help is a short guide with buttons, not a wall of commands.
  function helpMenu(p) {
    const header = [
      "🧭 Grand Seas — captain's guide",
      '',
      'Tap a button, or type a command:',
      '📍 !island — your island, its people and actions',
      '⚔️ !quest — your contract · !hunt — fight for it',
      '👤 !profile — your captain card · !stats — stat points',
      '🔁 !respec — reset your stats for a Beli fee',
      '🍈 !fruit — your fruit and its moves',
      '⛵ !map — charted waters · !travel — sail · !compass — next island',
      '🎓 !tutorial — replay the guided tour',
    ].join('\n');
    return withMenu(p, 'help', header, [
      { key: 'back', label: 'My island' },
      { key: 'quest', label: 'My quest' },
      { key: 'stats', label: 'My stats' },
      { key: 'travel', label: 'Sailing' },
      { key: 'map', label: 'Map' },
    ]);
  }

  function menuAction(p, key, now) {
    const [kind, arg, extra] = key.split(':');
    const out = [];
    const isl = ISLANDS[p.location];
    switch (kind) {
      case 'back': out.push(islandMenu(p)); break;
      case 'giver': out.push(questGiverMenu(p, { all: arg === 'all' })); break;
      case 'npc': out.push(npcMenu(p, arg, extra)); break;
      case 'inspect':
        if (p.tutorial.stage === 'arrive') p.tutorial.stage = 'inspect';
        out.push(questDetailMenu(p, arg));
        break;
      case 'board': out.push(questGiverMenu(p)); break; // compatibility alias
      case 'accept': {
        const msg = acceptQuest(p, arg, now);
        if (p.quest && p.quest.id === arg) out.push(withMenu(p, 'quest', msg, contractOpts(p)));
        else { out.push(msg); out.push(questGiverMenu(p)); }
        break;
      }
      case 'decline': out.push('“Maybe another time, captain.”', questGiverMenu(p)); break;
      case 'abandon': {
        if (!p.quest) out.push('You have no active contract.');
        else { const name = QUESTS[p.quest.id].name; p.quest = null; out.push(`Gave up: ${name}.`); }
        break;
      }
      case 'hunt': {
        if (arg === 'all' && huntAllOption(p)) {
          const g = startGrind(p, now);
          out.push(g.lines.join('\n'));
          out.push(g.ok ? withMenu(p, 'grind', grindStatus(p, now), [{ key: 'grind:check', label: 'Check grind' }, { key: 'grind:stop', label: 'Stop grind' }]) : huntFollowUp(p));
          break;
        }
        if (p.grind) { out.push(grindStatus(p, now)); break; }
        const all = false;
        const rounds = all ? QUESTS[p.quest.id].count - p.quest.progress : 1;
        const logs = [];
        let r = { ok: false, lines: [] };
        for (let i = 0; i < rounds && p.quest; i++) {
          r = hunt(p);
          logs.push(...r.lines);
          if (!r.ok) break;
        }
        out.push(logs.join('\n'));
        if (r.ok) out.push(huntFollowUp(p));
        else if (!p.quest) out.push(questGiverMenu(p));
        break;
      }
      case 'grind': {
        if (!p.grind) { out.push(huntFollowUp(p)); break; }
        if (arg === 'stop') { out.push(settleGrind(p, now, { stop: true }).join('\n')); out.push(huntFollowUp(p)); break; }
        if (now >= p.grind.endsAt) { out.push(settleGrind(p, now, { stop: false }).join('\n')); out.push(huntFollowUp(p)); break; }
        out.push(withMenu(p, 'grind', grindStatus(p, now), [{ key: 'grind:check', label: 'Check grind' }, { key: 'grind:stop', label: 'Stop grind' }]));
        break;
      }
      case 'boss': out.push(challengeBoss(p, arg, now)); break;
      case 'shop':
        if (arg === 'cutlass') {
          if (!isl.services.includes('sword')) out.push('No Sword Dealer here.');
          else if (p.owned.cutlass) out.push('You already own a Cutlass.');
          else if (p.beli < RULES.CUTLASS_PRICE) out.push(`A Cutlass costs $${RULES.CUTLASS_PRICE}. You have $${p.beli}.`);
          else { p.beli -= RULES.CUTLASS_PRICE; p.owned.cutlass = true; p.tutorial.shopped = true; out.push(`✅ You bought a Cutlass for $${RULES.CUTLASS_PRICE}. Your Sword stat is open.`); out.push(npcMenu(p, 'sword', 'browse')); }
        } else if (arg === 'boost') {
          const minutes = Number(extra);
          const opt = RULES.EXP_BOOST_OPTIONS.find((o) => o.minutes === minutes);
          if (!isl.services.includes('sword')) out.push('No Sword Dealer here.');
          else if (!opt) out.push('That boost is not sold here.');
          else if (boostStock(p, now).left <= 0) out.push(`Sold out for you. Boosts restock in ${fmtWait(boostStock(p, now).resetsIn)}.`);
          else if (p.beli < opt.price) out.push(`A ${minutes}-minute EXP boost costs $${opt.price}. You have $${p.beli}.`);
          else {
            p.beli -= opt.price;
            recordBoostPurchase(p, now);
            p.expBoostUntil = Math.max(now, p.expBoostUntil || 0) + minutes * MIN;
            const total = Math.ceil(boostLeft(p, now) / MIN);
            out.push(`✅ EXP boost bought: ×${RULES.EXP_BOOST_MULTIPLIER} EXP, ${minutes} min for $${opt.price}. ${total} min left in total.`);
            out.push(npcMenu(p, 'sword', 'browse'));
          }
        } else if (arg === 'fruit') {
          if (!isl.services.includes('fruit')) out.push('No Fruit Dealer here.');
          else {
            const r = buyFruit(p, extra);
            if (!r.ok) out.push(r.reason);
            else { p.tutorial.shopped = true; out.push(`✅ You ate the ${r.fruit.name}. Its moves unlock as your mastery grows.`); out.push(npcMenu(p, 'fruit', 'browse')); }
          }
        } else if (arg === 'sloop') {
          const price = RULES.SLOOP_PRICE[p.faction];
          if (!isl.services.includes('dinghy')) out.push('No Boat Dealer here.');
          else if (p.owned.sloop) out.push('You already own a Sloop.');
          else if (p.beli < price) out.push(`A Sloop costs $${price}. You have $${p.beli}.`);
          else { p.beli -= price; p.owned.sloop = true; p.tutorial.shopped = true; out.push(`✅ You bought a Sloop for $${price}.`); out.push(npcMenu(p, 'boat', 'browse')); }
        } else if (arg === 'dinghy') {
          if (!isl.services.includes('dinghy')) out.push('No Boat Dealer here.');
          else if (p.owned.dinghy) out.push('You already have a Dinghy.');
          else {
            // The Dinghy charts Crossroads Hub only. It must not chart the neighbours of where you stand (that let captains sail to islands they have not reached).
            p.owned.dinghy = true; p.tutorial.shopped = true;
            const known = knownDestinations(p);
            if (!known.includes('middle_town')) known.push('middle_town');
            out.push('✅ Your free Dinghy is ready. Crossroads Hub is now on your chart.');
            out.push(npcMenu(p, 'boat', 'browse'));
          }
        }
        break;
      case 'fruit': if (arg === 'use') out.push(...fruitUse(p, extra, now)); break;
      case 'explore':
        if (!isl.discoveries.includes(arg)) out.push('Nothing to explore here.');
        else if (p.discoveries.includes(arg)) out.push('Already explored.');
        else { p.discoveries.push(arg); out.push(`You found the ${discoveryLabel(arg)}.`); }
        break;
      case 'travel': out.push(travelMenu(p)); break;
      case 'go': {
        const r = canTravel(p, arg);
        if (!r.ok) out.push(r.reason);
        else { const s = startTravel(p, arg, now); out.push(`⛵ Sailing to ${islandName(arg)}. Arrival in ${RULES.TRAVEL_MINUTES} min.`); }
        break;
      }
      case 'gate': out.push(gateAction(p, arg, now)); break;
      case 'stats': out.push(statsMenu(p)); break;
      case 'respec': out.push(respec(p, arg === 'confirm')); out.push(statsMenu(p)); break;
      case 'spend': out.push(spend(p, arg, Number(extra ?? 1))); break;
      case 'profile': out.push(profileOut(p, ownProfileLines(p, now).join('\n'))); break;
      case 'map': out.push(withMenu(p, 'map', mapLines(p).join('\n'), [{ key: 'travel', label: 'Sailing' }, { key: 'back', label: 'My island' }])); break;
      case 'quest': out.push(questStatus(p)); break;
      default: out.push('That option is not available.');
    }
    return out;
  }

  function gateAction(p, arg, now) {
    if (arg === 'detective') {
      if (p.location !== 'prison') return 'The Military Detective is at Stonegate Keep.';
      p.keyOwned = true;
      return '🗝️ The Military Detective hands you a key. The brown door in Frostmere is open to you now.';
    }
    if (arg === 'cave') {
      if (p.location !== 'frozen_village') return 'The sealed cave is in Frostmere.';
      if (!p.keyOwned) return 'The brown door is locked. You need the key from the Military Detective.';
      return challengeBoss(p, 'frost_admiral', now, { gate: true });
    }
    if (arg === 'captain') {
      if (p.location !== 'middle_town') return 'The Experienced Captain is at the Crossroads Hub.';
      if (p.level < RULES.FIRST_SEA_LEVEL_CAP) return `The Captain sails only for Level ${RULES.FIRST_SEA_LEVEL_CAP} captains (you are Level ${p.level}).`;
      if (!p.seaGate.gateBossDefeated) return 'The Captain won\'t sail until the cave guardian is beaten.';
      if (p.unlockedSeas.includes(2)) return 'You have already unlocked Sea 2.';
      unlockSea2(p);
      return { unlock: true };
    }
    return 'Unknown gate step.';
  }

  function questStatus(p) {
    if (!p.quest) return 'No active quest. Speak with your Quest Giver on this island.';
    const q = QUESTS[p.quest.id];
    const prog = q.isBoss ? `Boss: ${q.enemyName}` : `${p.quest.progress}/${q.count} ${q.enemyName}`;
    return `Active quest: ${q.name} — ${prog} · ${islandName(q.island)} · reward ${q.xp} EXP, $${q.beli}`;
  }

  function spend(p, stat, n) {
    if (!['melee', 'defense', 'sword'].includes(stat)) {
      if (stat === 'gun') return '🔒 Gun is locked for now.';
      if (stat === 'blox' || stat === 'fruit' || stat === 'blox_fruit') return '🔒 Fruits are not in this version yet.';
      return 'Use: !spend melee|defense|sword <n>';
    }
    if (stat === 'sword' && !p.owned.cutlass) return '🔒 Sword opens when you buy a Cutlass.';
    if (!Number.isInteger(n) || n < 1) return 'Points must be a whole number of at least 1.';
    if (n > p.statPoints) {
      return p.statPoints > 0
        ? `Not enough points: you have ${p.statPoints}. Type !spend ${stat} ${p.statPoints} to use them all.`
        : 'You have no stat points yet. Points come from leveling up.';
    }
    p.stats[stat] += n;
    p.statPoints -= n;
    p.tutorial.statSpent += 1;
    return `Spent ${n} on ${stat}. Stat points left: ${p.statPoints}. Energy ${maxEnergy(p)} · HP ${maxHp(p)}.`;
  }

  // Stat reset: allocated Melee/Defense/Sword points go back to the pool. Sword mastery bonus points stay.
  function respec(p, confirm) {
    if (p.travel) return '⛵ You cannot reset your stats while sailing.';
    const price = RULES.RESPEC_PRICE_BELI;
    const bonus = Math.floor((p.mastery?.sword ?? 0) / RULES.SWORD_MASTERY_PER_BONUS_POINT);
    const refund = (p.stats.melee - 1) + (p.stats.defense - 1) + (p.stats.sword - bonus);
    if (refund <= 0) return 'You have no allocated points to reset.';
    if (p.beli < price) return `A stat reset costs $${price}. You have $${p.beli}.`;
    if (!confirm) return `Reset all allocated stats? You get ${refund} points back for $${price}.\nSword mastery bonus points stay.\nType !respec confirm to do it.`;
    p.beli -= price;
    p.stats.melee = 1;
    p.stats.defense = 1;
    p.stats.sword = bonus;
    p.statPoints += refund;
    return `✅ Stats reset. ${refund} points back in your pool (-$${price}). Spend them with !stats.`;
  }

  function seaText(p) {
    const lines = ['⛵ Sea gate:', ...seaGateStatus(p).map((s) => `${s.done ? '✅' : '◻️'} ${s.step}. ${s.label}`)];
    lines.push(p.unlockedSeas.includes(2) ? 'Sea 2 is unlocked. Check your private chat for its invitation.' : 'Sea 2 stays locked until all steps are done.');
    return lines.join('\n');
  }

  // Resolve travel for the sender and for everyone else before handling input.
  function travelNotices(now) {
    const out = [];
    for (const p of Object.values(state.players)) {
      const n = resolveTravel(p, now);
      if (n) out.push(dm(p.id, `🏝️ You arrived at ${islandName(n.arrivedAt)}.\n\n${islandMenu(p)}`, { image: `islands/${p.location}` }));
      if (p.grind && now >= p.grind.endsAt) {
        const lines = settleGrind(p, now, { stop: false });
        out.push(dm(p.id, `${lines.join('\n')}\n\n${huntFollowUp(p)}`));
      }
    }
    return out;
  }

  // A menu button tap (id "menu:<key>") or a typed number (fallback) both choose an option.
  function handleRegistered(p, text, channel, now, button = null) {
    const t = text.trim();
    if (button && typeof button.id === 'string' && button.id.startsWith('tour:')) {
      return tourButton(p, button.id, now);
    }
    if (button && typeof button.id === 'string' && button.id.startsWith('menu:')) {
      if (!p.menu) return [dm(p.id, islandMenu(p))];
      const key = button.id.slice(5);
      const current = p.menu.options.some((o) => o.key === key);
      if (!current && key !== 'back' && !islandOptionKeys(p).includes(key)) return [dm(p.id, `That menu has changed.\n\n${islandMenu(p)}`)];
      return chooseOption(p, key, now);
    }
    if (!t.startsWith('!') && /^\d+$/.test(t)) {
      if (!p.menu) return [dm(p.id, 'No open menu. Type !island to see your options.')];
      const idx = Number(t) - 1;
      const opt = p.menu.options[idx];
      if (!opt) return [dm(p.id, `Pick an option from 1 to ${p.menu.options.length}.`)];
      return chooseOption(p, opt.key, now);
    }
    return handleCommand(p, t, channel, now);
  }

  function chooseOption(p, key, now) {
      p.menu = null;
      const results = menuAction(p, key, now);
      const outs = [];
      for (const r of results) {
        if (r && typeof r === 'object' && r.unlock) {
          outs.push(dm(p.id, `🌊 Sea 2 unlocked! Welcome to the Second Sea.`));
          outs.push(dm(p.id, inviteText(p, 2)));
        } else if (typeof r === 'string') {
          outs.push(dm(p.id, r));
        }
      }
      // Keep the player in a usable menu: if the action did not open a sub-menu, show the island menu again.
      if (!p.menu && p.location) outs.push(dm(p.id, islandMenu(p)));
      return outs.length ? outs : [dm(p.id, 'Done.')];
  }

  function handleCommand(p, t, channel, now) {
    if (!t.startsWith('!')) return [dm(p.id, 'Tap a button below, or type !help to see what you can do.')];
    const [cmd, ...rest] = t.split(/\s+/);
    const arg = rest.join(' ');
    switch (cmd.toLowerCase()) {
      case '!help': return [dm(p.id, helpMenu(p))];
      case '!island': case '!here': return [islandOut(p)];
      case '!map': return [dm(p.id, withMenu(p, 'map', mapLines(p).join('\n'), [{ key: 'travel', label: 'Sailing' }, { key: 'back', label: 'My island' }]))];
      case '!quest': return [dm(p.id, questNav(p))];
      case '!abandon': {
        if (!p.quest) return [dm(p.id, 'You have no active quest.')];
        const name = QUESTS[p.quest.id].name; p.quest = null;
        return [dm(p.id, `Abandoned: ${name}.`)];
      }
      case '!hunt': {
        if (arg) return [dm(p.id, 'Hunting is one fight at a time. Type !hunt, or tap Hunt on your contract screen.')];
        const r = hunt(p);
        if (!r.ok) return [dm(p.id, p.quest ? r.lines.join('\n') : 'You have no active contract yet. Accept one from the Quest Giver first.\n\n' + questGiverMenu(p))];
        return [dm(p.id, r.lines.join('\n') + '\n\n' + huntFollowUp(p))];
      }
      case '!fruit': return [dm(p.id, fruitStatus(p))];
      case '!stats': return [dm(p.id, statsMenu(p))];
      case '!respec': return [dm(p.id, respec(p, arg.trim().toLowerCase() === 'confirm'))];
      case '!spend': {
        const [stat, num] = rest;
        return [dm(p.id, spend(p, (stat ?? '').toLowerCase(), Number(num ?? 1)))];
      }
      case '!compass': return [dm(p.id, withMenu(p, 'compass', compassText(p), [{ key: 'travel', label: 'Sailing' }, { key: 'back', label: 'My island' }]))];
      case '!travel': case '!sail': return [dm(p.id, travelMenu(p))];
      case '!sea': return [dm(p.id, withMenu(p, 'sea', seaText(p), [{ key: 'back', label: 'My island' }]))];
      case '!tutorial': {
        if (!p.tour || !p.tour.started) return startTour(p, { announce: false, where: channel === 'sea1' ? 'sea1' : 'dm' });
        if (p.tour.done) return [dm(p.id, 'You have finished the tour. Type !island to play.')];
        return [tourDm(p, p.tour.step)];
      }
      case '!profile': return [profileOut(p, withMenu(p, 'profile', ownProfileLines(p, clock()).join('\n'), [{ key: 'stats', label: 'My stats' }, { key: 'back', label: 'My island' }]))];
      case '!setpic': return [dm(p.id, 'To set your profile picture: send a photo in this private chat with the caption !setpic. JPG or PNG, any picture you like.')];
      case '!start': return [dm(p.id, 'You already have a captain. Type !profile.')];
      case '!home': return [dm(p.id, withMenu(p, 'home', 'There is no Home Point in the First Sea.', [{ key: 'back', label: 'My island' }]))];
      default: return [dm(p.id, `I don't know ${cmd} yet. Type !help to see what you can do.`)];
    }
  }

  // ---------- owner settings: !set ----------
  // !set              shows which settings are set (values are never shown)
  // !set <key> <value> saves a setting to config.json (persistent). Host env values still take priority.
  function ownerSet(senderId, arg) {
    const [key, ...rest] = arg.split(/\s+/);
    if (!key) {
      const rows = Object.keys(SETTINGS).map((k) => {
        const found = cfg.get(k);
        return `${SETTINGS[k].label}: ${found ? 'set (' + (found.source === 'env' ? 'host setting' : 'saved') + ')' : 'NOT SET'}\n   !set ${k} <value>`;
      });
      return dm(senderId, ['⚙️ Owner settings', '', ...rows].join('\n'));
    }
    const value = rest.join(' ').trim();
    if (!SETTINGS[key]) return dm(senderId, `Unknown setting "${key}". Known: ${Object.keys(SETTINGS).join(', ')}.`);
    if (!value) return dm(senderId, `Send !set ${key} <value>. The value is not echoed back.`);
    const r = cfg.set(key, value);
    if (!r.ok) return dm(senderId, r.error);
    const note = r.overriddenBy ? `\nNote: ${r.overriddenBy} is set on the host and takes priority over this value.` : '';
    return dm(senderId, `Saved ${SETTINGS[key].label}. It persists across restarts.${note}`);
  }

  // ---------- owner-only data wipe ----------
  function ownerWipe(senderId, arg) {
    const target = arg.trim().toLowerCase();
    if (target === 'all') {
      const count = Object.keys(state.players).length;
      state.players = {};
      state.pending = {};
      state.names = {};
      return [dm(senderId, `Owner wipe: deleted all ${count} captain(s) and pending registrations. Type !start in the General Group to register again.`)];
    }
    let id = senderId;
    let label = null;
    if (target) {
      id = state.names[target] || null;
      if (!id) return [dm(senderId, `No captain named "${arg.trim()}".`)];
      label = state.players[id] ? state.players[id].name : target;
    }
    if (!state.players[id] && !state.pending[id]) {
      return [dm(senderId, 'No captain data to delete for you. Type !start in the General Group to register.')];
    }
    if (!label) label = state.players[id] ? `captain ${state.players[id].name}` : 'your pending registration';
    delete state.players[id];
    delete state.pending[id];
    for (const [name, owner] of Object.entries(state.names)) if (owner === id) delete state.names[name];
    return [dm(senderId, `Deleted ${label}. You can now type !start in the General Group to register again.`)];
  }

  // ---------- entry point ----------
  let curPushName = '';
  function cleanPushName(v) {
    return String(v || '').replace(/[\u0000-\u001f\u007f@]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  function handle(args) {
    curPushName = cleanPushName(args.pushName);
    const p = playerOf(args.senderId);
    if (p && curPushName) p.waName = curPushName;
    return attachMenus(handleInner(args), args.channel === 'sea1');
  }

  function handleInner({ channel, senderId, text, button = null, isGroup = false }) {
    const now = clock();
    const outs = travelNotices(now);
    const t = (text ?? '').trim();
    const p = playerOf(senderId);

    // First Sea group: only the guided tour (its buttons and !tutorial) and only for captains. Everything else is ignored.
    if (channel === 'sea1') {
      const btn = button && typeof button.id === 'string' ? button.id : '';
      const groupTap = btn.startsWith('tour:') || btn.startsWith('menu:');
      const groupText = ['!tutorial', '!island'].includes(t.toLowerCase());
      // Every captain command works in the First Sea group; replies are posted there.
      const groupCmd = t.startsWith('!');
      if (!p || !(groupTap || groupText || groupCmd)) return outs;
      // Everything the captain gets from the group is posted in the group.
      const inner = btn.startsWith('tour:') ? tourButton(p, btn, now) : handleRegistered(p, t, 'sea1', now, button);
      return [...outs, ...inner.map((o) => toGroup(o, p))];
    }

    // Owner-only settings, private chat only. Non-owners are ignored silently.
    if (channel === 'dm' && /^!set\b/i.test(t) && isOwner(senderId, env)) {
      outs.push(ownerSet(senderId, t.replace(/^!set/i, '').trim()));
      save();
      return outs;
    }

    // Owner-only admin command, private chat only, works even with no captain or pending signup.
    // Non-owners are ignored silently so the command is not advertised.
    if (channel === 'dm' && /^!wipe\b/i.test(t)) {
      if (isOwner(senderId, env)) outs.push(...ownerWipe(senderId, t.replace(/^!wipe/i, '')));
      save();
      return outs;
    }

    if (channel === 'general') {
      if (state.pending[senderId] && !t.startsWith('!')) {
        outs.push(...registrationReply(senderId, t, button));
      } else if (t.toLowerCase() === '!start') {
        if (state.pending[senderId]) { outs.push(...startRegistration(senderId)); }
        else if (p) { outs.push(reply(`${p.name}, you already have a captain. Use !profile in your private chat.`)); }
        else { outs.push(...startRegistration(senderId)); }
      } else if (t.toLowerCase() === '!help') {
        outs.push(reply("Your captain's guide is in your private chat. Send !help there."));
      } else if (t.toLowerCase().startsWith('!profile ')) {
        const id = state.names[t.slice(9).trim().toLowerCase()];
        outs.push(reply(id ? publicProfileLines(state.players[id]).join('\n') : 'No captain by that name.'));
      } else if (t.startsWith('!')) {
        outs.push(reply('Continue in your private chat with the bot. (Only !start, !help and !profile <name> work here.)'));
      }
      save();
      return outs;
    }

    // private chat
    if (!p) {
      if (state.pending[senderId]) {
        outs.push(dm(senderId, 'Finish your registration in the General Group.'));
      } else {
        outs.push(dm(senderId, 'Type !start in the General Group to create your captain.'));
      }
      save();
      return outs;
    }
    outs.push(...handleRegistered(p, t, channel, now, button));
    p.updatedAt = now;
    save();
    return outs;
  }

  // Scheduler hook: call periodically; returns arrival notices for any finished voyages.
  function tick() {
    const out = attachMenus(travelNotices(clock()));
    if (out.length) save();
    return out;
  }

  return { handle, tick, handleGroupUpdate, state, _internal: { islandMenu, questGiverMenu, questDetailMenu, npcMenu, expToNextLevel } };
}

export { AccessError };
