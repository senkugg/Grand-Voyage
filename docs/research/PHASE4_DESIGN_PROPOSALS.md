# Phase 4 — Design proposals for approval

**Status: PROPOSED. Nothing here is a permanent game rule until the owner approves it.**
**PR #34 stays open and unmerged.**

Specification: `docs/research/PHASE4_ABILITY_FRUIT_REFERENCE.md` (§n).
Audit: `docs/research/PHASE4_IMPLEMENTATION_AUDIT.md`.

Each section below is marked:
- **FULLY SPECIFIED** — taken directly from the research; implemented or ready to implement.
- **PROPOSED** — our design values; needs approval.
- **DEFERRED** — depends on another phase or on a rule the research does not define.

Currency note: the research gives Beli figures. Our game uses dollars ($). Prices and the gacha price are shown in $ below. See §8 for the scale issue.

---

## 1. Roster — 42 original fruits (PROPOSED)

Structure follows the research: **22 Natural, 11 Elemental, 9 Beast**. Rarity counts: **Common 7, Uncommon 6, Rare 4, Legendary 11, Mythical 14** (FULLY SPECIFIED, §2/§5). Rarity is independent of type (§2). No Beast fruit is Common or Rare (§3, FULLY SPECIFIED).

Names, identities, moves and values below are original. No Blox Fruits names or artwork are used.

**Mastery thresholds (PROPOSED):** Z is always 1. X, C, V and F are set by rarity. Final move (V) is at most 300, inside the research's "typically 300–400" range (§6) and the Phase 3 cap of 600.

| Rarity | X | C | V | F (where present) |
|---|---|---|---|---|
| Common | 25 | 50 | 100 | — |
| Uncommon | 40 | 80 | 150 | — |
| Rare | 50 | 100 | 200 | 150 |
| Legendary | 60 | 120 | 220 | 180 |
| Mythical | 75 | 150 | 300 | 200 |

**Prices ($, PROPOSED).** Bands: Common 500–1,500 · Uncommon 2,000–5,000 · Rare 6,000–9,000 · Legendary 10,000–24,000 · Mythical 25,000–150,000. The research gives bands for Uncommon and up in Beli (§5) but no Common band, so the Common band is ours.

### Natural (22)

| # | Name | Rarity | $ | Identity | Z | X | C | V |
|---|---|---|---|---|---|---|---|---|
| 1 | Mossgrip | Common | 500 | Grows and binds with vines | Vine Lash | Root Snare | Thorn Bloom | Canopy Grip |
| 2 | Cobble Coat | Common | 700 | Hard stone skin | Pebble Toss | Hard Skin | Quarry Slam | Stone Mantle |
| 3 | Feathersnap | Common | 900 | Quick wing gusts | Wing Flick | Gust Snap | Feather Rain | Storm Plume |
| 4 | Candlewick | Common | 1,100 | Wax and flame trails | Wick Flare | Wax Trail | Ember Drip | Candle Crown |
| 5 | Brinecoil | Common | 1,300 | Salt water whip | Salt Whip | Brine Coil | Undertow | Riptide Ring |
| 8 | Shackling Thread | Uncommon | 2,000 | Sticky silk traps | Thread Snare | Web Bind | Loom Pull | Silk Cocoon |
| 9 | Mirrorpane | Uncommon | 3,000 | Reflective glass shards | Glint Shard | Reflect Pane | Prism Lance | Hall of Mirrors |
| 10 | Quill Storm | Uncommon | 4,000 | Barbed quills | Quill Toss | Quill Fan | Barb Rain | Spine Crown |
| 14 | Windtether | Rare | 6,000 | Pulls and anchors with wind | Tether Gust | Pull Line | Sky Anchor | Tether Flight |
| 15 | Nightmoth | Rare | 7,000 | Dusk dust and lures | Moth Dust | Veil Drift | Lure Light | Dusk Swarm |
| 16 | Bellrope | Rare | 8,000 | Rope and bell sound | Rope Snap | Bell Toll | Chain Dance | Bell Tower |
| 18 | Ironbark | Legendary | 10,000 | Living wood armour | Bark Smash | Iron Root | Forest Bulwark | Heartwood |
| 19 | Crystalroot | Legendary | 12,000 | Crystal roots and shards | Shard Spike | Crystal Ward | Prism Rain | Geode Heart |
| 20 | Monsoonwake | Legendary | 14,000 | Flood and rush | Wake Lash | Monsoon Rush | Flood Coil | Monsoon Dome |
| 21 | Starmantle | Legendary | 16,000 | Star dust cloak | Star Dust | Constellation Cape | Meteor Rain | Nova Mantle |
| 22 | Goldtide | Legendary | 18,000 | Gold and treasure | Coin Toss | Treasure Wall | Hoard Pull | Midas Vault |
| 23 | Ghostloom | Legendary | 20,000 | Phantom weaving | Ghost Hand | Phantom Wall | Loom Drift | Spectre Veil |
| 29 | Voidbloom | Mythical | 25,000 | Void petals | Void Petal | Null Gaze | Hollow Bloom | Void Garden |
| 30 | Chronoweave | Mythical | 40,000 | Time threads | Time Snag | Slow Thread | Rewind Loom | Clock Storm |
| 31 | Bloodmarrow | Mythical | 55,000 | Drain and tithe | Marrow Bite | Crimson Drain | Blood Tithe | Marrow Form |
| 32 | Sunder Clay | Mythical | 70,000 | Clay golem form | Clay Fist | Mud Trap | Kiln Breath | Golem Form |
| 33 | Drift Anchor | Mythical | 85,000 | Deep sea anchor | Anchor Drop | Drift Chain | Sea Fog | Abyssal Hold |

### Elemental (11) — Elemental Reflex applies to these (§7)

| # | Name | Rarity | $ | Identity | Z | X | C | V |
|---|---|---|---|---|---|---|---|---|
| 6 | Ash Veil | Common | 1,000 | Ash and soot | Ash Puff | Cinder Veil | Soot Storm | Ashfall |
| 7 | Frost Mint | Common | 1,400 | Cold and ice | Frost Dart | Ice Shelf | Hail Wall | Glacier Bloom |
| 11 | Coral Tide | Uncommon | 2,500 | Reef and tide | Coral Jab | Reef Spray | Tidal Pulse | Coral Reef |
| 12 | Glass Dune | Uncommon | 3,500 | Molten sand glass | Dune Sweep | Glass Shard | Dune Surge | Glass Storm |
| 17 | Storm Coil | Rare | 9,000 | Lightning coil | Spark Hook | Coil Charge | Thunder Lance | Storm Crown |
| 24 | Cindermelt | Legendary | 21,000 | Molten glaze | Glaze Spit | Lava Pool | Molten Rain | Eruption |
| 25 | Eclipse Veil | Legendary | 22,000 | Shadow and night | Shadow Strike | Night Drop | Eclipse Field | Dark Crown |
| 26 | Auroraflare | Legendary | 23,000 | Dawn light | Aurora Lance | Light Step | Dawn Burst | Solar Crown |
| 27 | Thunderhowl | Legendary | 24,000 | Thunder and storm | Thunder Stomp | Bolt Dash | Storm Call | Tempest Form |
| 34 | Plasmaflow | Mythical | 100,000 | Plasma energy | Plasma Jet | Flux Orb | Plasma Storm | Flow Core |
| 35 | Pullwell Rift | Mythical | 120,000 | Gravity well | Rift Pull | Well Drag | Event Sink | Singularity |

### Beast (9) — transformations lock out swords, guns and fighting styles while active (§6, FULLY SPECIFIED)

| # | Name | Rarity | $ | Identity | Z | X | C | V (transform) |
|---|---|---|---|---|---|---|---|---|
| 13 | Bramble Hound | Uncommon | 5,000 | Thorned hound | Thorn Bite | Hound Leap | Pack Howl | Hound Form |
| 28 | Ember Serpent | Legendary | 23,500 | Fire serpent | Serpent Strike | Coil Dive | Ember Scales | Serpent Form |
| 36 | Wyrm Sovereign | Mythical | 150,000 | Great wyrm | Wyrm Breath | Sky Coil | Scale Armour | Wyrm Form |
| 37 | Thunderbird | Mythical | 135,000 | Storm bird | Talon Dive | Gale Wing | Thunder Feather | Storm Bird Form |
| 38 | Stonebull | Mythical | 110,000 | Horned bull | Horn Charge | Tremor Hoof | Iron Hide | Bull Form |
| 39 | Lamplynx | Mythical | 95,000 | Glowing lynx | Lynx Pounce | Lamp Eyes | Glow Stalk | Lynx Form |
| 40 | Ravenmask | Mythical | 75,000 | Raven with a mask | Raven Peck | Mask Veil | Dark Flock | Raven Form |
| 41 | Moonfox | Mythical | 60,000 | Moonlit fox | Fox Trick | Moon Trail | Mirror Tails | Moon Form |
| 42 | Sealion Monarch | Mythical | 45,000 | Sea monarch | Tide Charge | Seal Flip | Krill Storm | Monarch Form |

**Open:** the research gives no per-fruit values for the whole roster, so these values are ours. Each one needs approval before it becomes a rule.

---

## 2. Dealer stock — shared rotation (PROPOSED, method for review)

**FULLY SPECIFIED (§4):** at least 3 fruits in stock; restock every 4 hours; identical on every server (= for every captain); instant equip on purchase.

**Proposed method:**
1. **Window:** `window = floor(unix_ms / 14,400,000)`. Windows start at 00:00, 04:00, 08:00 … UTC. Nigeria is UTC+1, so the stock changes at 01:00, 05:00, 09:00 … local time. **Decision for owner:** keep UTC or use Lagos time.
2. **Seed:** a fixed hash of `window` (for example SHA-256 of `"dealer:" + window`, first 8 bytes as the seed). The same window gives the same stock for every captain and every restart, with no stored state needed.
3. **Selection:** pick **3 distinct fruits** per window (the research minimum). Weight by rarity using the approved odds table in §3, so common fruits show up more often. Draw without replacement.
4. **Prices:** the normal fruit price from §1. No discounts.
5. **Advanced dealer (Third Sea, FULLY SPECIFIED §4):** 7 stock, 2-hour window. Not built in this stage.

**Dependency:** the dealer lives on starter islands only until Phase 2 and 3 seas exist.

---

## 3. Gacha — rules and odds

### 3a. Mechanics — FULLY SPECIFIED (§4), implemented in this stage

- **Level 50 minimum.**
- **Price:** `25,000 + 150 × (level − 1)`. Check: level 50 = 25,000 + 150 × 49 = **32,350** ✓ (matches §4 and Phase 3).
- **Cooldown:** 2 hours per captain (the research says shared across all gacha NPCs; in our game that means one cooldown per captain, however many gacha NPCs exist).
- **Result:** a physical fruit (not equipped).
- **Odds:** not published by the developers in the research (§4, §15.3). **Our odds are PROPOSED below.**

### 3b. Odds — PROPOSED, for approval

Two steps, both public to players:

| Step | Rule |
|---|---|
| 1. Rarity | Common **45%** · Uncommon **25%** · Rare **14%** · Legendary **10%** · Mythical **6%** |
| 2. Fruit | Uniform within the rarity group |

Per-fruit odds that follow from this:

| Rarity | Fruits | Share per fruit |
|---|---|---|
| Common | 7 | 6.43% each |
| Uncommon | 6 | 4.17% each |
| Rare | 4 | 3.50% each |
| Legendary | 11 | 0.91% each |
| Mythical | 14 | 0.43% each |

The research gives a community estimate of about 0.3% for Mythical in natural spawns (§4, §15.3). Our 6% total is a design choice, not a research figure. **This needs approval.**

### 3c. Separation of result and animation — FULLY SPECIFIED (task 4)

- The fruit is drawn by `rollGacha()` **before** any animation is sent.
- The animation (GIF/video, if WhatsApp accepts it — not yet verified) only displays the drawn fruit.
- The roll takes an injected random source, so tests can control it. The animation code never touches the result.

### 3d. Status in this stage

- Gacha mechanics (level, price, cooldown, result separation) are implemented in code.
- The roll is **locked** until the owner approves the roster **and** the odds. The lock is `GACHA.APPROVED = false`.
- Inventory (eat / store) is **not** built yet, so the gacha cannot give a physical fruit to the player until the inventory exists.

### 3e. The "Drop" choice needs a decision

The research says stored fruits cannot be dropped, only eaten or traded (§8). It does not say whether an unstored fruit can be dropped voluntarily. The die-while-holding rule (§8) is a loss, not a choice. **Decision needed:** should a freshly rolled fruit have Eat / Store / Drop, or only Eat / Store? The research supports Eat and Store only.

---

## 4. Energy and cooldowns — PROPOSED, using the Phase 3 stat system

**FULLY SPECIFIED (§6):** energy is the Melee stat; a move fails with "Low energy! [n] energy required"; each move has its own cooldown.

**Existing Phase 3 values (in code):** `maxEnergy = 5 × (Melee + 19)`; starting energy 100 (`START_ENERGY`). Melee 1 gives 100 energy.

**Proposed energy cost per move:**

| Move | Energy cost | Turn cooldown (boss/contract turns) |
|---|---|---|
| Z | 10 | 0 |
| X | 20 | 1 |
| C | 30 | 2 |
| V (transform) | 40 | 3 |
| F | 15 | 1 |
| Basic attack | 0 | 0 |

**Energy regeneration (PROPOSED):** +10 energy every 10 minutes, capped at max energy. The research does not give regeneration, so this is a design value.

**Why turns, not timers (PROPOSED):** the research's cooldowns are real-time, but a chat bot acts in turns. A turn count keeps the same purpose (you cannot spam the strongest move) without needing a live clock in the middle of a fight.

**Example with Melee 1 (100 energy):** Z ×10, or X ×5, or C ×3, or V ×2 before regeneration.

**Open:** these numbers need owner approval. They are not implemented.

---

## 5. Natural spawns — shared group spawning (PROPOSED)

**FULLY SPECIFIED (§4):** spawns every 60 minutes (45 minutes on weekends); random tree spot; despawns in about 20 minutes (the wiki mirror figure; the wiki page says 25, §15.2); rarity-weighted roll; spawn points differ by sea (25 / 28 / 34 in the research).

**Proposed WhatsApp version:**
1. **Timer:** a spawn is posted to the First Sea group every 60 minutes (45 on weekends, by UTC day). The post names a random **tree spot** from the sea's list.
2. **Roll:** the fruit is drawn with the same rarity odds as the gacha (§3b) when the spawn is posted, not when someone taps.
3. **Claiming (race-safe):** the post has a **Pick** button. The first valid tap claims it. The bot runs as one process (WHATSAPP_SETUP says one replica), so the claim check and write are handled one message at a time. A claimed spawn cannot be claimed again.
4. **Expiry:** after 20 minutes the post is edited to "withered" and can no longer be claimed.
5. **One claim per captain per spawn** (proposal). The research's cap of 2 per server lifetime (§4) is a private-server rule, so it does not apply here.
6. **Claimed fruit** goes to the captain's inventory (not built yet — dependency).

**Preserving the experience:** the research's spawns are a free, timed reward you chase across the map. The group post keeps the "something is out there now" feeling, and the race rule keeps it fair.

**Open decisions:** the spawn point list per sea, and whether a spawn should mention the captain who claimed it.

**Dependency:** spawns need the inventory and the group post (the group post exists).

---

## 6. Death — DEFERRED

**Research (§8):** dying while holding an unstored fruit loses it.

**Our death system:** not defined in this game yet. No penalty is invented here. Fruit loss waits until death has a defined behaviour (what death means, what it costs, and whether it removes anything).

---

## 7. Robux — NOT IMPLEMENTED

No real-money purchase and no premium advantage. The research's Robux features (Permanent fruits, +1 Fruit Storage, −20% gacha, the Robux trade gap) have **no WhatsApp replacement proposed**, as requested. They are removed from scope.

What this leaves:
- **Permanent fruits:** not in scope.
- **Storage:** one copy of each fruit by default (FULLY SPECIFIED §8). Extra copies have no paid route. Whether extra copies are allowed at all is a decision.
- **Gacha discount:** none.
- **Trade gap:** the 40% rule stands alone (§8). The Robux-raised gap is removed.

---

## 8. Boss fights — PROPOSED adaptation

**Research (§7):** bosses always bypass Elemental Reflex. Moves are the main combat tool.

**Proposal:**
1. A boss fight is a **turn-based round**. The captain picks one action each turn: a fruit move (if unlocked and affordable), or a basic attack.
2. A move spends energy and sets its turn cooldown (§4).
3. **Elemental Reflex does not apply** to bosses, as the research says. Elemental fruits fight bosses normally.
4. **Gameplay purpose stays the same:** the strong moves (V, F) are still the expensive turns, and boss damage still comes from the fruit damage model, which is not built yet.
5. **Boss respawn** and the one-boss-at-a-time rule stay as they are (Phase 1 and 3).

**Not yet decided:** boss HP, boss damage, and the damage formula. The research has no full damage formula (§7), so these cannot be set from research. **Blocked until the damage model is designed.**

**Current code:** fruit moves are blocked on bosses. This stays until the approval above.

---

## 9. Trading — the trade limit, with the conflicting references

**The research gives different trade windows in different places.**

| Reference | Text | Where |
|---|---|---|
| §4 table, Trading row | "5 trades per window [S109]" | §4 |
| §8, Trading | "**5 trades per 8-hour window** (wiki also phrases it as "5 per day" — §15.5)" | §8 |
| §15.5, Trade limit window | "The wiki states both "5 trades per 8 hours" and "5 per day (reset 11:59 PM UTC+8)" in the same page ⚠️ [S109]; historical limit was 4 before Update 17 Part 2." | §15.5 |
| §14.7, Consolidated | "5 trades/window" (no length given) | §14 |

**Recommendation: 5 trades per 8-hour window.** Reasons:
- Both the §4 and §8 main text use a window, not a day.
- §8 gives "8-hour" as the primary phrasing, with "per day" called a wiki alternative.
- The "5 per day, reset 11:59 PM UTC+8" figure is a fixed-time reset, which is a different rule from a rolling window. It cannot be the same rule.

**Status:** the owner should confirm. Until then, trading is not built.

**Dependency:** trading needs Second Sea (Level 700+) and inventory.

---

## 10. Summary — what is what

| Area | FULLY SPECIFIED (research) | PROPOSED (needs approval) | DEFERRED (dependency) |
|---|---|---|---|
| Roster | 22/11/9 split, rarity counts, no Beast common/rare | All 42 names, identities, moves, prices, mastery | — |
| Dealer | ≥3 stock, 4 h restock, same for all, instant equip | Window anchor (UTC vs Lagos), selection method | Advanced dealer (Sea 3) |
| Gacha | L50, price formula, 2 h cooldown, physical fruit | Odds (rarity 45/25/14/10/6), uniform within rarity | Inventory (eat/store) |
| Spawns | 60/45 min, tree spots, ~20 min despawn | Group post, race-safe claim, one claim per captain | Sea spawn lists, inventory |
| Energy | Melee = energy, "Low energy" message, per-move cooldown | Costs, turn cooldowns, regen | — |
| Death | Lose unstored fruit | — | Death system not defined |
| Robux | — | Removed, no replacement | — |
| Boss | Bosses bypass Elemental Reflex | Turn-based boss moves | Damage model |
| Trade | Second Sea, 4 items, 40% gap | 5 per 8 h (recommended) | Sea 2 and inventory |

---

## 11. Currency scale — decision needed

The gacha price formula is from the research, in Beli: at level 50 it is 32,350. Our captain starts with $100 and a Cutlass costs $1,000 (`RULES.CUTLASS_PRICE`). At our current prices, a Mythical fruit ($25,000–150,000) would take far longer to earn than the research intends.

**Options:** keep the formula and the prices and accept long grinds, or scale all fruit prices and the gacha formula together to our economy. This changes balance, so it needs owner approval. The formula itself is implemented exactly as the research gives it.

---

## 12. Approval requested

1. Approve or change the roster (§1), including the identities, moves, prices and mastery thresholds.
2. Approve the dealer method and the UTC or Lagos window choice (§2).
3. Approve the gacha odds (§3b), and the Drop question (§3e).
4. Approve the energy and cooldown values (§4).
5. Approve the spawn design (§5).
6. Approve the boss adaptation (§8).
7. Confirm the trade window (§9): recommended 5 per 8 hours.
8. Decide the currency scale (§11).

Once approved, the roster and odds are written into the code and `GACHA.APPROVED` can be set to true.
