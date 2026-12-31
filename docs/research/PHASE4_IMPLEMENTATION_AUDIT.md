# Phase 4 — Research-to-code audit (PR #34)

**Status: NOT APPROVED FOR MERGE.** Audit only. No code changed in this step.

**Specification:** `docs/research/PHASE4_ABILITY_FRUIT_REFERENCE.md` (the research report; sections cited as §n).
**Implementation audited:** commit `6c16987` (Phase 4 core, placeholder content) on branch `arena/04f2267f-grand-voyage`.

**Rule applied:** Blox Fruits decides how the system works. WhatsApp decides how the player interacts with it. A WhatsApp adaptation is allowed only where a direct reproduction is impossible, and each one is listed below.

**Classes:** C = correctly implemented · P = partially implemented · M = missing · D = implemented differently from the research · W = needs WhatsApp adaptation.

---

## A. Research requirements vs. PR #34

### A1. Fruit roster and categories

| # | Research requirement | PR #34 | Class | Required correction |
|---|---|---|---|---|
| A1.1 | 42 fruits: 22 Natural, 11 Elemental, 9 Beast (§3, §14.1) | 3 placeholder fruits, no type | M, D | Roster must be decided (see §C, decision 1). |
| A1.2 | Type (Natural / Elemental / Beast) with its own mechanic (§3) | No type field | M | Add type. Implement Elemental Reflex and Beast transformation (A4). |
| A1.3 | Rarity: Common 7, Uncommon 6, Rare 4, Legendary 11, Mythical 14; rarity and type are independent (§2, §5) | No rarity | M | Add rarity. It drives acquisition price/odds only, not power (§5). |
| A1.4 | Mutations (Werewolf, Empyrean, Fiend) are variants, not roster entries (§3) | None | M | Defer; needs roster. |

### A2. Fruit Dealer (Beli)

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A2.1 | Pay the listed price, no level gate (§4) | Buy works, Beli deducted | C | — |
| A2.2 | Equips instantly, does not add a stored item (§2, §4, §8) | Equips instantly, replaces old fruit | C | — |
| A2.3 | At least 3 fruits in stock; restocks every 4 h, identical on all servers (§4) | Always the same 3 fruits, no stock, no restock | M | Stock rotation on a 4 h timer, same stock for every captain. Needs a stock table (decision 2). |
| A2.4 | Prices: 5,000 (Rocket) → 15,000,000 (Dragon) (§4) | 1,000 / 3,000 / 6,000 (placeholder) | D | Prices must follow the researched price bands (§5: Uncommon 250k–600k … Mythical 2.5M–15M) once the roster is set. Placeholder prices are invalid. |
| A2.5 | Dealer exists on each sea (§4) | Starter islands only | P | Sea 2/3 dealers wait for those seas (dependency). |
| A2.6 | Advanced dealer, Third Sea: ≥7 stock, restock every 2 h, more >1M fruits (§4) | None | M | Sea 3 dependency. |
| A2.7 | Robux "Permanent" purchase, once per fruit (§4, §8) | None | M, W | No Robux on WhatsApp. Adaptation needed (decision 4). |

### A3. Fruit Gacha

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A3.1 | Level 50+ (§4) | None | M | Add level gate L50. |
| A3.2 | Price 25,000 + 150×(level−1) Beli; L50 = 32,350 (§4, §13) | None | M | Implement the formula exactly. Check: 25,000 + 150×49 = 32,350 ✓. |
| A3.3 | −20% with Roblox Plus/Premium (§4) | None | M, W | No equivalent. Document as not applicable on WhatsApp (decision 4). |
| A3.4 | Random physical fruit; 2 h cooldown shared across all three seas' NPCs (§4) | None | M | Per-captain cooldown, 2 h, shared across all gacha NPCs. |
| A3.5 | Odds never published by developers (§4, §15.3) | None | M | Odds must be defined by us, and shown to players. Decision 3. |
| A3.6 | Presentation: spin shows the awarded fruit; the result is decided before the animation (task 4) | None | M, W | See §B. |

### A4. Natural spawns

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A4.1 | Every 60 min (45 min weekends), random tree spot (§4) | None | M | Timed spawn, per captain or per group. Decision 5. |
| A4.2 | Despawns in ~20 min (wiki mirror) vs 25 min (wiki page) (§15.2) | None | M | Use 20 min, the mirror figure. Document the conflict; owner confirms. |
| A4.3 | Rarity-weighted roll (estimates only) (§4, §15.3) | None | M | Odds must be defined by us (decision 3). |
| A4.4 | Spawn points scale with sea: 25 / 28 / 34 (§4) | None | M | Sea dependency. |
| A4.5 | Private servers cap 2 fruits per server lifetime (§4) | No servers | N/A, W | Document as not applicable. A per-captain cap is the nearest equivalent (decision 4). |

### A5. Ownership, inventory and replacement

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A5.1 | One active fruit at a time (§2, §8) | One `p.fruit` | C | — |
| A5.2 | Eating replaces the current fruit; the old one is not returned (§2, §8) | Old fruit lost on buy | C | — |
| A5.3 | Mastery and awakened-move progress persist per fruit (§8) | `fruitMastery` per id, kept on switch | C | Awakened progress: M (awakening not built). |
| A5.4 | Physical fruits go to Inventory via **Store**, never via Eat (§8) | No inventory | M | Add inventory. Store and Eat must be separate actions. |
| A5.5 | Default: one copy per fruit; duplicates need the +1 Fruit Storage product (R$400, to 999) (§8) | No inventory | M, W | Storage limit is kept (one copy default). The Robux product is replaced by a rule (decision 4). |
| A5.6 | Stored fruits cannot be dropped, only eaten or traded (§8) | No drop/store | M | Implement with inventory. |
| A5.7 | Dying while holding an unstored fruit loses it (§8) | No death/drop model | M | Define what death does in our game (decision 6). |
| A5.8 | Perm = account entitlement, re-equip any time (§2, §8) | None | M, W | Adaptation with the Robux product (decision 4). |

### A6. Moves, mastery, energy and cooldowns

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A6.1 | 4–5 active moves: Z, X, C, V, plus F on many fruits (§6) | Z, X, C, V only | P | Add F where the fruit has it. |
| A6.2 | Each move unlocks at **that fruit's** mastery thresholds; no universal table (§6, §15.4) | Thresholds are invented (1/50/100/300 etc.) | D | Thresholds must come from research values per fruit (see §C, decision 1). Our table is placeholder. |
| A6.3 | Final moves typically 300–400 mastery (§6) | Cap 600 (Phase 3 cap), last unlock 300 | P | Keep cap 600 (Phase 3 rule). Thresholds to match the chosen roster. |
| A6.4 | Mastery XP is hit-count based: multi-hit gives more than single nuke (§6) | +1 per move use (invented) | D | Replace with per-hit / per-kill counting. The Phase 3/5 rule decides the amount. |
| A6.5 | Damage scales with the **Blox Fruit stat** (+0.5 per point), plus mastery and base values (§6, §7) | Fixed "bonus" per move, no stat | D | Implement the Fruit stat (Phase 3 row is locked now, "Not in this version"). Replace the invented bonus with the damage model. |
| A6.6 | Every move has its own cooldown (§6) | None | M | Per-move cooldowns. In WhatsApp, turn-based: each turn counts as a cooldown tick. Values are per-move design values (decision 7). |
| A6.7 | Energy: move fails with "Low energy! [n] energy required"; Energy = Melee (§6) | Energy not used | M | Implement with the Melee stat (Phase 3 `maxEnergy`). Energy cost per move is design value (decision 7). |
| A6.8 | Transformations lock out swords, guns and fighting styles (§6, §11) | None | M | Needs Beast fruits (A4) and sword/gun locks. |
| A6.9 | Meter-gated states (Tiger Fire Meter) (§6) | None | M | Per-fruit; deferred with Beast fruits. |

### A7. Combat relationships

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A7.1 | Elemental Reflex: attacks from NPCs/players without Aura pass through with zero damage; level-gated per NPC; Aura always bypasses; bosses always bypass (§7) | None | M | Needs an Elemental type and an NPC level model. Implemented in Phase 4 once type exists. |
| A7.2 | Elemental Reflex level gate: ~2% above NPC threshold from Dark Master (175) (§7) | None | M | Depends on A7.1. |
| A7.3 | Knockback, stuns, Instinct-breaking (PvP) (§7) | None | M, dep | PvP is Phase 15. Defer, document. |
| A7.4 | Damage over time, healing, shields by fruit (§7) | None | M | Per-fruit, defer with roster. |
| A7.5 | Fight bonus in contract fights (PR #34) | "bonus" margin, invented | D | Not in research. Replace with the damage model (A6.5). Keep only the turn mechanic. |
| A7.6 | Boss fights use fruit moves (research: moves are the main combat) | Not allowed | P | Research is silent on bosses in a text game; decision 8. |

### A8. Trading

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A8.1 | Second Sea and above, Level 700+ (§4, §8) | None | M, dep | Sea 2 dependency. |
| A8.2 | Both players at a table; max 4 items per side; 5 trades per 8-hour window (§8, §15.5) | None | M | Implement. Window conflict "5 per 8 h" vs "5 per day" (§15.5): owner confirms (decision 9). |
| A8.3 | Beli-price gap ≤ 40%: (higher−lower)/higher; raisable to 80–100% with Robux items (§8) | None | M, W | 40% rule implemented. Robux raise replaced or removed (decision 4). |
| A8.4 | Only stored fruits; Perms/gamepasses self-gifted first; no duplicates (§8) | None | M | Needs inventory (A5.4). |
| A8.5 | A Perm received in trade activates instantly (§8) | None | M, W | Perms need the adaptation (A5.8). |

### A9. Awakening and raids

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A9.1 | 12 awakenable fruits (§9, §15.6: 11 vs 12) | None | M | Depends on roster. Count disputed. |
| A9.2 | Raid chip: 100,000 Beli (2 h cooldown) or any physical fruit (§9) | None | M, dep | Raids are Phase 10 (not built). Defer, document. |
| A9.3 | Raid: 5 islands, boss on island 5 uses awakened fruit, finish with matching fruit equipped (§9) | None | M, dep | Phase 10 dependency. |
| A9.4 | Awakening Room: one awakened move per completed raid, order Z→X→C→V→F (§9) | None | M, dep | Phase 10 dependency. |
| A9.5 | Costs: Z 500 / X 3,000 / C 4,000 / V 5,000 / F 2,000 = 14,500 fragments (§9) | None | M, dep | Fragments come from raids (Phase 10). |
| A9.6 | Awakened moves can be toggled at the Awakenings Expert (§9) | None | M, dep | Phase 10 dependency. |

### A10. Level gates and sea progression

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A10.1 | Gacha L50; trading L700; raid hosting L1,100 (§11) | Only the dealer exists | P | Add L50 (gacha); others with their systems. |
| A10.2 | Dealer everywhere; trading from Second Sea; advanced dealer and raids from Second/Third Sea (§4) | Starter islands only | P | Sea dependency. |
| A10.3 | Mastery is per item, never from character level (§6, §13) | Mastery per fruit, no level | C | — |

### A11. Interaction with Phases 1–3

| # | Research | PR #34 | Class | Correction |
|---|---|---|---|---|
| A11.1 | Fruit stat row (Phase 3) opens with fruits (§11, §13) | Stat row still "Not in this version" | M | Open the Fruit stat when a fruit is eaten, once the damage model exists. |
| A11.2 | Energy = Melee stat (§6, Phase 3) | Not used | M | See A6.7. |
| A11.3 | Factions neither restrict nor grant fruit choice (§13) | Not restricted | C | — |

---

## B. WhatsApp adaptations (task 4)

Each item below is a presentation change only. It must not change the random result or the rule.

| Research experience | WhatsApp adaptation | Check before claiming it works |
|---|---|---|
| Fruit Dealer conversation (greet, then goods) | Already done (interactive buttons). | Live test. |
| Gacha spin | Animated spin shown as a short GIF/video, then the result as text + image. The awarded fruit is drawn from the RNG **before** the animation starts. The animation displays that fruit; it does not choose it. | Confirm which media WhatsApp accepts through Baileys (GIF as video with `gifPlayback`, MP4, or sticker). Not verified in this step. |
| Result reveal | Image of the fruit + text, with buttons "Eat" / "Store" / "Drop". | Live test of buttons on phone. |
| Inventory notification | Message when an item is stored, with count. | None needed. |
| Contextual choices (eat, store, drop) | Buttons on the reveal message, and a `!inventory` screen. | Live test. |
| Spawn | Timed post in the chat with a "Pick" button; first tap wins. | Race handling needs design. |
| Trade table | DM between two captains with Accept / Decline buttons. | Live test. |

**Not verified in this step:** whether animated GIF or MP4 sends through the current Baileys version. This must be tested before the animation is claimed.

---

## C. Decisions the research does not settle

These are needed before the build can be faithful. Each one is a real gap in the research, not a wish to redesign.

1. **Roster and per-fruit values.** The research gives mechanics but not the full values for all 42 fruits (prices, thresholds, moves). Only some examples are given (Tiger, Control, Magma, Phoenix). Options: (a) an original roster with researched mechanics and values we set, or (b) the Blox Fruits roster with its research values. The Phase 3 research rule says no Blox Fruit names or assets are reused, so (b) needs your decision on that rule.
2. **Stock table for the dealer.** The research says stock restocks every 4 h and is the same for all captains. It does not give the stock list. We need the list and the randomisation method.
3. **Gacha and spawn odds.** The research says developers never publish odds and the spawn odds are community estimates. We must define odds. Publishing them to players is recommended.
4. **Robux-based features.** Perm, +1 Fruit Storage, gacha discount, and the trade gap raised by Robux items have no WhatsApp equivalent. Options: remove, or replace with a Beli or time-based version. The replacement changes balance, so it needs your approval.
5. **Spawn scope.** Per captain or per group, and how a spawn is claimed when two captains tap.
6. **Death rule.** The research says dying while holding an unstored fruit loses it. We need to define what "death" means in this game.
7. **Energy and cooldown values.** The research gives the mechanism (Energy = Melee, "Low energy" message, per-move cooldown) but no values for our game. Design values are needed.
8. **Boss fights with fruit moves.** The research does not cover a text-based boss fight. Current code blocks moves on bosses.
9. **Trade window.** The research gives both "5 per 8 hours" and "5 per day". Pick one.

---

## D. Placeholder items in PR #34 (must not become permanent)

| Item | Where | Status |
|---|---|---|
| Fruit names Ember / Tide / Stone | `src/content/fruits.js` | Placeholder. Not researched. |
| Prices 1,000 / 3,000 / 6,000 | `src/content/fruits.js` | Invented. Replace with research price bands once the roster is set. |
| Unlock thresholds (1/50/100/300 etc.) | `src/content/fruits.js` | Invented. Research says per-fruit only. |
| Move bonuses (4–18) | `src/content/fruits.js` | Invented. Not in research. Replace with the damage model. |
| `FRUIT_MASTERY_PER_USE` = 1 | `src/content/rules.js` | Invented. Research: hit-count based. |
| `FRUIT_MASTERY_CAP` = 600 | `src/content/rules.js` | Matches Phase 3 cap. Keep, but confirm for fruits. |
| Fight bonus on contract hunt | `src/game.js` `hunt(p, bonus)` | Not in research. Remove when the damage model is in. |

---

## E. Summary

- **Correct:** one active fruit, instant equip on dealer buy, replacement without return, per-fruit mastery kept, mastery not from level, factions do not restrict fruits.
- **Partial:** dealer (no stock or restock), move set (no F), mastery gate structure, level and sea gates.
- **Missing:** roster and types, Elemental Reflex, rarity, gacha, spawns, inventory and store/drop, energy and cooldowns, damage stat, trading, awakening, raids, Beast transformation.
- **Implemented differently:** placeholder prices, unlock thresholds, mastery gain, fight bonus.
- **Dependencies on other phases:** sea 2 and 3 (trading, advanced dealer, spawn scale), Phase 10 raids (awakening, raid chips), Phase 15 PvP (Instinct-breaking, PvP immunity).

**Phase 4 is NOT complete.** The core in PR #34 covers only a small part of the research.

## F. Next steps (build order)

1. Owner answers decisions 1–4 and 9. Decisions 5–8 can follow.
2. Build the mechanics that research specifies fully and that need no other phase: inventory and store/drop, gacha (with its formula and cooldown), dealer stock rotation, Elemental Reflex, energy and per-move cooldowns, damage stat, Beast transformation and its lock-outs.
3. Build natural spawns (after decision 5).
4. Build trading (needs sea 2 gate or a documented stand-in).
5. Awakening and raid chips after Phase 10.
6. Check GIF/video animation support in Baileys before the spin is claimed.
7. Live WhatsApp checks on a throwaway number.
