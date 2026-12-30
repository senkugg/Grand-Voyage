// Game core: command routing, menus and rules. Platform-neutral: input is a normalised message,
// output is a list of outbound messages. No WhatsApp code lives here.
import { ISLANDS, MAP_ORDER, STARTER_BY_FACTION } from './content/islands.js';
import { QUESTS, BOSSES, ENEMIES, ENEMIES_ON } from './content/quests.js';
import { RULES } from './content/rules.js';
import { addExp, expToNextLevel } from './engine/levels.js';
import { createPlayer, ownProfileLines, publicProfileLines, statRows, maxEnergy, maxHp } from './engine/player.js';
import { canTravel, startTravel, resolveTravel, mapLines, homeAvailable, seaGateStatus, islandName } from './engine/world.js';
import { inviteFor, AccessError } from './platform/invites.js';
import { dm, general, renderMenu } from './platform/messages.js';

const MIN = 60 * 1000;
const STARTER_QUEST = { pirate: 'pirate_bandits', marine: 'marine_trainees' };
const FACTION_LABEL = { pirate: 'Pirates', marine: 'Marines' };
const FACTION_WELCOME = [
  'WELCOME TO GRAND SEAS!',
  '',
  'Chart your own course across uncharted waters, gather a crew, and make a name that echoes through every sea.',
  '',
  'CHOOSE YOUR SIDE',
  'PIRATES — Defy the Marines.',
  'MARINES — Defend the seas.',
].join('\n');
const NAME_RE = /^[A-Za-z0-9 ]+$/;

export function createGame({ store, clock = () => Date.now(), env = {} }) {
  const state = store.load();
  const save = () => store.save(state);

  // ---------- helpers ----------
  const playerOf = (id) => state.players[id] || null;
  const isLocked = (p) => !p;

  function reply(text, extra = {}) { return general(text, extra); }

  function withMenu(p, kind, header, options) {
    p.menu = { kind, options };
    return renderMenu(header, options);
  }

  function islandMenu(p) {
    const isl = ISLANDS[p.location];
    const opts = [];
    if (isl.quests.length) opts.push({ key: 'board', label: 'Quest board' });
    if (ENEMIES_ON(isl.id).length) {
      opts.push({ key: 'hunt:1', label: 'Hunt (one encounter)' });
      opts.push({ key: 'hunt:5', label: 'Hunt ×5' });
    }
    for (const b of Object.values(BOSSES)) {
      if (b.island === isl.id && !b.gate) opts.push({ key: `boss:${b.id}`, label: `Challenge ${b.name} (Lv ${b.level})` });
    }
    if (isl.services.includes('sword') && !p.owned.cutlass) {
      opts.push({ key: 'shop:cutlass', label: `Sword Dealer — Cutlass $${RULES.CUTLASS_PRICE}` });
    }
    if (isl.services.includes('dinghy') && !p.owned.dinghy) {
      opts.push({ key: 'shop:dinghy', label: 'Boat Dealer — free Dinghy' });
    }
    for (const d of isl.discoveries) {
      if (!p.discoveries.includes(d)) opts.push({ key: `explore:${d}`, label: `Explore — ${discoveryLabel(d)}` });
    }
    if (isl.id === 'prison' && !p.keyOwned) opts.push({ key: 'gate:detective', label: 'Talk to the Military Detective' });
    if (isl.id === 'frozen_village' && !p.seaGate.gateBossDefeated) opts.push({ key: 'gate:cave', label: 'Enter the sealed cave (needs key)' });
    if (isl.id === 'middle_town') opts.push({ key: 'gate:captain', label: 'Sail with the Experienced Captain' });
    opts.push({ key: 'travel', label: 'Sail to another island' });
    opts.push({ key: 'home', label: homeAvailable(p) ? 'Home Point' : 'Home Point (locked until Lv 30)' });
    opts.push({ key: 'stats', label: 'My stats' });
    opts.push({ key: 'profile', label: 'My profile' });
    opts.push({ key: 'map', label: 'Map' });
    return withMenu(p, 'island', `📍 ${isl.name} — Lv ${isl.band[0]}–${isl.band[1]}\n${isl.note ?? ''}`.trimEnd(), opts);
  }

  function boardMenu(p) {
    const isl = ISLANDS[p.location];
    if (!isl.quests.length) return null;
    const opts = isl.quests.map((qid) => {
      const q = QUESTS[qid];
      const tag = q.isBoss ? 'boss' : `${q.count}× ${q.enemyName}`;
      return { key: `accept:${qid}`, label: `${q.name} — Lv ${q.level} · ${tag} · ${q.xp} EXP · $${q.beli}` };
    });
    opts.push({ key: 'back', label: 'Back to island' });
    return withMenu(p, 'board', `Quest board — ${isl.name} (givers: ${[...new Set(isl.quests.map((qid) => QUESTS[qid].giver))].join(', ')})`, opts);
  }

  function travelMenu(p) {
    const opts = MAP_ORDER.filter((id) => id !== p.location).map((id) => {
      const isl = ISLANDS[id];
      const seen = p.visited.includes(id) ? '' : ' · unexplored';
      return { key: `go:${id}`, label: `${isl.name} (Lv ${isl.band[0]}–${isl.band[1]})${seen}` };
    });
    opts.push({ key: 'back', label: 'Back to island' });
    return withMenu(p, 'travel', 'Sail to — boats take about ' + RULES.TRAVEL_MINUTES + ' min (placeholder)', opts);
  }

  function homeMenu(p) {
    if (!homeAvailable(p)) return `Home Point is locked until Level ${RULES.HOME_POINT_LEVEL} (you are Level ${p.level}).`;
    const opts = [{ key: 'home:set', label: `Set home here (${islandName(p.location)})` }];
    if (p.home) opts.push({ key: 'home:recall', label: `Sail home to ${islandName(p.home)}` });
    opts.push({ key: 'back', label: 'Back to island' });
    return withMenu(p, 'home', 'Home Point', opts);
  }

  function statsMenu(p) {
    const rows = statRows(p).map((r) => {
      const val = r.open ? `${r.value}` : `🔒 ${r.reason}`;
      return `${r.label}: ${val}`;
    });
    const opts = [];
    if (p.statPoints > 0) {
      opts.push({ key: 'spend:melee:1', label: `+1 Melee (Energy +${RULES.ENERGY_PER_MELEE_POINT})` });
      opts.push({ key: 'spend:defense:1', label: `+1 Defense (HP +${RULES.HP_PER_DEFENSE_POINT})` });
      if (p.owned.cutlass) opts.push({ key: 'spend:sword:1', label: '+1 Sword' });
    }
    opts.push({ key: 'back', label: 'Back to island' });
    return withMenu(p, 'stats', `Stat points: ${p.statPoints}\n` + rows.join('\n'), opts);
  }

  function discoveryLabel(d) {
    return { quay_supply_crate: 'supply crate', diamond_chest: 'diamond chest' }[d] ?? d;
  }

  function bossRecovering(p, bossId, now) {
    const until = p.bossRespawn[bossId] ?? 0;
    return until > now ? Math.ceil((until - now) / MIN) : 0;
  }

  // Returns the list of level-up lines for a reward and applies the reward.
  function grant(p, { xp = 0, beli = 0 }) {
    const lines = [];
    if (beli) p.beli += beli;
    if (xp) {
      const r = addExp(p, xp);
      if (r.levelsGained) lines.push(`⬆️ LEVEL UP! Lv ${r.from} → Lv ${r.to} (+${r.levelsGained * RULES.STAT_POINTS_PER_LEVEL} stat points)`);
      if (r.capped && r.levelsGained) lines.push(`🏁 First Sea cap reached (Lv ${RULES.FIRST_SEA_LEVEL_CAP}). Check !sea.`);
    }
    return lines;
  }

  function completeQuest(p, q) {
    const lines = [];
    p.quest = null;
    p.completedQuests.push(q.id);
    p.tutorial.questsCompleted += 1;
    lines.push(`✅ Quest complete: ${q.name} (+${q.xp} EXP, +$${q.beli})`);
    lines.push(...grant(p, { xp: q.xp, beli: q.beli }));
    return lines;
  }

  // One kill of `enemy`. Returns { lines, won }.
  function resolveKill(p, enemy) {
    const lines = [];
    p.tutorial.kills += 1;
    lines.push(...grant(p, { xp: RULES.KILL_XP, beli: RULES.KILL_BELI }));
    lines.unshift(`⚔️ Defeated ${enemy.name} (Lv ${enemy.level}). +${RULES.KILL_XP} EXP, +$${RULES.KILL_BELI}`);
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (q && !q.isBoss && q.enemyId === enemy.id && q.island === p.location) {
      p.quest.progress += 1;
      if (p.quest.progress >= q.count) lines.push(...completeQuest(p, q));
      else lines.push(`Quest progress: ${p.quest.progress}/${q.count} ${q.enemyName}`);
    }
    return lines;
  }

  function hunt(p, times) {
    const isl = ISLANDS[p.location];
    const enemies = ENEMIES_ON(isl.id);
    if (!enemies.length) return ['No enemies on this island. Try a quest island or a boss.'];
    const out = [];
    for (let i = 0; i < times; i++) {
      const q = p.quest ? QUESTS[p.quest.id] : null;
      const questTarget = q && !q.isBoss && q.island === p.location ? ENEMIES[q.enemyId] : null;
      const enemy = questTarget ?? enemies[0];
      if (p.level + RULES.COMBAT_WIN_MARGIN < enemy.level) {
        out.push(`💀 Defeated by ${enemy.name} (Lv ${enemy.level}). You retreat to ${isl.name}. No reward.`);
        break;
      }
      const lines = resolveKill(p, enemy);
      out.push(...lines);
      if (p.quest === null && lines.some((l) => l.startsWith('✅'))) {
        out.push('(Hunt stopped: quest finished.)');
        break;
      }
    }
    return out;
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
    return `Quest accepted: ${q.name}${replaced}. ${q.isBoss ? 'Challenge the boss on this island.' : `Hunt ${q.count}× ${q.enemyName} here.`}`;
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
    const q = p.quest ? QUESTS[p.quest.id] : null;
    if (q && q.isBoss && q.enemyId === bossId && q.island === p.location) {
      out.push(...completeQuest(p, q));
    } else {
      out.push(...grant(p, { xp: RULES.KILL_XP, beli: RULES.KILL_BELI }));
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

  function registrationReply(senderId, text) {
    const pend = state.pending[senderId];
    if (pend.step === 'faction') {
      const t = text.trim().toLowerCase();
      const faction = ['1', 'pirate', 'pirates', 'choose pirates', 'faction:pirate'].includes(t) ? 'pirate'
        : ['2', 'marine', 'marines', 'choose marines', 'faction:marine'].includes(t) ? 'marine' : null;
      if (!faction) return [reply('Reply 1 for Pirates or 2 for Marines.')];
      pend.step = 'name';
      pend.faction = faction;
      return [reply(`You chose ${FACTION_LABEL[faction]}. Now send your captain name (${RULES.NAME_MIN}–${RULES.NAME_MAX} letters or numbers).`)];
    }
    // step === 'name'
    const name = text.trim();
    if (name.length < RULES.NAME_MIN || name.length > RULES.NAME_MAX || !NAME_RE.test(name)) {
      return [reply(`Names are ${RULES.NAME_MIN}–${RULES.NAME_MAX} characters: letters, numbers and spaces only.`)];
    }
    if (state.names[name.toLowerCase()]) return [reply('That name is taken. Send another.')];
    const now = clock();
    const p = createPlayer({ id: senderId, name, faction: pend.faction, now, starterQuestId: STARTER_QUEST[pend.faction] });
    state.players[senderId] = p;
    state.names[name.toLowerCase()] = senderId;
    delete state.pending[senderId];
    return [
      reply(`Welcome aboard, ${name}! Your welcome and invitation are in your private chat.`),
      dm(senderId, welcomeText(p)),
      dm(senderId, inviteText(p, 1)),
    ];
  }

  function welcomeText(p) {
    const starter = ISLANDS[p.location];
    return [
      `🏴‍☠️ Welcome to the seas, ${p.name}.`,
      `You start at ${starter.name} with $${p.beli}, Lv ${p.level}.`,
      `Your first quest is already active: ${QUESTS[p.quest.id].name}.`,
      '',
      'Tutorial — type !tutorial any time to check your progress.',
      '• !island — your island menu (quests, hunting, shops, travel)',
      '• !quest — your active quest',
      '• !hunt 5 — fight five enemies on this island',
      '• !profile — your profile · !map — the seas',
      '',
      'Reply to any menu with its number.',
    ].join('\n');
  }

  function inviteText(p, sea) {
    const inv = inviteFor(p, sea, env);
    return `🔑 Invitation to ${inv.name}: ${inv.link}${inv.placeholder ? '\n(Placeholder: the real link is not configured yet.)' : ''}`;
  }

  // ---------- commands ----------
  function tutorialText(p) {
    const t = p.tutorial;
    const steps = [
      [t.questsCompleted >= 1, 'Complete a quest (your starter quest is active: !hunt 5)'],
      [t.statSpent >= 1, 'Spend a stat point (!stats)'],
      [t.shopped, 'Visit a shop (Sword Dealer or Boat Dealer on your island)'],
      [t.travelled, 'Sail to another island (!travel)'],
    ];
    return ['Tutorial progress:', ...steps.map(([ok, s]) => `${ok ? '✅' : '◻️'} ${s}`)].join('\n');
  }

  function helpText() {
    return [
      'Commands (in your private chat, except !start and !profile <name>):',
      '!start — create your captain (General Group only)',
      '!island — island menu · !map — the seas',
      '!quest — active quest · !abandon — drop it',
      '!hunt [1-10] — fight enemies here',
      '!stats — stats and points · !spend <melee|defense|sword> <n>',
      '!travel — sail · !home — Home Point (Lv 30+)',
      '!sea — sea gate · !tutorial — your progress',
      '!profile — your profile · !profile <name> — public profile',
      'Reply to a menu with its number.',
    ].join('\n');
  }

  function menuAction(p, key, now) {
    const [kind, arg, extra] = key.split(':');
    const out = [];
    const isl = ISLANDS[p.location];
    switch (kind) {
      case 'back': out.push(islandMenu(p)); break;
      case 'board': { const t = boardMenu(p); out.push(t ?? 'No quests on this island.'); break; }
      case 'accept': out.push(acceptQuest(p, arg, now)); break;
      case 'hunt': out.push(hunt(p, Number(arg)).join('\n')); break;
      case 'boss': out.push(challengeBoss(p, arg, now)); break;
      case 'shop':
        if (arg === 'cutlass') {
          if (!isl.services.includes('sword')) out.push('No Sword Dealer here.');
          else if (p.owned.cutlass) out.push('You already own a Cutlass.');
          else if (p.beli < RULES.CUTLASS_PRICE) out.push(`A Cutlass costs $${RULES.CUTLASS_PRICE}. You have $${p.beli}.`);
          else { p.beli -= RULES.CUTLASS_PRICE; p.owned.cutlass = true; p.tutorial.shopped = true; out.push('Bought a Cutlass. The Sword row is now open (!stats).'); }
        } else if (arg === 'dinghy') {
          if (!isl.services.includes('dinghy')) out.push('No Boat Dealer here.');
          else if (p.owned.dinghy) out.push('You already have a Dinghy.');
          else { p.owned.dinghy = true; p.tutorial.shopped = true; out.push('Claimed your free Dinghy. You can sail now (!travel).'); }
        }
        break;
      case 'explore':
        if (!isl.discoveries.includes(arg)) out.push('Nothing to explore here.');
        else if (p.discoveries.includes(arg)) out.push('Already explored.');
        else { p.discoveries.push(arg); out.push(`You found the ${discoveryLabel(arg)}. (Reward amount is a placeholder pending approval.)`); }
        break;
      case 'travel': out.push(travelMenu(p)); break;
      case 'go': {
        const r = canTravel(p, arg);
        if (!r.ok) out.push(r.reason);
        else { const s = startTravel(p, arg, now); out.push(`⛵ Sailing to ${islandName(arg)}. Arrival in ${RULES.TRAVEL_MINUTES} min.`); }
        break;
      }
      case 'home': {
        if (arg === 'set') { p.home = p.location; out.push(`🏠 Home Point set: ${islandName(p.location)}.`); break; }
        if (arg !== 'recall') { out.push(homeMenu(p)); break; }
        // falls through to recall
      }
      case 'recall': {
        if (!p.home) out.push('Set a home first.');
        else if (p.location === p.home) out.push('You are already home.');
        else if (p.travel) out.push('You are already sailing.');
        else { startTravel(p, p.home, now, { requireBoat: false }); out.push(`🏠 Recalling home to ${islandName(p.home)}. Arrival in ${RULES.TRAVEL_MINUTES} min.`); }
        break;
      }
      case 'gate': out.push(gateAction(p, arg, now)); break;
      case 'stats': out.push(statsMenu(p)); break;
      case 'spend': out.push(spend(p, arg, Number(extra ?? 1))); break;
      case 'profile': out.push(ownProfileLines(p).join('\n')); break;
      case 'map': out.push(mapLines(p).join('\n')); break;
      case 'quest': out.push(questStatus(p)); break;
      default: out.push('That option is not available.');
    }
    return out;
  }

  function gateAction(p, arg, now) {
    if (arg === 'detective') {
      if (p.location !== 'prison') return 'The Military Detective is at Stonegate Keep.';
      p.keyOwned = true;
      return '🗝️ The Military Detective hands you a key. (Dialogue text is a placeholder.)';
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
    if (!p.quest) return 'No active quest. Visit a quest board (!island → Quest board).';
    const q = QUESTS[p.quest.id];
    const prog = q.isBoss ? `Boss: ${q.enemyName}` : `${p.quest.progress}/${q.count} ${q.enemyName}`;
    return `Active quest: ${q.name} — ${prog} · ${islandName(q.island)} · reward ${q.xp} EXP, $${q.beli}`;
  }

  function spend(p, stat, n) {
    if (!['melee', 'defense', 'sword'].includes(stat)) {
      if (stat === 'gun') return '🔒 Gun is not in Phase 1.';
      if (stat === 'blox' || stat === 'fruit' || stat === 'blox_fruit') return '🔒 Blox Fruit opens when you eat a fruit (later phase).';
      return 'Use: !spend melee|defense|sword <n>';
    }
    if (stat === 'sword' && !p.owned.cutlass) return '🔒 Sword opens when you buy a Cutlass.';
    if (!Number.isInteger(n) || n < 1) return 'Points must be a whole number of at least 1.';
    if (n > p.statPoints) return `You have ${p.statPoints} stat points.`;
    p.stats[stat] += n;
    p.statPoints -= n;
    p.tutorial.statSpent += 1;
    return `Spent ${n} on ${stat}. Stat points left: ${p.statPoints}. Energy ${maxEnergy(p)} · HP ${maxHp(p)}.`;
  }

  function seaText(p) {
    const lines = ['⛵ Sea gate (Phase 1):', ...seaGateStatus(p).map((s) => `${s.done ? '✅' : '◻️'} ${s.step}. ${s.label}`)];
    lines.push(p.unlockedSeas.includes(2) ? 'Sea 2 is unlocked. Check your private chat for its invitation.' : 'Sea 2 stays locked until all steps are done.');
    return lines.join('\n');
  }

  // Resolve travel for the sender and for everyone else before handling input.
  function travelNotices(now) {
    const out = [];
    for (const p of Object.values(state.players)) {
      const n = resolveTravel(p, now);
      if (n) out.push(dm(p.id, `🏝️ You arrived at ${islandName(n.arrivedAt)}.\n\n${islandMenu(p)}`));
    }
    return out;
  }

  function handleRegistered(p, text, channel, now) {
    const t = text.trim();
    if (!t.startsWith('!') && /^\d+$/.test(t)) {
      if (!p.menu) return [dm(p.id, 'No open menu. Type !island to see your options.')];
      const idx = Number(t) - 1;
      const opt = p.menu.options[idx];
      if (!opt) return [dm(p.id, `Pick a number from 1 to ${p.menu.options.length}.`)];
      p.menu = null;
      const results = menuAction(p, opt.key, now);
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
    if (!t.startsWith('!')) return [dm(p.id, 'Type !help for commands, or !island for your island menu.')];
    const [cmd, ...rest] = t.split(/\s+/);
    const arg = rest.join(' ');
    switch (cmd.toLowerCase()) {
      case '!help': return [dm(p.id, helpText())];
      case '!island': case '!here': return [dm(p.id, islandMenu(p))];
      case '!map': return [dm(p.id, mapLines(p).join('\n'))];
      case '!quest': return [dm(p.id, questStatus(p))];
      case '!abandon': {
        if (!p.quest) return [dm(p.id, 'You have no active quest.')];
        const name = QUESTS[p.quest.id].name; p.quest = null;
        return [dm(p.id, `Abandoned: ${name}.`)];
      }
      case '!hunt': {
        const n = arg ? Number(arg) : 1;
        if (!Number.isInteger(n) || n < 1 || n > 10) return [dm(p.id, 'Use !hunt 1 to !hunt 10.')];
        return [dm(p.id, hunt(p, n).join('\n'))];
      }
      case '!stats': return [dm(p.id, statsMenu(p))];
      case '!spend': {
        const [stat, num] = rest;
        return [dm(p.id, spend(p, (stat ?? '').toLowerCase(), Number(num ?? 1)))];
      }
      case '!travel': case '!sail': return [dm(p.id, travelMenu(p))];
      case '!home': return [dm(p.id, homeMenu(p))];
      case '!sea': return [dm(p.id, seaText(p))];
      case '!tutorial': return [dm(p.id, tutorialText(p))];
      case '!profile': return [dm(p.id, ownProfileLines(p).join('\n'))];
      case '!start': return [dm(p.id, 'You already have a captain. Type !profile.')];
      default: return [dm(p.id, `Unknown command ${cmd}. Type !help.`)];
    }
  }

  // ---------- owner-only data wipe ----------
  // Fail closed: no OWNER_PHONE/OWNER_JID in env means NOBODY can wipe.
  // Phone JIDs are matched by digits (ignoring Baileys' :device suffix); @lid JIDs are matched
  // only by exact OWNER_JID because their numeric id is not a phone number.
  const digitsOf = (s) => String(s || '').split(':')[0].split('@')[0].replace(/\D/g, '');
  const ownerPhone = digitsOf(env.OWNER_PHONE || env.OWNER_JID);
  const ownerLid = String(env.OWNER_JID || '').split(':')[0];
  function isOwner(senderId) {
    if (!ownerPhone && !ownerLid.includes('@lid')) return false;
    if (String(senderId).endsWith('@lid')) return !!ownerLid && String(senderId).split(':')[0] === ownerLid;
    return !!ownerPhone && digitsOf(senderId) === ownerPhone;
  }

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
  function handle({ channel, senderId, text, isGroup = false }) {
    const now = clock();
    const outs = travelNotices(now);
    const t = (text ?? '').trim();
    const p = playerOf(senderId);

    // Owner-only admin command, private chat only, works even with no captain or pending signup.
    // Non-owners are ignored silently so the command is not advertised.
    if (channel === 'dm' && /^!wipe\b/i.test(t)) {
      if (isOwner(senderId)) outs.push(...ownerWipe(senderId, t.replace(/^!wipe/i, '')));
      save();
      return outs;
    }

    if (channel === 'general') {
      if (state.pending[senderId] && !t.startsWith('!')) {
        outs.push(...registrationReply(senderId, t));
      } else if (t.toLowerCase() === '!start') {
        if (state.pending[senderId]) { outs.push(...startRegistration(senderId)); }
        else if (p) { outs.push(reply(`${p.name}, you already have a captain. Use !profile in your private chat.`)); }
        else { outs.push(...startRegistration(senderId)); }
      } else if (t.toLowerCase() === '!help') {
        outs.push(reply(helpText()));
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
    outs.push(...handleRegistered(p, t, channel, now));
    p.updatedAt = now;
    save();
    return outs;
  }

  // Scheduler hook: call periodically; returns arrival notices for any finished voyages.
  function tick() {
    const out = travelNotices(clock());
    if (out.length) save();
    return out;
  }

  return { handle, tick, state, _internal: { islandMenu, boardMenu, expToNextLevel } };
}

export { AccessError };
