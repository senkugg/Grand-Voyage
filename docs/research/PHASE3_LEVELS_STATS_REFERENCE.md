# Phase 3 — Character levels, EXP and stat allocation: condensed reference

Research only. Nothing here is designed or implemented. Source IDs refer to the Phase 3 research report delivered by the owner. Blox Fruits is a design reference only; no names, stat labels or assets are reused in our game.

Source tiers: **FW** first-hand · **IND** independent editorial · **WIKI** community wiki (one community = one source) · **MIR** mirrors of that wiki (never extra confirmation) · **LOW** low trust.

⚠️ = uncertain or conflicting; collected in §7.

## 1. Levels
- One continuous level. The reference game runs 1 → 3,000: EXP grind to 2,800, then 200 levels from 40 one-time secrets (5 levels each) [S84][S83].
- Per-level EXP requirement: **⌈2 × L^2.3 + 84⌉** to advance from level L (community-derived) [S80][S83]. Our code already uses this formula (`expToNextLevel`), so L1 = 86 in both.
- The reference's cap changed many times across updates (300 → 3,000). Our First Sea cap is **700** (Phase 1) [S01].
- Sea gates in the reference: Second Sea at 700, Third Sea at 1,500 [S93][S80].

## 2. EXP sources (reference)
- **Quests**: about one level each. Need 5–9 kills (usually 8) or one boss; minimum level to accept; one active at a time [S80][S94].
- **Kills**: small EXP and money, worth more against enemies at or above your level [S80].
- **Raid and event bosses**: direct levels with no EXP bar [S84][S83].
- **Fishing**: 25% of current level per catch; prayer: 49% blessing chance (wiki-only, uncertain) [S80][S83] (§7.15).
- **Boosts**: an EXP boost is always ×2 and stacks in duration only. Different-type bonuses multiply [S80] (conflict in a LOW source, §7.5).
- **Low-level penalty**: threshold undocumented. Claims range from 50 to 200 levels below [S92][S91][S93] (§7.4).

## 3. Level-up rules
- **+3 stat points per level**, unchanged at every level [S80][S83]. Our code matches (`STAT_POINTS_PER_LEVEL = 3`).
- Level-up restores health and energy when out of combat [S81].
- Health and energy do **not** grow with level. They depend on stats only [S81][S85].

## 4. Five stats (reference)
| Stat | Effect per point | Our game |
|---|---|---|
| Melee | +0.5 fighting-style damage, +5 Energy | Energy: +5 per Melee point ✓ |
| Defense | +5 Health | Health: +5 per Defense point ✓ |
| Sword | +0.5 sword damage | Sword row, gated by Cutlass ✓ (Phase 1) |
| Gun | +0.5 gun damage | Locked, not in Phase 1 |
| Fruit | +0.5 fruit damage | Not in this version |

- Health formula in the reference: **5 × (Defense + 19)**; Energy: **5 × (Melee + 19)**. Both start at 100 when the stat is 1 [S81][S85].
- Our code: **Health = 100 + 5 × Defense**, **Energy = 100 + 5 × Melee**, with stats starting at 0. The two differ by 5 at the start (§7.16).
- Each stat caps at the captain's level cap. In the reference, 9,000 points can max only three stats at 3,000 [S83][S86].

## 5. Mastery (separate track)
- Mastery is a per-item counter with cap 600, which unlocks moves [S83][S95]. Not in Phase 1; owner has not decided whether mastery is Phase 1 or later.
- Mastery pays **automatic bonus stat points** into damage stats only (Sword, Gun, Fruit), above the normal cap [S83] (§7.10).

## 6. Resets (reference)
- Points return to the pool for full redistribution.
- Reference methods: one-time codes, 2,500 fragments at a Second/Third Sea NPC, Robux [S86][S90][S78]. Our game has no fragments, no Robux and no codes yet.
- Built: `!respec` returns Melee, Defense and Sword points to the pool (Sword mastery bonus stays). Placeholder price 500 Beli, owner to confirm. Refused while sailing. The research's fragment, Robux and code costs are not in our game.

## 7. Uncertainties and conflicts (⚠️)
1. Cumulative EXP subtotals in the reference do not follow its own formula (only the to-2,800 total matches) [S80].
2. The reference lineage shows two different formula variants with no authority named [S83].
3. "No official formula exists" comes from a LOW source only [S93].
4. Low-level EXP penalty threshold: undocumented [S92][S91][S93].
5. 2× boost stacking conflict: duration only (wiki) vs multiplicative (LOW) [S80][S93].
6. Cap history conflicts (Update 28 vs Update 30) [S90][S84].
7. Point total: 3 × level (8,400 / 9,000) vs points observed on level-up only (3 × (L−1)) [S85][S86].
8. "Defense reduces damage" appears only in LOW sources. The wiki gives Defense HP only [S90][S81].
9. "Blox Fruit gives Energy" is a LOW claim, contradicted by the wiki [S90][S85]. Rejected.
10. Reset refund scope (mastery and trinket points) undocumented [S83].
11. The reference cap briefly read 2,995 before the final secret [S83].
12. Exact quest EXP values are not published [S80][S93].
13. Percentage builds in LOW sources exceed the stat cap; not usable [S90].
14. Accessory level and stat gates: some thresholds undocumented [S86][S82].
15. Fishing and prayer rates are wiki-only [S80][S83].
16. **Health and energy base (resolved):** the owner chose to match the reference. Health = 5 × (Defense + 19), Energy = 5 × (Melee + 19). New captains start at Melee 1 and Defense 1, so both read 100. Existing captains keep their stored stats, so their Health and Energy drop by 5 until they add points.

## 8. Scope decisions (owner, after the research)
- Sword mastery is built (Sword only; Gun and Fruit not in this version). Placeholder values, owner to confirm: +1 mastery per kill while owning a Cutlass; every 50 mastery pays +1 Sword automatically; cap 600. Mastery unlocks no moves yet.
- First Sea cap stays at **700**. The reference's 3,000 cap belongs to later Seas.
- Health and Energy match the reference formulas (§4, §7.16).
- Mastery is in the Phase 3 research (§5–6), so it is in scope for Phase 3. Fist or fighting-style skills are only mentioned in the research as Melee damage, not as a separate track. Not in scope unless you add it.
- No Roblox-specific feature (Robux, Plokster fragments, codes) is planned for our game.

## 9. Build status (Phase 3, this branch)
Automated tests only. No live WhatsApp check yet.

| Research item | Status | Where |
|---|---|---|
| Level EXP formula ⌈2·L^2.3+84⌉ | Built (matches) | `src/engine/levels.js` |
| First Sea cap 700 | Built (owner decision) | `src/content/rules.js` |
| +3 stat points per level | Built | `STAT_POINTS_PER_LEVEL` |
| Health 5×(Defense+19), Energy 5×(Melee+19) | Built (owner decision) | `src/engine/player.js` |
| Mastery counter, cap 600, bonus points | Built, Sword only. Gain per kill and points-per-bonus are placeholders | `swordMastery` in `src/game.js` |
| Mastery unlocks moves | Not built: no moves exist in the game | — |
| Stat reset (`!respec`, button in stats menu) | Built. Price 500 Beli is a placeholder. Research's fragment, Robux and code costs not in game | `respec` in `src/game.js` |
| EXP boost ×2, duration stacks, time-priced, limited stock | Built. Times, prices, stock (2 per 6h) are placeholders | `EXP_BOOST_*` in `rules.js` |
| Low-level EXP penalty | Built. 50 levels below halves kill EXP (placeholder, owner delegated) | `killXp` in `src/game.js` |
| Quest and kill EXP amounts | Existing values, not from research (not published) | `src/content/quests.js`, `KILL_XP` |

Owner decisions still open: the placeholder values above, and whether mastery should unlock moves once moves exist.
