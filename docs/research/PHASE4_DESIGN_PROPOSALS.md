# Phase 4 — Design proposals (revision 3)

**Status: PROPOSED. NOT APPROVED FOR IMPLEMENTATION.** Nothing here changes game behaviour.
**PR #34 stays open and unmerged. Gacha stays locked (`GACHA.APPROVED = false`).**

**Revision 3 changes (owner clarifications):**
- §0.3 and §0.4 corrected: contracts are repeatable (Phase 1 research), so the one-time $307,200 is not a ceiling. The "blocked economy" recommendation is withdrawn. See §12.
- §4c corrected: the cooldown table values now mean "turns locked after use". Revision 2's worked example was wrong.
- New: §12 economy audit, §13 Dealer vs Gacha probabilities, §14 combat turn order, §15 Fruit stat activation, §16 full decision register (research / proposal / owner approval).
- Nothing implemented. No economy change. Gacha stays locked. PR #34 stays open.

Specification: `docs/research/PHASE4_ABILITY_FRUIT_REFERENCE.md` (cited as §n).
Audit: `docs/research/PHASE4_IMPLEMENTATION_AUDIT.md`.

Labels used below:
- **[R] Research** — supported directly by the Phase 4 research.
- **[G] Grand Seas proposal** — our original design choice, not in the research.
- **[U] Unresolved** — the research does not decide it and the owner must.
- **[C] Conflict / dependency** — touches Phase 1–3 or a later phase.

---

## 0. Currency — one scale, displayed as $

**Finding:** the game has one money field, `p.beli`. Every price in the game is in that field and is shown with a `$` sign (about 50 display strings in `src/game.js`). Player-facing text says `$`, and only `!respec` and a few docs say "Beli". The research uses `$` for Phase 1 and "Beli" for Phase 4. **So the game's money is Beli-scale money displayed with a `$` symbol.** It is not a separate currency.

### 0.1 Why the start balance is $100
[R] Phase 1 research, "Starter facts": "Lv 1, $100, Health 100, Energy 100." The code (`START_BELI: 100`) copies this. It is not our choice.

### 0.2 Why the Cutlass costs $1,000
[R] Phase 1 research, "Starter facts": "Sword Dealer: Katana / Cutlass, $1,000 each." The code (`CUTLASS_PRICE: 1000`) copies this. Sloop $300 pirate / $150 marine, and Dinghy free, are also copied from Phase 1 sources.

### 0.3 How money is earned now
| Source | Amount | Where |
|---|---|---|
| Contract (quest) reward | 350 to 20,000 Beli per completion. Repeatable (Phase 1: "Repeats are accepted from the Quest Giver", §12) | `src/content/quests.js` (38 rows, matches the Phase 1 research per its audit) |
| Kill | $40 per kill (`KILL_BELI`) | `src/content/rules.js` |
| Boss kill | $40 per kill, same rule (`challengeBoss`) | `src/game.js` |
| Free Dinghy | $0 (free) | Phase 1 |

**Computed from the code (`quests.js`):**
- Completing each of the 38 contracts once pays **$307,200**. This is a sum for one completion each, **not a cap**: repeats pay again (§12).
- Contracts with level ≤ 30: $7,700. ≤ 50: **$11,200**. ≤ 100: **$38,200**. ≤ 150: $76,200. ≤ 300: $138,950.
- Money from kills is additional, at $40 each. It is small compared with contract rewards.
- Nothing is paid per day or per hour. Money comes only from play.

### 0.4 Can the researched economy pay for fruit? — corrected in revision 3

Revision 2 treated the contracts as a one-time total. That was wrong: repeats are researched and coded (§12.1). Under the repeat rule, a captain reaches Level 50 and can afford the first Gacha spin in about 1.5 hours of active farming. The Mythical floor (2,500,000) takes about 2 days. The top fruit (15,000,000) takes about 10 days. These are estimates from placeholder grind times, not balance results. See §12.4.

**Recommendation (no economy change now):**
1. Keep the research prices and the Gacha formula unchanged. Changing either needs owner approval (§12.6).
2. **Withdraw** revision 2's recommendation to mark the fruit economy as blocked. That claim was based on the wrong one-time reading.
3. Owner decides whether the repeat-farming pacing in §12.4 is the intended income loop. Its grind-minute and travel values are placeholders.
4. The display name (`$` or "Beli") is still an owner decision (§16c).

---

## 1. Roster — 42 original fruits, research prices

**[R] Structure:** 22 Natural, 11 Elemental, 9 Beast. Rarity: Common 7, Uncommon 6, Rare 4, Legendary 11, Mythical 14. Rarity is independent of type. No Beast fruit is Common or Rare (§2, §3, §5).

**[R] Price bands (Beli, §5, IND source S100):** Uncommon 250k–600k · Rare 650k–960k · Legendary 1.0M–2.4M · Mythical 2.5M–15M.
**[R] Dealer price range (§4):** cheapest 5,000 (Rocket) to highest 15,000,000 (Dragon). This is the only research figure for the Common band.
**[G] Common band:** the research gives no Common band. We propose **5,000–25,000**, from the 5,000 floor in §4 up to 25,000. Owner decides. [U]

**[R] Relationship:** rarity tracks price, but power is loosely coupled to rarity (§5). Our roster keeps the price bands, and identity and power are chosen separately.
**[R] Highest-price fruit is a Beast** (Dragon, 15M, §4). We keep the highest price (15,000,000) on a Mythical Beast, Wyrm Sovereign.

**[G] Mastery thresholds (proposed, unchanged from revision 1):** Z is always 1. X, C, V and F depend on rarity:

| Rarity | X | C | V | F (where present) |
|---|---|---|---|---|
| Common | 25 | 50 | 100 | — |
| Uncommon | 40 | 80 | 150 | — |
| Rare | 50 | 100 | 200 | 150 |
| Legendary | 60 | 120 | 220 | 180 |
| Mythical | 75 | 150 | 300 | 200 |

[R] Final moves typically 300–400 (§6). Our V caps at 300, inside the cap of 600 (Phase 3). [G] Our per-fruit thresholds, [U] owner approval.

### Natural (22)

| # | Name | Rarity | Price | Identity | Z | X | C | V |
|---|---|---|---|---|---|---|---|---|
| 1 | Mossgrip | Common | 5,000 | Vines that bind | Vine Lash | Root Snare | Thorn Bloom | Canopy Grip |
| 2 | Cobble Coat | Common | 8,000 | Stone skin | Pebble Toss | Hard Skin | Quarry Slam | Stone Mantle |
| 3 | Feathersnap | Common | 10,000 | Quick gusts | Wing Flick | Gust Snap | Feather Rain | Storm Plume |
| 4 | Candlewick | Common | 12,000 | Wax and flame trails | Wick Flare | Wax Trail | Ember Drip | Candle Crown |
| 5 | Brinecoil | Common | 15,000 | Salt water whip | Salt Whip | Brine Coil | Undertow | Riptide Ring |
| 8 | Shackling Thread | Uncommon | 250,000 | Sticky silk traps | Thread Snare | Web Bind | Loom Pull | Silk Cocoon |
| 9 | Mirrorpane | Uncommon | 320,000 | Reflective glass shards | Glint Shard | Reflect Pane | Prism Lance | Hall of Mirrors |
| 10 | Quill Storm | Uncommon | 400,000 | Barbed quills | Quill Toss | Quill Fan | Barb Rain | Spine Crown |
| 14 | Windtether | Rare | 650,000 | Wind pulls and anchors | Tether Gust | Pull Line | Sky Anchor | Tether Flight |
| 15 | Nightmoth | Rare | 720,000 | Dusk dust and lures | Moth Dust | Veil Drift | Lure Light | Dusk Swarm |
| 16 | Bellrope | Rare | 800,000 | Rope and bell sound | Rope Snap | Bell Toll | Chain Dance | Bell Tower |
| 18 | Ironbark | Legendary | 1,000,000 | Living wood armour | Bark Smash | Iron Root | Forest Bulwark | Heartwood |
| 19 | Crystalroot | Legendary | 1,200,000 | Crystal roots and shards | Shard Spike | Crystal Ward | Prism Rain | Geode Heart |
| 20 | Monsoonwake | Legendary | 1,400,000 | Flood and rush | Wake Lash | Monsoon Rush | Flood Coil | Monsoon Dome |
| 21 | Starmantle | Legendary | 1,600,000 | Star dust cloak | Star Dust | Constellation Cape | Meteor Rain | Nova Mantle |
| 22 | Goldtide | Legendary | 1,800,000 | Gold and treasure | Coin Toss | Treasure Wall | Hoard Pull | Midas Vault |
| 23 | Ghostloom | Legendary | 2,000,000 | Phantom weaving | Ghost Hand | Phantom Wall | Loom Drift | Spectre Veil |
| 29 | Voidbloom | Mythical | 2,500,000 | Void petals | Void Petal | Null Gaze | Hollow Bloom | Void Garden |
| 30 | Chronoweave | Mythical | 4,000,000 | Time threads | Time Snag | Slow Thread | Rewind Loom | Clock Storm |
| 31 | Bloodmarrow | Mythical | 5,500,000 | Drain and tithe | Marrow Bite | Crimson Drain | Blood Tithe | Marrow Form |
| 32 | Sunder Clay | Mythical | 7,000,000 | Clay golem form | Clay Fist | Mud Trap | Kiln Breath | Golem Form |
| 33 | Drift Anchor | Mythical | 8,500,000 | Deep sea anchor | Anchor Drop | Drift Chain | Sea Fog | Abyssal Hold |

### Elemental (11) — Elemental Reflex applies to these (§7)

| # | Name | Rarity | Price | Identity | Z | X | C | V |
|---|---|---|---|---|---|---|---|---|
| 6 | Ash Veil | Common | 9,000 | Ash and soot | Ash Puff | Cinder Veil | Soot Storm | Ashfall |
| 7 | Frost Mint | Common | 14,000 | Cold and ice | Frost Dart | Ice Shelf | Hail Wall | Glacier Bloom |
| 11 | Coral Tide | Uncommon | 280,000 | Reef and tide | Coral Jab | Reef Spray | Tidal Pulse | Coral Reef |
| 12 | Glass Dune | Uncommon | 450,000 | Molten sand glass | Dune Sweep | Glass Shard | Dune Surge | Glass Storm |
| 17 | Storm Coil | Rare | 900,000 | Lightning coil | Spark Hook | Coil Charge | Thunder Lance | Storm Crown |
| 24 | Cindermelt | Legendary | 2,100,000 | Molten glaze | Glaze Spit | Lava Pool | Molten Rain | Eruption |
| 25 | Eclipse Veil | Legendary | 2,200,000 | Shadow and night | Shadow Strike | Night Drop | Eclipse Field | Dark Crown |
| 26 | Auroraflare | Legendary | 2,300,000 | Dawn light | Aurora Lance | Light Step | Dawn Burst | Solar Crown |
| 27 | Thunderhowl | Legendary | 2,400,000 | Thunder and storm | Thunder Stomp | Bolt Dash | Storm Call | Tempest Form |
| 34 | Plasmaflow | Mythical | 10,000,000 | Plasma energy | Plasma Jet | Flux Orb | Plasma Storm | Flow Core |
| 35 | Pullwell Rift | Mythical | 11,000,000 | Gravity well | Rift Pull | Well Drag | Event Sink | Singularity |

### Beast (9) — transformation locks out swords, guns and fighting styles (§6)

| # | Name | Rarity | Price | Identity | Z | X | C | V (transform) |
|---|---|---|---|---|---|---|---|---|
| 13 | Bramble Hound | Uncommon | 550,000 | Thorned hound | Thorn Bite | Hound Leap | Pack Howl | Hound Form |
| 28 | Ember Serpent | Legendary | 2,350,000 | Fire serpent | Serpent Strike | Coil Dive | Ember Scales | Serpent Form |
| 36 | Wyrm Sovereign | Mythical | 15,000,000 | Great wyrm | Wyrm Breath | Sky Coil | Scale Armour | Wyrm Form |
| 37 | Thunderbird | Mythical | 13,000,000 | Storm bird | Talon Dive | Gale Wing | Thunder Feather | Storm Bird Form |
| 38 | Stonebull | Mythical | 9,500,000 | Horned bull | Horn Charge | Tremor Hoof | Iron Hide | Bull Form |
| 39 | Lamplynx | Mythical | 6,000,000 | Glowing lynx | Lynx Pounce | Lamp Eyes | Glow Stalk | Lynx Form |
| 40 | Ravenmask | Mythical | 4,500,000 | Raven with a mask | Raven Peck | Mask Veil | Dark Flock | Raven Form |
| 41 | Moonfox | Mythical | 3,500,000 | Moonlit fox | Fox Trick | Moon Trail | Mirror Tails | Moon Form |
| 42 | Sealion Monarch | Mythical | 3,000,000 | Sea monarch | Tide Charge | Seal Flip | Krill Storm | Monarch Form |

**Checks:** 42 fruits; 22 / 11 / 9 types; 7 / 6 / 4 / 11 / 14 rarities; every price sits inside its research band (Common is [G]). No Blox Fruit names are used. (Avoided words include Dragon, Leopard, Kitsune, Buddha, Magma, Light, Dark, Quake, Sand, Gravity.)

---

## 2. Dealer — shared stock (proposal for review)

**[R] Research (§4):** at least 3 fruits in stock; restock every 4 hours; the same on every server; a purchase equips instantly. The advanced dealer in Third Sea has 7 fruits, a 2-hour restock, and a **higher chance of >1,000,000-Beli fruits** (§4).

**[G] Restock times in WAT (Lagos, UTC+1).** Windows start at 00:00 UTC. Shown to players in WAT:

| Restock (WAT) | Restock (UTC) |
|---|---|
| 01:00 | 00:00 |
| 05:00 | 04:00 |
| 09:00 | 08:00 |
| 13:00 | 12:00 |
| 17:00 | 16:00 |
| 21:00 | 20:00 |

Every 4 hours, six times a day. The window is `floor(unix_ms / 14,400,000)`. The clock is UTC internally, and the display converts to WAT.

**[G] Selection method:**
1. Seed each window with a fixed hash of the window number, so every captain sees the same stock and a restart does not change it.
2. Pick **3 distinct fruits** per window, drawn without replacement.
3. Weight each draw by rarity, using the table in §3 (Common 45%, Uncommon 25%, Rare 14%, Legendary 10%, Mythical 6%). Within a rarity, each fruit is equally likely.

**Consistency with research rarity relationships:**
- [R] Rarity tracks price. The weights make common fruits most frequent and Mythical least frequent. This matches the rarity structure, and does not favour expensive fruits.
- [R] The advanced dealer gives a *higher* chance of >1M fruits. That implies the regular dealer does **not** boost expensive fruits. Our table does not boost them, so it is consistent.
- [U] The research gives no weights for the regular dealer. Using the gacha table is our choice. The owner decides.

**[C] Dependency:** the dealer is on the two starter islands only. The advanced dealer waits for Third Sea.

---

## 3. Gacha — rules and odds

### 3a. Mechanics — [R] (§4), implemented and locked
- Level 50 minimum. Price `25,000 + 150 × (level − 1)`: Level 50 = 32,350 (matches §4).
- Cooldown 2 hours per captain. [R] shared across gacha NPCs in the research. In our game there is one gacha, so this reduces to one cooldown per captain.
- Result: a physical fruit.
- Result-before-animation: the roll happens first. The animation only displays it. The roll takes an injected random source.
- **`GACHA.APPROVED = false`. Spinning is off.** It stays off until the roster and odds are approved.

### 3b. Odds — [G] proposal, [U] approval needed
- Rarity: Common **45%** · Uncommon **25%** · Rare **14%** · Legendary **10%** · Mythical **6%**.
- Fruit: uniform within the rarity.

| Rarity | Fruits | Chance per fruit |
|---|---|---|
| Common | 7 | 6.43% |
| Uncommon | 6 | 4.17% |
| Rare | 4 | 3.50% |
| Legendary | 11 | 0.91% |
| Mythical | 14 | 0.43% |

The research gives only a community estimate of about 0.3% for Mythical spawns (§4, §15.3). Our 6% total for the Gacha is a design choice, and is not a research figure.

### 3c. Physical-fruit decisions — [R] for Eat and Store, decided here
- **Eat:** replaces the current fruit at once (§8). The old fruit is not returned.
- **Store:** moves the fruit to inventory. One copy of each fruit by default (§8).
- **Voluntary Drop: NOT implemented.** The research says stored fruits cannot be dropped (§8), and it does not describe a voluntary drop of an unstored fruit. Decision deferred. [U]

**Inventory is not built yet.** So the Gacha cannot yet give a fruit to a player. This is a dependency.

---

## 4. Energy and cooldowns

### 4a. Existing values — [R] Phase 3 and code
- Energy max = `5 × (Melee + 19)`. Melee 1 gives 100 (`ENERGY_PER_MELEE_POINT`, `STAT_FORMULA_BASE`). Starting energy 100.
- Energy is shown in the profile ("⚡ Energy 100"). **No code spends or regenerates energy yet.**

### 4b. Costs — [G] proposal
| Move | Energy | Cooldown (turns) |
|---|---|---|
| Z | 10 | 0 |
| X | 20 | 1 |
| C | 30 | 2 |
| V (transform) | 40 | 3 |
| F | 15 | 1 |
| Basic attack | 0 | 0 |

### 4c. Cooldown meaning and timing — [G] proposal, precise (corrected in revision 3)

Revision 2 stored the table value directly and decreased it at the start of the next turn. With X = 1 that gave no wait at all: X was usable on the next turn, the same as Z. Revision 3 fixes this:

- **Table value W = turns locked after use.** X (1) is locked for one captain turn. C (2) is locked for two.
- **Stored counter c.** When a move with W > 0 is used, set c = W + 1. c = 0 means usable. A move with W = 0 never sets c.
- **Tick.** At the start of each of this captain's turns, every c > 0 goes down by 1.
- Counters do not tick during enemy turns, outside fights, or after a rejected action. All counters reset to 0 when the fight ends.
- **Zero cooldown (W = 0)** means usable every turn, if energy allows. It does not mean the move is free.

Full turn order and a worked example are in §14. The revision 2 worked example (C used on turn 1, usable on turn 3) is withdrawn. With W = 2, C is usable on turn 4.

### 4d. Energy regeneration — [U] options, NOT implemented
The earlier proposal (+10 energy every 10 minutes, capped) leaves open how it interacts with combat turns. Three options:

| Option | Rule | Effect in combat |
|---|---|---|
| A. Time-based, always | +10 per 10 min, in and out of combat | A captain regains energy while a fight is slow. Long fights favour players who wait. |
| B. Outside combat only | Regen pauses during a fight | Each fight is a fixed energy budget. Simple to reason about. |
| C. Per turn | +N energy at the end of each turn | Regen is tied to turns, so it does not depend on real time. |

**Recommendation:** option B. A fight has a fixed energy budget, and rest between fights refills it. It is the simplest rule to keep fair in a chat setting, and it matches the research's idea of energy as a resource that is spent in combat, not one that refills while fighting (§6). [G] Owner decides. [U]

**Not implemented.** No regeneration code is added until reviewed.

---

## 5. Natural spawns — shared First Sea group

**[R] (§4):** spawns every 60 minutes (45 on weekends), at random tree spots, despawn about 20 minutes (the mirror figure, §15.2), and a rarity-weighted roll.

**[G] Proposal:**
1. **One spawn per cycle.** A post goes to the First Sea group each cycle (60 min, 45 min on weekends). The post names a random tree spot.
2. **Roll at posting time,** using the §3b table. The fruit is decided when the post is made, not when someone taps.
3. **First-valid-tap claiming.** The post has a **Pick** button. The first valid tap wins. The bot runs as one process (WHATSAPP_SETUP), so the claim check and write are handled one message at a time. A claimed post cannot be claimed again.
4. **Expiry:** after 20 minutes the post changes to "withered" and cannot be claimed.

### 5a. Meaning of "one claim per captain" — clarified
- **Meaning:** each captain may claim **at most one spawn per spawn cycle**. Since there is one spawn per cycle, this means **at most one spawn fruit per captain per cycle.**
- **Reset period:** the count resets when the **next spawn cycle is posted** (every 60 min, or 45 min on weekends). It is not a daily limit.
- **Why not a daily limit:** a daily limit is a different rule and is not in the research. The research's only cap is 2 fruits per private server lifetime (§4), which is a private-server rule with no WhatsApp equivalent.
- **[U]** The owner confirms the per-cycle reading and whether the cap should be per cycle or removed.

### 5b. Preserving the original experience — [G]
The research's spawns are a free, timed reward that players chase around the map. The shared group post keeps the "something is out there now" feeling. The first-tap rule keeps the race fair in a chat.

**[C] Dependencies:** spawns need inventory (not built) and the First Sea group post (exists). Spawn points per sea (25 / 28 / 34 in §4) wait for later seas.

---

## 6. Death — [U] deferred
**[R] (§8):** dying while holding an unstored fruit loses it.
**Our death system** is not defined. No penalty is invented here. Fruit loss waits for a defined death behaviour.

---

## 7. Robux — [R] out of scope
No real-money purchase and no premium advantage. The research's Robux features (Permanent fruits, +1 Fruit Storage, the −20% gacha, and the Robux trade gap) have **no WhatsApp replacement** in this proposal, as requested. The 40% trade rule stands alone (§8).

---

## 8. Bosses — [G] deferred
**[G]** Boss fruit combat is deferred until it can use the shared combat damage model. No separate boss combat system is proposed.
- **[R] (§7):** bosses always bypass Elemental Reflex. This is a fixed research rule.
- **[C]** Fruit moves are blocked on bosses in the current code. This stays until the shared damage model exists.
- **[U]** The research has no damage formula that we can use directly (§7), so boss damage cannot be set yet.

---

## 9. Trading — [R] conflicting references, [G] recommendation

### 9a. The conflicting research references (exact)
| # | Location | Exact text |
|---|---|---|
| 1 | §4, acquisition table, Trading row | "5 trades per window [S109]" |
| 2 | §8, Trading | "**5 trades per 8-hour window** (wiki also phrases it as "5 per day" — §15.5)" |
| 3 | §14, item 7 | "5 trades/window" (no length given) |
| 4 | §15, item 5 | "The wiki states both "5 trades per 8 hours" and "5 per day (reset 11:59 PM UTC+8)" in the same page ⚠️ [S109]; historical limit was 4 before Update 17 Part 2." |

### 9b. Recommendation — [G], owner decides
**Five trades per rolling eight-hour window.**

- **[R]** The main text (§4, §8) uses a window of eight hours, not a day. "5 per day" appears only as a wiki alternative (§15.5).
- **[G] "Rolling"** is our reading. The research does not say rolling. It gives a fixed-time reset only for the "per day" phrasing (11:59 PM UTC+8).
- **Why not the daily reset:** a daily reset is a fixed clock time. It is a different rule from a window that moves with each trade. The research's wording is "window", which fits rolling better.
- **[U]** Owner confirms the window length and whether it is rolling.

**[C] Dependencies:** trading needs Second Sea (Level 700+) and inventory. Not built.

---

## 10. Decision register

### 10a. Supported by research [R] — fully specified
- Roster split 22 / 11 / 9, and rarity counts 7 / 6 / 4 / 11 / 14.
- No Beast fruit is Common or Rare.
- Rarity price bands for Uncommon and above (250k–15M).
- Dealer: at least 3 stock, 4-hour restock, identical for all captains, instant equip.
- Gacha: Level 50, price formula, 2-hour cooldown, physical fruit.
- Energy is the Melee stat, "Low energy" message, per-move cooldown.
- Eat replaces the current fruit; the old one is not returned. Store is separate from Eat.
- Bosses bypass Elemental Reflex.
- Start $100 and Cutlass $1,000 (Phase 1).

### 10b. Original Grand Seas proposals [G]
- All 42 fruit names, identities, moves and per-fruit prices within the research bands (the Common band is ours).
- Mastery thresholds per rarity; V caps at 300.
- Gacha and dealer odds (45 / 25 / 14 / 10 / 6), uniform within rarity.
- Dealer window times in WAT; window hash seeding; 3 picks without replacement.
- Energy costs and turn cooldowns; cooldown counting rules; zero-cooldown meaning.
- Spawn design: one per cycle, first-valid-tap, 20-minute expiry, one claim per captain per cycle.
- Trade window reading as rolling.

### 10c. Unresolved — owner decision [U]
1. **Economy pacing:** keep research prices and the Gacha formula (recommended, no change now). Owner confirms whether repeat farming (§12) is the intended income loop.
2. **Display name:** "Beli" or "$".
3. **Common price band** (proposed 5,000–25,000).
4. **Gacha and dealer odds** (proposed table).
5. **Regular dealer weights** (proposed: same as gacha).
6. **Energy regeneration:** option A, B or C (recommended B).
7. **Spawn cap:** keep one claim per captain per cycle, or remove.
8. **Trade window:** 5 per rolling 8 hours (recommended), or a daily reset.
9. **Voluntary Drop:** not implemented; keep deferred.
10. **Death rule:** deferred until death is defined.
11. **Boss fruit combat:** deferred until the damage model exists.
12. **Whether to approve the roster names and identities.**

### 10d. Conflicts with existing Phase 1–3 systems [C]
- **Phase 1 says the Blox Fruit stat opens on eating a fruit** ("Blox Fruit opens on eating a fruit", Phase 1 starter facts). Our code still shows the Fruit row as "Not in this version" (`statRows`). This is a real conflict. The unlock can be built before the damage model (§15). The damage effect waits for the damage model.
- **Phase 1 lists the Blox Fruit Dealer as a starter NPC.** This matches our placement on the starter islands.
- **Phase 3 `!respec` price (500 Beli) is a placeholder.** It sits in the same economy as the fruit prices. It should be set when the economy is decided (§0.4).
- **Phase 3 sword and fruit mastery caps (600).** The fruit mastery cap uses the same 600. Consistent.
- **Phase 3 energy formula** is the existing `maxEnergy`. Our energy costs are designed against it.
- **Phase 1 contract money and kill money** are the only income today. Repeats are allowed (§12).

---

## 11. Approval requested
1. Economy: keep research prices and confirm repeat-farming pacing (§0.4, §12.6).
2. Roster: approve or change the 42 identities, moves and prices (§1).
3. Dealer: approve the method and WAT times (§2).
4. Gacha odds and the dealer weights (§3b, 10c-4, 10c-5).
5. Energy costs and the regeneration option (§4, 10c-6).
6. Spawn cap reading (§5a, 10c-7).
7. Trade window (§9b, 10c-8).
8. Voluntary Drop, death and boss decisions (10c-9 to 10c-11).
9. Fruit stat unlock, label and mastery bonus (§15).
10. Gacha duplicate policy and Dealer duplicates (§13).

The full classified list (research / proposal / owner approval) is in §16.

**Nothing is implemented beyond the locked gacha mechanics. Waiting for owner approval.**

---

## 12. Economy progression audit — revision 3

Method: read `src/content/quests.js`, `src/content/rules.js`, `src/engine/levels.js` and `src/engine/gacha.js`; ran throwaway scripts outside the repo (not committed). Nothing in the game was changed.

### 12.1 Correction to revision 2
Revision 2 said the 38 contracts pay once each and treated $307,200 as the ceiling. **That was wrong.**
- [R] Phase 1 research, Quest rules: "Repeats are accepted from the Quest Giver."
- [code] `acceptQuest` checks level, island and boss recovery. It does **not** check `completedQuests`. A test run completed `pirate_bandits` ($100 → $650 = $350 + 5 kills × $40), then accepted it again without error.

So contract money is repeatable. The one-time figures in §0.3 are a reference point only.

### 12.2 Inputs (existing values, none changed)
| Input | Value | Status |
|---|---|---|
| Start money | $100 | [R] Phase 1 |
| Cutlass | $1,000 | [R] Phase 1 |
| Gacha price | 25,000 + 150 × (L − 1); L50 = $32,350 | [R] Phase 4 §4 |
| Contract reward | Per completion, 350 to 20,000 (`quests.js`) | [R] Phase 1 table |
| Kill reward | $40 per kill (`KILL_BELI`) | placeholder |
| Kill EXP | 40 (`KILL_XP`); halved when 50+ levels below the enemy | placeholder |
| Level EXP | ⌈2 × L^2.3 + 84⌉ | [R] Phase 3 (community-derived) |
| Time per contract | Grind minutes per island, 2 to 14 (`GRIND_MINUTES_BY_ISLAND`) | placeholder |
| Travel | 3 minutes per island change (`TRAVEL_MINUTES`) | placeholder |
| Bosses | Excluded from repeat farming (respawn timer) | our choice |

Not included: EXP boosts, sword mastery, real-world breaks, and the Gacha 2-hour cooldown (§12.5).

### 12.3 One-time reference (not a cap)
| Item | Value |
|---|---|
| 38 contracts, one completion each | $307,200 |
| 223 kills at $40 | $8,920 |
| One full pass of everything | $316,120 |
| EXP needed to reach L10 / L30 / L50 / L100 | 1,778 / 45,382 / 241,090 / 2,381,477 |
| Level reached by EXP after one pass of contracts up to L50 | **31** |

**Reading:** one pass cannot open the Level 50 contracts, because EXP runs out first (Level 31). Levelling therefore requires repeats. The repeat rule is necessary for progression, not an optional extra.

### 12.4 Repeat-farming simulation (active farming, placeholder time model)
Both strategies start at Level 1 with $100. Each cycle the captain repeats one non-boss contract they qualify for:
- **A:** the contract with the most EXP per minute.
- **B:** the contract with the most money per minute.

| Milestone | Price | A: most EXP/min | B: most money/min |
|---|---|---|---|
| Level 10 / 20 / 30 / 50 | — | 8 min / 23 min / 41 min / 1.5 h | 8 min / 23 min / 41 min / 1.5 h |
| Level 100 | — | 5.0 h | 7.9 h |
| Level 300 | — | 1.0 day | — |
| Cutlass | $1,000 | 4 min | 4 min |
| Cheapest Dealer fruit (Mossgrip) | $5,000 | 20 min | 20 min |
| First Gacha spin (reached at L51, price $32,500) | $32,350 at L50 | **1.5 h** | **1.5 h** |
| Uncommon floor | $250,000 | 5.2 h | 4.9 h |
| Rare floor | $650,000 | 12.4 h | 11.8 h |
| Legendary floor | $1,000,000 | 19.2 h | 17.8 h |
| Mythical floor | $2,500,000 | 2.2 days | 1.8 days |
| Wyrm Sovereign (highest, Mythical Beast) | $15,000,000 | about 10–11 days (rate estimate, not simulated) | about 10–11 days |

**Reading:**
- Money is not the limit at Level 50. The 2-hour Gacha cooldown limits spins once a captain farms steadily.
- Every time above is linear in the placeholder grind and travel values. Doubling grind minutes doubles the times.
- These are active hours, not calendar time. Real pacing depends on how many sessions a player has.

### 12.5 Gacha cooldown
At the best money rate near Level 50 (about $955 per minute, about $57,000 per hour), a captain earns roughly $115,000 in one 2-hour cooldown. A spin costs about $32,000. So the cooldown, not money, is the binding limit on spins. That is the researched behaviour, and it is not changed here.

### 12.6 Economy adjustments — for owner approval only (none made)
| Option | Change | Effect | Status |
|---|---|---|---|
| 1 (recommended) | None. Keep research prices, Gacha formula and contract rewards. Confirm repeat farming is intended. | §12.4 pacing | Research-backed, except the grind placeholders |
| 2 | Raise grind minutes, or lower contract payouts | Slows every milestone | Changes Phase 1 rewards or placeholder time. Needs approval |
| 3 | A daily cap on contract money | Caps income | Not in the research. An invented rule. Not recommended |
| 4 | Raise fruit prices | Slows fruit milestones only | Conflicts with research price bands |
| 5 | Decide pacing at Second Sea planning | None now | Safe if the owner wants no change yet |

Options 2 to 4 change existing gameplay or research values. They need explicit owner approval.

---

## 13. Dealer stock and Gacha reward probabilities — separate systems

These two systems are separate. They use the same proposed weights by default, but they do not have to match. The owner can set them separately.

| | Dealer stock | Gacha spin |
|---|---|---|
| Trigger | Each 4-hour window. Same stock for every captain | A spin by a captain at Level 50+, 2-hour cooldown |
| Draws | 3 slots | 1 draw per spin |
| Repeats inside one result | **No.** The three fruits are distinct | Not applicable |
| Repeats across results | Yes, the same fruit can appear in later windows | Yes, the same fruit can drop on later spins (§13.3) |
| Rarity weights (proposed) | 45 / 25 / 14 / 10 / 6. Separate constant, same default | 45 / 25 / 14 / 10 / 6 (`PROPOSED_RARITY_WEIGHTS`) |
| Within a rarity | Uniform among fruits not yet picked | Uniform |
| Code status | **Not built** | Built, locked (`GACHA.APPROVED = false`) |

### 13.1 How the Dealer draw works (proposed)
For each of the three slots, in order:
1. Take the rarities that still have an unpicked fruit. Choose one by its weight (among those rarities only).
2. Choose one unpicked fruit in that rarity, uniformly.
3. Remove that fruit from the pool for the rest of the window.

The window is seeded from its window number, so every captain sees the same stock. Stock is shown in WAT. The window itself starts at 00:00 UTC.

### 13.2 A fruit's chance is not its per-slot weight
Because the Dealer draws three distinct fruits, the chance that a given fruit is in stock is not its gacha chance. Monte Carlo of the proposed draw (400,000 windows, script outside the repo):

| Rarity | Gacha chance per spin, per fruit | Chance a fruit is in a window's stock |
|---|---|---|
| Common (7) | 6.43% | 19.29% |
| Uncommon (6) | 4.17% | 12.46% |
| Rare (4) | 3.50% | 10.56% |
| Legendary (11) | 0.91% | 2.72% |
| Mythical (14) | 0.43% | 1.28% |

Stock totals check out: the in-stock chances sum to 3 fruits per window. **Read the Dealer and Gacha tables as separate.** The same weights do not give the same chance per fruit.

### 13.3 Duplicates
- **Dealer:** no duplicates inside one window. A fruit can return in a later window.
- **Gacha:** duplicates are possible. Each spin is an independent draw.
- **Storage limit:** the research default is **one copy of each fruit** in storage. Extra copies need the "+1 Fruit Storage" product, which costs Robux (§8). Robux is removed, and no replacement is proposed. So a duplicate Gacha result has no researched storage route. This is an **owner decision** (§16c-7). Options:
  - (a) A duplicate must be eaten at once. Only the first copy can be stored.
  - (b) Stack copies without a limit. This is not in the research.
  - (c) A storage cap set by the owner. The research gives no number, so this is our proposal.

### 13.4 Randomness and presentation
- The Gacha result is drawn by `drawGacha` before any animation. Presentation cannot change it (`src/engine/gacha.js`).
- The Dealer stock is seeded from the window number, so restarts do not reroll it.

---

## 14. Combat turn order and cooldown timing — [G] proposal

### 14.1 What the code does today (gap)
- A fruit move is one tap. `fruitUse` calls `useMove`, which checks only that the fruit is equipped and the move is unlocked. It then calls `hunt(p, bonus)`, which resolves once.
- **No energy is spent. No cooldown is set. There is no enemy turn.** A captain can use the same move on every tap without limit. Only mastery grows.
- The energy costs and cooldowns in §4b are proposals and are **not** enforced. This is a gap in the PR #34 core. It is listed for the next implementation stage. It is not changed in this revision.

### 14.2 Proposed turn order (one round = captain turn, then enemy turn)
1. **Captain turn begins.** Tick: every counter c > 0 for this captain goes down by 1.
2. **Captain acts.** One action only: a move key, or the basic attack (cost 0, W 0). Validation:
   - the move is unlocked (mastery),
   - c = 0,
   - energy ≥ cost.
   If any check fails, the action is **rejected**. The reason is shown (for example, "Low energy! 20 energy required"). Nothing changes, and no turn is used.
3. **Accepted action is paid for.** Energy goes down by the cost. If W > 0, set c = W + 1.
4. **Captain's action resolves.** The damage effect is deferred. The current placeholder is `bonus`.
5. **End check 1.** If the enemy is defeated, the captain wins. If the captain is defeated, the death rule applies (deferred, §16c-14). The fight stops.
6. **Enemy turn.** The enemy acts. Its effect is deferred (damage model). Enemy turns do not tick the captain's counters.
7. **End check 2.** Same as step 5.
8. Go to step 1 for the next captain turn.

Regeneration: none during a fight (option B, §4d). All counters reset to 0 when the fight ends.

### 14.3 Example (proposed rules)
Captain starts with energy 100. Moves: **Z** (W 0, cost 10), **X** (W 1, cost 20), **C** (W 2, cost 30).

| Turn | Tick at start | Captain action | Energy after | Counters after captain's action | Enemy |
|---|---|---|---|---|---|
| 1 | none (all 0) | X accepted | 80 | X = 2 | acts |
| 2 | X 2 → 1 (still locked) | Z accepted (W 0) | 70 | X = 1 | acts |
| 3 | X 1 → 0 (usable) | X accepted | 50 | X = 2 | acts |
| 4 | X 2 → 1 (locked) | C accepted | 20 | X = 1, C = 3 | acts |
| 5 | X 1 → 0, C 3 → 2 | X accepted (energy 20 = cost 20) | 0 | X = 2, C = 2 | acts |
| 6 | X 2 → 1, C 2 → 1 | Basic attack (cost 0) | 0 | X = 1, C = 1 | acts |
| 7 | X 1 → 0, C 1 → 0 | Basic attack (cost 0). C is usable again, but energy is 0, so C would be rejected until energy returns | 0 | X = 0, C = 0 | acts |

Check: X was locked on turn 2 only (one wait, W 1). C was locked on turns 5 and 6 (two waits, W 2), and usable on turn 7.

### 14.4 The four cases asked for
- **A move with cooldown 1 (W 1) is used.** It is used on turn N and its counter becomes 2. The enemy takes turn N. On turn N+1 the tick makes the counter 1, so the move is still locked. The enemy takes turn N+1. On turn N+2 the tick makes the counter 0, and the move is usable.
- **The opponent takes a turn.** The enemy's turn does not tick or change captain counters. Only the captain's own turn start ticks.
- **The player gets the next turn.** Ticks happen first. Then the captain chooses. A locked move is rejected with no turn used. A basic attack is always available.
- **A move with cooldown 0 (W 0) is available.** It is usable on the next captain turn if energy allows. It sets no counter and costs energy every time.

---

## 15. Fruit stat activation — compared with Phase 1 and Phase 3

### 15.1 What the research says
- **Phase 1** (starter facts): "Stats: only Melee and Defense take points on a new character. Sword, Gun and Blox Fruit are padlocked. Blox Fruit opens on eating a fruit (fruits are out of scope)."
- **Phase 3** §4: Fruit: "+0.5 fruit damage", marked "Not in this version". Phase 3 §5: mastery pays automatic bonus stat points into Sword, Gun and Fruit.
- **Phase 4** research: fruit damage grows with the Fruit stat (+0.5 per point). The full damage formula is not established.

### 15.2 What the code does
- `statRows` shows the Fruit row with key `blox_fruit`, closed, reason "Not in this version".
- `stats` holds only `melee`, `defense` and `sword`. There is no fruit key.
- `statsMenu` offers +1 Melee, +1 Defense and +1 Sword only.
- The respec refund is `(melee − 1) + (defense − 1) + (sword − bonus)`, and it is calculated in two places (`statsMenu` and `respec`).
- Health uses only Defense, and Energy uses only Melee. Neither uses the fruit stat.

### 15.3 Sword compared with Fruit
| | Sword (built, Phase 1 + 3) | Fruit (proposed) |
|---|---|---|
| Unlock | Buying a Cutlass | Eating the first fruit (Phase 1) |
| Row open when | `owned.cutlass` | Captain has eaten a fruit (sticky, §15.4) |
| Stored in | `stats.sword` | `stats.fruit` (default 0) |
| Spend | +1 Sword from the points pool | +1 Fruit from the same pool |
| Respec | Refunded. Mastery bonus stays | Refunded. Fruit mastery bonus stays, once it exists |
| Mastery bonus | +1 Sword per 50 Sword mastery (placeholder) | Not decided (§16c-16) |
| Effect | Sword damage (not built) | Fruit damage (not built) |

### 15.4 Proposed activation (no damage system needed)
1. **Unlock.** The Fruit row opens when the captain eats their first fruit (Phase 1). The flag is set in `buyFruit` on the first eat. Store does not open it, because Store does not eat (research §8). **Sticky:** once open, it stays open if the captain later eats a different fruit. "Opens" is our reading of Phase 1. Owner confirms.
2. **Storage.** `stats.fruit` defaults to 0. Existing captains read `p.stats.fruit ?? 0`. No stored Melee or Defense value changes, so **Health and Energy do not change**.
3. **Spending.** Show "+1 Fruit" only when the row is open. Use the same `statPoints` pool. Points come from levels, as now (3 per level).
4. **Respec.** Add `+ (p.stats.fruit ?? 0)` to the refund. Change both calculations (`statsMenu` and `respec`) together. Do not refund the Fruit mastery bonus, the same rule as Sword.
5. **Label.** Rename the key `blox_fruit` to `fruit`. Show "Fruit". Until the damage system exists, the row says "(no effect yet)", so players are not misled.
6. **Effect.** The +0.5 per point is research. It is not implemented here and waits for the damage model.

### 15.5 Conflicts and tests
- **Conflict:** Phase 1 says the stat opens on eating. The code says "Not in this version". The unlock can be built now. The damage effect cannot.
- **Test impact:** `tests/progression.test.js` (about line 128) asserts "Fruits are not in this version yet" for `!spend blox_fruit`. The implementation stage will update that test. Nothing is changed now.
- **Naming:** the owner's roster rule forbids Blox Fruit names. The key and label are proposed as `fruit` and "Fruit". The owner confirms the label.

### 15.6 Dependencies
- Damage model: the stat's effect, and fruit damage in general.
- Owner decision: whether fruit mastery pays Fruit points (research §5 says mastery pays Fruit points, but does not say which mastery counts).
- Death (deferred): whether a fruit is lost on death.

---

## 16. Remaining decisions — classified

### 16a. Research-backed rules (the rule is in the research; implementation still needs approval)
1. One active fruit. Eat replaces the current fruit, and the old one is not returned (§8).
2. Store is separate from Eat. Stored fruits cannot be dropped (§8).
3. Gacha: Level 50, price 25,000 + 150 × (L − 1), 2-hour cooldown per captain, physical fruit result (§4).
4. Dealer: restocks every 4 hours, same for all captains, Beli purchase equips instantly (§4, §8).
5. Contracts can be repeated: "Repeats are accepted from the Quest Giver" (Phase 1).
6. Fruit stat opens on eating a fruit (Phase 1).
7. Energy is the Melee stat. "Low energy!" message. Each move has its own cooldown (§4).
8. Bosses bypass Elemental Reflex (§7).
9. Robux features are out of scope, and removed. (Owner rule; no replacement is proposed.)
10. Starting money $100 and Cutlass $1,000 (Phase 1).

### 16b. Original Grand Seas proposals (recommended, not approved)
1. Roster of 42 names, identities, moves and per-fruit prices inside the research bands. Common band 5,000–25,000.
2. Mastery thresholds per rarity. V cap 300.
3. Gacha odds 45 / 25 / 14 / 10 / 6, uniform within a rarity.
4. Dealer method: 3 distinct fruits per window, seeded per window, WAT display.
5. Energy costs, wait values W, the stored counter rule (c = W + 1), ticks and rejection rules (§4b, §14).
6. Energy regeneration option B (outside combat only).
7. Spawn design: one per cycle, first valid tap, 20-minute expiry, one claim per captain per cycle.
8. Trade window: 5 per rolling 8 hours.
9. Fruit stat: sticky unlock, "+1 Fruit", respec refund, "(no effect yet)" label (§15).
10. Repeat-farming analysis (§12) uses the placeholder grind minutes. It is an analysis, not a rule.

### 16c. Owner approval required
1. **Economy pacing**: keep research prices and the Gacha formula, and accept the repeat-farming pacing in §12.4. Or choose an option in §12.6.
2. **Currency display**: "$" or "Beli".
3. **Common price band**: 5,000–25,000 (proposal).
4. **Gacha odds** (§3b).
5. **Dealer weights**: same as Gacha, or a separate table (§13).
6. **Dealer duplicates**: no duplicates within a window (recommended, §13.3).
7. **Gacha duplicate policy** when storage holds one copy each (§13.3 a, b or c).
8. **Dealer timezone**: UTC windows, shown in WAT. Confirm WAT. The owner's location is Port Harcourt, Nigeria (UTC+1).
9. **Energy regeneration**: A, B or C (§4d).
10. **Energy costs and wait values W** (§4b, §14).
11. **Spawn cap**: one claim per captain per cycle, or no cap (§5a).
12. **Trade window**: rolling 8 hours, or a daily reset (§9b).
13. **Voluntary Drop**: the owner named Drop. The research has no rule for dropping an unstored, unequipped fruit. Stored fruits cannot be dropped (§8). Define it or keep it out.
14. **Death**: whether a fruit is lost on death. The research says an unstored fruit is lost (§8). Deferred until death is defined.
15. **Boss fruit combat**: deferred until the damage model exists.
16. **Fruit stat**: sticky unlock (§15.4), label "Fruit", and whether fruit mastery pays Fruit points.
17. **Roster names and identities** (§1).
18. **Mastery thresholds** (§1).

### 16d. Dependencies on later phases or missing systems
- **Inventory:** needed for Store, Drop, duplicate handling and spawn rewards. Not built.
- **Damage model:** needed for fruit damage, the Fruit stat's effect, boss fights and Elemental Reflex. Not built.
- **Death behaviour:** needed for fruit loss (§16c-14).
- **Second Sea (Level 700):** trading, raids and the advanced Dealer (Third Sea).
- **Energy and cooldown enforcement:** not in the current code (§14.1). Needs owner approval before implementation.

**Nothing in this revision is implemented. Gacha stays locked. PR #34 stays open. Waiting for owner review.**
