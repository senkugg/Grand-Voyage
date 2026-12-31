# Phase 4 — Design proposals (revision 2)

**Status: PROPOSED. NOT APPROVED FOR IMPLEMENTATION.** Nothing here changes game behaviour.
**PR #34 stays open and unmerged. Gacha stays locked (`GACHA.APPROVED = false`).**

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
| Contract (quest) reward | 350 to 8,000 Beli each, one time per contract | `src/content/quests.js` (38 rows, matches the Phase 1 research per its audit) |
| Kill | $40 per kill (`KILL_BELI`) | `src/content/rules.js` |
| Boss kill | $40 per kill, same rule (`challengeBoss`) | `src/game.js` |
| Free Dinghy | $0 (free) | Phase 1 |

**Computed from the code (`quests.js`):**
- All 38 First Sea contracts together pay **$307,200** once each.
- Contracts with level ≤ 30: $7,700. ≤ 50: **$11,200**. ≤ 100: **$38,200**. ≤ 150: $76,200. ≤ 300: $138,950.
- Money from kills is additional, at $40 each. It is small compared with contract rewards.
- Nothing is paid per day or per hour. Money comes only from play.

### 0.4 Can the research Gacha formula work with this economy?
Gacha price: `25,000 + 150 × (level − 1)`.

| Level | Gacha price | Total contract money up to that level | Price ÷ money |
|---|---|---|---|
| 50 | **$32,350** | $11,200 | 2.9× |
| 100 | $39,850 | $38,200 | 1.0× |
| 150 | $47,350 | $76,200 | 0.6× |

**Answer:** the formula works mechanically. But at Level 50 one spin costs about 3× everything a captain has earned from contracts up to that level. The economy only pays for spins from about Level 100 onward, and only if the captain spends nothing else.

The research's fruit prices are much higher still (§4, §5). The cheapest Mythical fruit costs 2,500,000 in research bands. All 38 First Sea contracts together pay $307,200, about **one-eighth** of that. The research's economy assumes income that does not exist in our game yet (later seas, bosses at higher levels, raids, and trading, §4, §8, §9).

**Recommendation (no economy change now):**
1. **Keep the research prices and the research gacha formula exactly as they are** (see §1 and §3). Do not compress them. The owner asked for this, and it keeps the Phase 4 relationships intact.
2. **Mark the fruit economy as blocked until income exists.** The Gacha, Dealer and trading become reachable only with the later-sea content that earns more. Document this, do not hide it.
3. **Decide the display name separately:** show "Beli" or keep "$". This is cosmetic. The research uses Beli (§4, §8).
4. **Decide the income design** when Second Sea is planned. Options: raise contract rewards in later seas, add a repeatable income source, or accept long saving. This is a **[U] unresolved** owner decision and has been left unchanged.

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

### 4c. How cooldowns are set, consumed and reduced — [G] proposal, precise

1. **Setting:** when a move is used, its cooldown is set to its turn value (table above). A move with cooldown 0 sets nothing.
2. **Consuming:** a move can be used only when its cooldown is **0**. Using it sets the cooldown, which then holds it.
3. **Reducing:** every cooldown of this captain goes down by **1 at the start of that captain's next turn** in the fight. A cooldown of 2 set on turn 5 is still 1 on turn 6 and 0 on turn 7, so it is usable again on turn 7.
4. **Outside combat:** cooldowns do not tick. Nothing counts down when no fight is running. The fight ends and all cooldowns reset to 0 when the fight ends.
5. **What "zero cooldown" means:** the move can be used again on the next turn with no wait. It does **not** mean the move costs nothing. Energy still applies. Z (cooldown 0) can be used every turn if energy allows.

**Worked example:** Captain with 100 energy uses C on turn 1 (energy 70, C cooldown 2). Turn 2: C cooldown 1, not usable. Turn 3: C cooldown 0, usable again. Z, with cooldown 0, is usable every turn in the meantime.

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
1. **Economy scale:** keep research prices (recommended, no change now) and accept that fruits are out of reach until later income exists, or change the economy later.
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
- **Phase 1 says the Blox Fruit stat opens on eating a fruit** ("Blox Fruit opens on eating a fruit", Phase 1 starter facts). Our code still shows the Fruit row as "Not in this version" (`statRows`). This is a real conflict. The fix waits for the damage model.
- **Phase 1 lists the Blox Fruit Dealer as a starter NPC.** This matches our placement on the starter islands.
- **Phase 3 `!respec` price (500 Beli) is a placeholder.** It sits in the same economy as the fruit prices. It should be set when the economy is decided (§0.4).
- **Phase 3 sword and fruit mastery caps (600).** The fruit mastery cap uses the same 600. Consistent.
- **Phase 3 energy formula** is the existing `maxEnergy`. Our energy costs are designed against it.
- **Phase 1 contract money** is the source of all current income. The fruit economy depends on it (§0.4).

---

## 11. Approval requested
1. Economy: keep research prices and accept the blocked state until later income exists, or change the economy (§0.4, 10c-1).
2. Roster: approve or change the 42 identities, moves and prices (§1).
3. Dealer: approve the method and WAT times (§2).
4. Gacha odds and the dealer weights (§3b, 10c-4, 10c-5).
5. Energy costs and the regeneration option (§4, 10c-6).
6. Spawn cap reading (§5a, 10c-7).
7. Trade window (§9b, 10c-8).
8. Voluntary Drop, death and boss decisions (10c-9 to 10c-11).

**Nothing is implemented beyond the locked gacha mechanics. Waiting for owner approval.**
