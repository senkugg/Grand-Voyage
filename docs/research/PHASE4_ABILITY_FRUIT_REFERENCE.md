# PHASE 4 — ABILITY / BLOX FRUIT SYSTEM (research report)

**Project:** WhatsApp RPG (original; Blox Fruits used as design reference only) · **Stage:**
research only — nothing designed or implemented here. **Reference game:** Blox Fruits (Roblox),
current to **late December 2026** (post-Update 30/30.1; Venom rework announced, not yet
released at time of research). **Standing rules applied:** mirrors of the same community wiki
are never counted as independent confirmation; sources sit beside every claim; unresolved
issues are documented as uncertain (§15); WhatsApp content is implications only (§12) — no
fruit list, ability catalogue, damage formula, cooldown, price or acquisition table is proposed
for our game here.

**Source tiers:** **FW** first-hand · **IND** independent editorial · **WIKI** community wiki ·
**MIR** mirror of that wiki · **LOW** low-trust/outdated/contradicted/community-opinion.

---

## 1. Executive overview

Blox Fruits are consumable items that replace your character's attack set with a **fruit
moveset of 4–5 active moves (Z/X/C/V, plus F on many fruits)**, unlocked per-fruit through
**mastery** and scaled by the **Blox Fruit stat** (Phase 3) [S98][S123][S83]. The roster is
**42 fruits** as of October 2026 — **22 Natural, 11 Elemental, 9 Beast** — grouped separately
into five rarities (Common 7 … Mythical 14) [S98][S100]. The three type families differ
mechanically: **Elemental** fruits grant the conditional **Elemental Reflex** immunity pass
[S109]; **Beast** fruits transform you [S101]; **Natural** fruits have no shared passive and
carry the widest variety of utility [S98]. Ownership is strictly **one active fruit**: eating a
physical fruit replaces your current ability and the old fruit is *not* returned, while a
**Permanent fruit** (Robux) can be re-equipped forever; mastery and awakening progress persist
per fruit [S103][S102][S83]. Acquisition runs through five routes — the rotating **Dealer**
(4-hour stock), the level-scaled **Gacha** (L50+, 25,000+150×(L−1) Beli), **natural spawns**
(hourly under trees), **trading** (Second Sea+, 40% price-gap rule), and **events** [S107]
[S109][S106]. Endgame ability growth is **awakening**: 12 fruits can be awakened through
**raids** (chip → five islands → boss → Awakening Room), buying awakened moves one at a time
with **Fragments** (standard fruit = 14,500 total) [S105][S119][S120]. Rarity tracks price, not
power — reworks (Leopard→Tiger, Control rework) periodically reprice and rebalance fruits
[S114][S116].

---

## 2. Blox Fruit system overview (A)

- **What they are / purpose:** items that grant a supernatural moveset as your primary combat
  option, alongside (not instead of) fighting styles, swords and guns [S98][S123].
- **How abilities are granted:** eating or equipping a fruit activates its Z/X/C/V (+F) move
  set; individual moves unlock at that fruit's mastery thresholds (§6) and deal damage scaled
  by the Blox Fruit stat + mastery (Phase 3) [S100][S83].
- **Count:** **42 fruits** as the working count — supported by two IND pages (Oct–Dec 2026)
  [S98][S100] plus one LOW source [S97]; one IND page reports 41 (§15.1) [S99].
- **Categories:** type = **Natural (22) / Elemental (11) / Beast (9)**; rarity = **Common 7 /
  Uncommon 6 / Rare 4 / Legendary 11 / Mythical 14** — the two classifications are independent
  (a Mythical fruit can be any type) [S100][S98].
- **Vs fighting styles/swords/guns:** those are separate equipment tracks with their own
  mastery; fruits are the only source of the Z/X/C/V/F *fruit* moveset and the only items with
  a type/passive system (§3) [S124][S95].
- **Permanent vs consumable vs replaceable — three ownership states** [S103][S102]:
  1. **Physical fruit** — an inventory item: eat it, store it, or trade it; consumed on eating.
  2. **Equipped ability** — the fruit currently active on your character (one at a time).
  3. **Permanent fruit ("Perm")** — a Robux-purchased account entitlement: re-equip any time
     without owning a physical copy; can be gifted/stored as a tradeable item only *before*
     activation [S103][S105].
- **What happens on obtain/consume:** eating replaces your current ability; the previous
  physical fruit is **not** returned [S102][S104]; a Dealer **Beli** purchase also *equips
  instantly* (it does **not** add a stored item) [S107][S102]; gacha/spawn/tree fruits arrive
  as physical items you must choose to eat or store [S107].
- **Multiple fruits:** only **one ability active at a time** — dual-wielding fruits is
  impossible (confirmed by community Q&A and guides) [S104][S102]. Storage holds *other*
  physical copies (§8).
- **Key restrictions:** one active fruit; fruits cannot be dropped once stored [S111]; eating
  while intending to keep = store first (the game's own warning: "if you die before eating it,
  it will disappear from your backpack") [S109].

## 3. Fruit categories and types (B)

| Type | Count | Defining mechanic | Exceptions / notes |
|---|---|---|---|
| **Natural (Paramecia)** | 22 | **No shared passive** — each fruit plays by its own rules; widest utility/zoning/control variety (Control, Magnet, Portal, Gravity) [S98][S97] | Some Natural fruits *have* transformations (Venom, Rubber, Diamond) without being Beast; **Spider** (ex-String rename) stays Natural because it manipulates threads rather than transforming [S101] |
| **Elemental (Logia)** | 11 | **Elemental Reflex** — conditional immunity: attacks from NPCs/players **without Aura (Haki)** pass through dealing zero damage [S109][S101] | Immunity is level-gated per NPC, always bypassed by Aura, and **always bypassed by bosses** (§7) [S109]; **Dough** behaves Logia-like in practice while typed Elemental [S121] |
| **Beast (Zoan)** | 9 | **Transformation** into animal/creature/divine forms; abilities derive from the form (Dragon, Kitsune, Tiger, Buddha) [S101][S98] | No Beast fruit is Common or Rare (cheapest = Eagle) [S101]; Gas is Elemental despite transforming — transformation alone does not make a fruit Beast [S101] |

- **Category effects on progression:** awakening access is concentrated in Elemental fruits
  (§9); Beast fruits centre on transformation power spikes; Natural fruits carry the utility
  identity [S101][S105]. Acquisition, prices and rarity are **not** type-gated — every type
  spans multiple rarities [S100].
- **Mutations** (Werewolf, Empyrean, Fiend) are alternate visual/ability variants of existing
  fruits, **not** new roster entries [S97][S101].

## 4. Fruit acquisition methods (C)

| Method | Requirements & cost | Availability / randomness | Repeatable? |
|---|---|---|---|
| **Blox Fruit Dealer (Beli)** | Pay listed price (5,000 Rocket → 15,000,000 Dragon); no level gate | ≥3 fruits in stock; **restock every 4 h, identical on every server**; purchase **equips instantly** [S107][S108] | Yes, when in stock |
| **Dealer (Robux → Permanent)** | Up to 5,000 Robux; any fruit any time, even out of stock | Account entitlement, not an item [S103][S107] | Once per fruit (no duplicates) |
| **Blox Fruit Gacha (Zioles)** | **Level 50+**; **25,000 + 150×(level−1) Beli** (L50 = 32,350; L2,800 = 444,850 — matches Phase 3); −20% with Roblox Plus/Premium | Random **physical** fruit; **2 h cooldown shared across all three seas' NPCs**; odds never published by developers [S106][S105] | Yes, every 2 h |
| **Natural spawns** | Free | **Every 60 min (45 min weekends)** at a random tree spot; **despawns in ~20 min** (one wiki page says 25 — §15.3); rarity-weighted roll (estimates only: ~0.3% Mythical) [S109][S110] | Yes, per server timer; private servers cap **2 fruits per server lifetime** (anti-exploit) [S109] |
| **Trading** | Second Sea access (Level 700+); stored physical fruits or stored Perms/gamepasses | Café (2nd Sea) / Mansion (3rd Sea) only; rules in §8 [S109][S111] | 5 trades per window [S109] |
| **Events / special** | Event currency or free drops | E.g. Update 30 **Magnet Gacha** (500 Magnet Tokens, hourly Magnet enemies); Christmas free hourly fruit drops; Haunted Gacha physical Werewolf [S106][S114] | Event-limited |
| **Raids** | Raid chips (100k Beli or a physical fruit) | Physical fruits can drop from raid/boss content [S107] | Yes |

- **Advanced Fruit Dealer** (Third Sea, Mirage Island): ≥7 fruits, restock every **2 h**,
  higher chance of >1,000,000-Beli fruits, same stock across servers [S107].
- **Per-sea differences:** dealer and gacha NPCs exist in all three seas (gacha: Middle Town —
  moved from Jungle in Update 30 — Café, Mansion) [S105][S107]; spawn points scale with the
  sea (25 / 28 / 34 spots) [S109]; trading only from Second Sea [S109]; advanced dealer and
  raids are Second/Third Sea only [S107][S119].

## 5. Rarity and economic value (D)

- **Rarity classes:** Common (7) → Uncommon (6) → Rare (4) → Legendary (11) → Mythical (14)
  = 42 [S100][S97]. **Official Beli price bands track rarity** — Uncommon 250k–600k, Rare
  650k–960k, Legendary 1.0M–2.4M, Mythical 2.5M–15M [S100] — with **official prices distinct
  from trading values** [S113].
- **Rarity ≠ combat strength:** the correlation is loose — Buddha (Legendary, 1.2M) is the
  consensus premier PvE/raiding fruit while far costlier Mythicals are situational [S121];
  Smoke (Common-tier price, Elemental) is described as obsolete beyond First Sea by community
  tier sources [S122]; Light (Rare, 650k) is repeatedly called top-tier PvP [S122][S121].
  Tier lists are **community opinion, not official mechanics** (§10) [S122].
- **Purchase price vs trading value:** official Beli prices are the *only* official numbers;
  **no official trade-value list exists** — calculators/Discord lists are estimates that
  disagree with each other [S103][S113]. Demand and popularity (PvP viability, raid use)
  drive real trade prices above or below Beli price [S113][S111].
- **Values change over time:** reworks reprice fruits officially — Control rose
  **3,200,000 → 9,000,000 Beli** with its December 2025 rework [S114]; Leopard was pulled
  (Sep 2025) then replaced by Tiger (Oct 2025) [S116]; Venom was pulled from dealer stock
  pending its rework (from 31 Oct 2026) [S105].
- **Limited/event fruits:** mutations are bought with Robux *after* owning the base permanent
  fruit (Werewolf under Tiger) [S116]; event gachas award physical variants (Werewolf via
  Haunted Gacha) [S114]; removed fruits (Falcon, Leopard, Classic Dragon) no longer count in
  the roster [S101].
- **Permanent vs physical economics:** Perms are account-bound, Robux-priced, and trade at
  multiples of physical value (they widen the trade price cap — §8) [S111][S113].

## 6. Fruit abilities and movesets (E)

- **Shape of a moveset:** **4–5 active moves** bound to Z, X, C, V (and F on many fruits —
  flight/dash/utility), plus **M1 basic attacks** on some fruits (esp. transformed states)
  [S123][S98][S116]. Example — Tiger: Z Finger Revolver (Mastery 1), X Spiraling Kick (50),
  C Afterimage Assault (100), F Body Flicker (200), V Transformation (300) [S123]. Control:
  Z (1), F (75), X (150), C (250) [S99].
- **Unlock rule:** moves unlock at **that fruit's own mastery thresholds — there is no universal
  table** (community generic tables disagree; §15.4) [S124][S125][S126]. Final moves typically
  land around 300–400 mastery [S95][S123].
- **Mastery vs level:** mastery is the per-item track from Phase 3 (cap 600, permanent per
  fruit even if switched away) — character level never unlocks fruit moves [S83].
- **Cooldowns & energy:** every move has its own cooldown; using one without enough energy
  fails with "Low energy! [n] energy required" (Energy = Melee stat, Phase 3) [S85]. No
  universal cooldown numbers are published here — they are per-move design values (none
  invented).
- **Damage behaviour:** damage grows with the **Blox Fruit stat** (documented coefficient:
  +0.5 per point), with **mastery** and the move's base values also contributing (Phase 3)
  [S83] — the complete damage formula has not been established and is not asserted here.
  Boss-relative damage rules and hit-count-based mastery XP (multi-hit > single nuke) are
  documented in Phase 3/5 territory [S125].
- **Range/targeting/AoE:** fruits differ per move — AoE ground zones (Magma), projectiles
  (Tiger Z), teleports/gaps (Tiger C, Light), grabs/cutscene hits (Tiger C, Control) [S123]
  [S116]; AoE fruits (Buddha, Dough, Magma) dominate grinding/raids [S125].
- **Mobility & defence:** flight/dash moves (F) are core mobility (Light flight, Ice skating,
  Buddha leap) [S105]; defensive states include transformations with damage reduction
  (Tiger: ~20% reduction, +80% speed, cooldown −33% while transformed) [S116][S123];
  Buddha's awakened form: 8× hitbox, 55% damage reduction [S84].
- **Transformations & special states:** Beast V-moves transform (Beast/Human hybrid), locking
  out swords, guns and fighting styles until reverted [S123][S116]; meter-gated states (Tiger
  Fire Meter → Blazing Form 60 s → Overheat penalty) [S116][S123].
- **Passive vs active:** actives = the Z/X/C/V/F moves; passives = type-level (Elemental
  Reflex) or fruit-level (Tiger's meter/Blazing, Dough's near-Logia behaviour) [S109][S121].

## 7. Fruit combat mechanics (F)

- **Damage at a high level:** damage increases with the fruit stat (+0.5 per point is the
  documented coefficient), with mastery and the move's base values also contributing — these
  are known inputs, not a complete formula: the wiki publishes no full damage formula, none is
  invented here, and the exact combined relationship has not been established (Phase 3 §5)
  [S83].
- **Elemental immunity (Elemental Reflex) — exact rules** [S109][S101]:
  - Immunity activates when **your level exceeds the NPC's threshold** — for most early NPCs
    matching their level suffices; from Dark Master (175) onward you need ~2% above theirs
    (177, 192, 304…), and the gaps grow across seas.
  - **Any attacker with Aura (Haki) enabled always bypasses it** — players with Aura and many
    Second/Third Sea NPCs; some NPC attacks pierce outright (Winter Warrior, Fishman Raider,
    Factory Staff using fruits) [S109].
  - **Bosses always bypass it** [S109].
  - **Third Sea collapse:** from Baking Staff (Lv 2,250) onward *all* enemies use Aura — the
    passive stops mattering for grinding [S101].
  - PvP: versus experienced (Aura-trained) opponents immunity is effectively absent; its real
    value is First Sea PvE grinding [S121][S122] (LOW sources; direction agrees with WIKI).
- **Stuns/knockbacks/CC:** moves carry knockback (Tiger C roar), stuns (some boss/NPC attacks
  pierce *and* stun), and **Instinct-breaking** hits that counter Observation dodges — a
  PvP-defining property [S123][S116].
- **Damage over time:** ground-burn/poison-style zones (Magma, Venom family) [S121][S105].
- **Healing/shielding:** fruit-granted healing exists (Phoenix; Werewolf Blazing restores 30%
  HP) [S116]; shields/damage reduction come from states/accessories (Buddha, Leviathan Shield)
  [S84][S86].
- **Mobility/escape:** F-moves, teleports and flight are primary escape tools [S105].
- **PvE vs PvP differences:** elemental immunity functions in PvE but is Haki-bypassed in PvP
  [S109]; Instinct-breaking and combo potential decide PvP while AoE/size decides grinding
  [S116][S125]; during certain events damage stats are rebalanced **for PvE only** (players
  unaffected) [S83]; mastery XP from PvP hits works but is far slower than PvE [S125].
- **Abilities that behave differently vs NPCs/players:** immunity (above), plus per-move
  PvP balance patches (e.g. Tiger's F stopped breaking Instinct in Update 29.6) [S116].

## 8. Ownership, storage and replacement (G)

- **One active fruit at a time** — eating/equipping another switches your ability; the previous
  fruit does **not** come back as a physical item [S102][S104].
- **Progression survives replacement:** the previous fruit's **mastery and awakened-move
  progress persist per fruit** — re-equipping the same fruit restores that progress [S102]
  (consistent with Phase 3's "mastery kept even if sold and rebought" [S83]).
- **Permanent vs equipped:** a Perm is an *entitlement* (re-equip anytime via Dealer/Shop); an
  equipped ability is the *current* fruit; a stored Perm (before activation) is a *tradeable
  premium item* — three distinct states [S103][S102].
- **Storage:** physical fruits go to Inventory via **Store** (never via Eat); default = **one
  copy of each fruit**; duplicates need the **+1 Fruit Storage** product (R$400 each,
  stackable to 999) [S109][S111]. Stored fruits **cannot be dropped** — only eaten or traded
  [S111]. **Die holding an unstored fruit → it is lost** [S107][S109].
- **Dealer Beli purchases bypass storage entirely** — they equip immediately, so they can
  never be traded as items [S107][S102].
- **Trading (the replacement path):** Second Sea Café / Third Sea Mansion; both players sit at
  a table; **max 4 items per side**; **5 trades per 8-hour window** (wiki also phrases it as
  "5 per day" — §15.5); **Beli-price gap ≤ 40%** computed as (higher−lower)/higher, raisable
  to 80–100% by including Robux products; only stored fruits; Perms/gamepasses must be
  self-gifted into inventory first; a Perm *received* in trade activates instantly; no
  duplicates of Perms/gamepasses; trading added in Update 15, perm-storing since Update 17.3
  [S109][S111][S113].
- **Drop/transfer restrictions:** no dropping stored items; no off-window trades ("trust
  trades" unprotected) [S111].

## 9. Fruit awakening (H)

- **What it is:** buying **empowered (V2) versions of a fruit's individual moves** with
  Fragments after completing that fruit's raid — a per-move upgrade, not a new fruit [S119]
  [S120].
- **Which fruits:** **12 awakenable** — Flame, Ice, Light, Dark, Magma, Sand, Rumble, Dough,
  Quake, String/Spider, Buddha, Phoenix (largely Elemental; Quake+Spider Natural; Buddha+
  Phoenix Beast) [S105]; one MIR source says 11 (§15.6) [S101]; Pain/Lightning/Eagle/Control/
  Gravity use a separate "upgrade" path instead — upgrades ≠ awakenings [S105].
- **Unlock path:** Second Sea+ (L700) → **Mysterious Scientist** buys a **raid chip** —
  **100,000 Beli (2 h cooldown) or any physical fruit (no cooldown)**; hosting requires
  **Level 1,100** (guests need only sea access) → **5 islands**, boss on island 5 uses the
  fully awakened version of that fruit → finish **with the matching fruit equipped** →
  teleport to the **Awakening Room** (Church of Prophecy: under Kingdom of Rose / Floating
  Turtle) → **Mysterious Entity** sells awakened moves **one per completed raid**, in fixed
  order **Z → X → C → V → F** (Quake has 4 moves; Rumble has an extra stage) [S119][S120]
  [S105].
- **Costs:** standard per-move prices **Z 500 / F 2,000 / X 3,000 / C 4,000 / V 5,000 =
  14,500 Fragments** for a normal fruit (arithmetic verified); **Quake 17,000**; **Dough
  18,500** (F costs 6,000); **Phoenix 18,500** across 6 purchases (includes an M1 upgrade) and
  needs **400 Phoenix Mastery to unlock hosting** (guests exempt) via the Sick Scientist;
  advanced chips (Dough/Phoenix) cost 1,000 Fragments or a >1M-Beli physical fruit [S105]
  [S119][S120]. Raid completions pay 250–1,000 Fragments (fast run ≈1,000; failed runs 60 per
  island reached) — fragments also come from bosses/sea events/ships [S119][S105].
- **Partial or complete:** awakening is **per move** and can be staged forever; you can own an
  awakened move you lack the mastery to use (it stays locked until mastery catches up) [S120]
  [S105]. Awakened moves have their own mastery-to-use values (e.g. Magma: Z 1, F 10, X 45,
  C 95, V 140) [S120].
- **How awakened moves differ:** new names, higher damage/utility, and in some cases new
  behaviour (awakened M1s, flight-attacks) [S105][S118]; **permanent** once purchased; can be
  toggled between original and awakened at the **Awakenings Expert** (Café/Mansion) without
  repurchasing [S120].
- **Effects on ownership/mastery:** awakening requires *owning and equipping* the fruit; it
  grants no fruit copy; it does not touch mastery (separate track) — and per-fruit awakening
  progress persists across switches like mastery (§8) [S102][S120].
- **Raids connection only (per scope):** raids are also the fragment engine and grant direct
  character levels via raid bosses (Phase 3) [S84].

## 10. Balance and update history (I)

- **How balance happens:** continuous patch work — per-update ability buffs/nerfs (Tiger Update
  29.6, 7 Aug 2026: Z damage +30%, X speed +50%, C range +20%) [S116]; reworks that reshape
  kits (**Control** rework, 23 Dec 2025: domain/external abilities + cutscene finisher, price
  3.2M→9M) [S114]; and replacements (**Tiger replaced Leopard**, Update 28, 31 Oct 2025, same
  5M/3,000-Robux price, new Fire Meter + Blazing Form + Werewolf mutation) [S114][S116].
- **Rarity vs strength:** weakly correlated at best (§5) — price bands are design/legacy
  artefacts; the strongest PvE tool (Buddha) is mid-priced, and community tier lists routinely
  place cheap fruits above expensive ones [S121][S122].
- **Strong for PvE vs PvP (dated, community-sourced — not official):** PvE/raid consensus =
  Buddha (size/reduction), Magma (AoE+DoT), Dough [S121][S125]; PvP consensus (late 2026) =
  Light/Tiger/Dough speed-combo fruits [S122][S116]. Treat all tier claims as **opinion,
  time-stamped** [S122].
- **Specialised utility:** Portal (teleport mobility), Light (fastest flight), Buddha
  (grinding), Phoenix (healing) — utility roles persist across balance passes [S105][S121].
- **Obsolescence/role change:** Smoke described as First-Sea-only in community lists [S122];
  Dark/Flame/Light/Ice received visual+ability reworks announced December 2026 (Bulletins
  27–28) with damage/cooldowns unconfirmed at research time [S105]; **Venom full rework
  confirmed in progress** (pulled from dealer 31 Oct 2026; showcase shorts show new unawakened
  and awakened moves + M1s) [S105].
- **Update timeline (fruit-relevant):** U15 trading · U17.3 perm-storage + gacha NPC rework ·
  U27.5 Leopard pulled · U28 Tiger (31 Oct 2025) · U29 Control (23 Dec 2025) · U29.6 Tiger
  buff (7 Aug 2026) · U30 Magnet + First Sea rework (5 Sep 2026) · U30.1 current build (Dec
  2026) [S114][S117][S106].
- **Community tier lists are not mechanics** — every strength ranking here is labelled as such.

## 11. Connections to other game systems (J)

- **Character level & stats (Phase 3):** the **Blox Fruit stat** is the stat that fruit damage
  scales with (+0.5 per point is the documented coefficient; the complete formula is not
  established) [S83]; **character level** gates gacha access (L50) and price, trading (L700), raid
  hosting (L1,100), and — through Elemental Reflex thresholds — the *effectiveness* of
  Elemental fruits in PvE [S109][S119]; levels come partly from raid bosses [S84].
- **Mastery (Phase 3 → Phase 5):** per-fruit mastery unlocks that fruit's moves, feeds bonus
  damage, gates Phoenix hosting (400) and awakened-move use [S83][S120].
- **Fighting styles, swords, guns:** coexist with fruits as separate equipment/mastery tracks;
  **transformations lock them out** temporarily [S123]; accessories bridge them (Pale Scarf
  +15% fruit *and* sword damage) [S86].
- **Races:** a separate, fruit-independent system (random base race, rerollable) [S78]; race
  awakening temporarily maxes all stats (Phase 3) — race and fruit power stack but are not
  granted by each other [S83].
- **Accessories:** flat/percentage fruit-damage and survivability bonuses, one slot [S86].
- **Trading & economy:** physical fruits are the de-facto market currency (only physicals pass
  the trade window); Perms are the premium tier; gacha prices scale with level; fragments
  (from raids/events/bounties) fund awakenings [S111][S113][S105].
- **PvP & Bounty/Honor (Phase 2):** bounty is independent of fruit choice — no fruit gives
  bounty; immunity/Haki rules shape fruit-vs-fruit fights; Instinct-breaking is the
  fruit-specific PvP lever [S109][S123].
- **Raids & bosses:** awakening gate + fragment source + direct levels (above) [S119][S84].
- **Sea progression:** dealer/gacha NPCs in all seas; trading and raids open at Second Sea;
  advanced dealer in Third Sea; spawn patrol value shifts per sea (25/28/34 points) [S107]
  [S109].

## 12. WhatsApp RPG research implications (I→K) — implications only

**Could transfer directly (concept-level):**
- **One active "ability loadout" rule** with owned-but-inactive options (the physical vs
  permanent vs equipped triangle is a clean ownership model for a text game) [S103].
- **Rotating shop stock** (4-hour cycles, server-uniform) as a scheduled message/menu event;
  **random roll with price scaling by level** as a repeatable sink [S107][S106].
- **Rarity tiers as acquisition texture** — while keeping rarity and power loosely coupled
  (BF's own lesson) [S100][S121].
- **Per-ability unlock counters** (mastery) and **per-ability upgrade purchases** (awakening's
  one-buy-per-raid staging) as long-term progression spines [S119][S83].
- **Conditional defences** (immunity that specific counters bypass) — a natural asymmetric PvP
  rule for async encounters [S109].
- **Transformation states** as temporary loadout swaps with drawbacks (locked equipment,
  cooldown, overheat-style fatigue) [S116].
- **Trade window safeguards** (4-item cap, price-gap limit, no dupes, finality) as fraud/
  balance patterns for any player-to-player exchange [S111].
- **One-time event currencies and holiday drops** for seasonal engagement [S114].

**Needs substantial adaptation:** real-time aim/dash/flight moves → async targeting and
description-based resolution; per-move cooldowns → timestamp or turn gating (design-phase
decision); hit-count mastery → activity counters; live stock rotation → scheduled posts.

**Roblox-specific (exclude):** Robux pricing/gifting, gamepasses (Fruit Notifier, 2×
Mastery), private-server spawn abuse controls, UI shortcuts, real-time aiming and dodging
[S109][S125].

**Potential balance problems to flag:** single-asset monopolies (one "Buddha" dominating all
PvE); immunity mechanics that erase low-level PvP; stock randomness frustrating goal-directed
players; trade-value opacity enabling scams (BF's own problem — no official value list
[S113]); awakening costs that outpace async earning rates; transformations that trivialise
counters.

**Not decided here:** our fruit list, ability catalogue, damage/cooldown values, prices,
rarity bands or acquisition tables — design-phase material.

## 13. Connections to previous phases (L)

- **Phase 3 (levels/XP/stats):** fruit damage scales with the **Blox Fruit stat** (coefficient
  +0.5 per point; complete formula not established) and **mastery** is the same separate
  per-item track — fruit moves are unlocked by mastery, never by level [S83]. Character level
  enters the fruit system through the **gacha price formula** (25,000+150×(L−1) — cross-checks
  with Phase 3's $32,350/$444,850 figures exactly) and the L50 gate [S106][S85], plus **Elemental
  Reflex level thresholds** [S109]. No contradiction with Phase 3; the Phase 3 statement "fruit
  abilities and mastery progression need investigation in this phase" is what §6/§9 now supply.
- **Phase 2 (factions):** factions neither restrict nor grant fruit choice — both Pirates and
  Marines use fruits identically; Bounty/Honor is fruit-independent; the only faction-adjacent
  note is that marine/pirate combat identity (auto-alliance, wanted posters) interacts with
  fruit fights only through the universal PvP rules [S66]. Fragment funding of awakenings ties
  into the same fragment economy as marine boat/crew-slot sinks (Phases 2–3) [S105].
- **Phase 1 (First Sea):** the Dealer/gacha/natural-spawn locations sit inside the Phase 1
  island table (Middle Town, Pirate/Marine Starter, Jungle…) [S01][S109]; First Sea's
  Elemental-friction design (immunity working until Haki NPCs appear) matches the Phase 1
  enemy bands [S01][S109].
- **No material contradiction in any completed phase — none reopened.**

## 14. Consolidated Findings (Confidence Varies)

*Sources sit beside each item. Confidence varies by lineage: items resting mainly on the
community wiki, its mirrors or LOW sources are consolidated findings from those lineages —
not independently verified high-confidence facts (tiers in §16). Nothing was removed for low
confidence; disputes stay recorded in §15.*

1. **42 fruits** (22 Natural / 11 Elemental / 9 Beast) as of Oct–Dec 2026; rarities 7/6/4/11/14
   sum to 42 — two IND sources, with a 41-fruit IND dissent (§15.1) [S98][S100][S99].
2. Type and rarity are **independent classifications** [S100].
3. **One active fruit**; eating replaces the ability and does not return the old fruit;
   mastery/awakening progress persists per fruit [S102][S104][S83].
4. Dealer Beli buys **equip instantly**; gacha/tree fruits are **physical items** [S107].
5. Gacha: **L50+, 25,000+150×(L−1) Beli, 2 h shared cooldown, physical only, odds unpublished**
   [S106][S105].
6. Natural spawns: **hourly (45 min weekends), ~20 min despawn, tree spots, 2-fruit private-
   server cap** [S109].
7. Trading: **Second Sea+, Café/Mansion, 4 items, 5 trades/window, 40% Beli-gap rule (80–100%
   with Robux items), stored items only, no dupes** [S109][S111].
8. **Elemental Reflex**: level-gated per NPC (~2% above), **Aura always bypasses, bosses always
   bypass**, dead vs Third Sea endgame enemies [S109][S101].
9. Awakenings: raid → Awakening Room → per-move Fragment purchases in Z→X→C→V→F order;
   standard fruit **14,500 Fragments** (arithmetic verified); permanent; mastery-gated use
   [S105][S119][S120]. **The awakenable-fruit count stays uncertain: 12 by list [S105] vs
   11 per a mirror (§15.6) [S101].**
10. Fruit moves unlock at **per-fruit mastery thresholds** (Tiger 1/50/100/200/300; Control
    1/75/150/250) — no universal table [S123][S99].
11. Transformations **lock out swords/guns/fighting styles** while active [S123].
12. Official prices change with reworks (Control 3.2M→9M; Leopard→Tiger at same price) and
    **no official trade-value list exists** [S114][S113].

## 15. Uncertainties and conflicting evidence

1. **Fruit count 42 vs 41** — two IND sources say 42 (Oct–Dec 2026) [S98][S100] and one LOW
   source concurs [S97]; Beebom (IND) says 41 on the same date ⚠️ [S99] (42 kept as the
   working count; the disagreement is documented, not resolved).
2. **Despawn timer** — wiki mirror says 20 min; the wiki's own Fruit Notifier page says 25 min
   ⚠️ [S109][S101]; other sources split the same way.
3. **Natural-spawn rarity odds** — "~65% Common / ~0.3% Mythical" figures are community
   estimates; the developers publish no rates (same for the gacha) ⚠️ [S110][S106].
4. **Move-unlock thresholds** — community "generic" tables conflict with each other and with
   per-fruit data (e.g. claimed universal Z/X/C/V/F at 1/100/200/300/400 vs Tiger's
   1/50/100/200/300 vs Control's 1/75/150/250) ⚠️ — only per-fruit values are reliable
   [S124][S125][S123][S99].
5. **Trade limit window** — the wiki states both "5 trades per 8 hours" and "5 per day
   (reset 11:59 PM UTC+8)" in the same page ⚠️ [S109]; historical limit was 4 before
   Update 17 Part 2.
6. **Awakenable fruit count** — 12 by list (S105) vs "eleven" (MIR) vs thegamer's 2023
   "eleven" ⚠️ [S101][S118]; membership of Dough/Spider naming also varies by source.
7. **General mastery gate for awakening** — one LOW guide claims mastery 400 is required to
   access the awakening NPC ⚠️ [S125], contradicted by "no mastery needed to awaken Light"
   (wiki forum) [S126] and by Phoenix's *host-only* 400 requirement [S120]; treated as
   Phoenix-specific, not general.
8. **"Upgrade path" fruits** — Pain/Lightning/Eagle/Control/Gravity said to use an Admin-Panel
   upgrade route instead of awakening; single LOW source ⚠️ [S105].
9. **Removed fruits** — Falcon, Leopard, Classic Dragon marked removed (MIR) [S101]; Leopard's
   replacement by Tiger is independently confirmed [S116], Falcon/Classic Dragon less so.
10. **Trading-value dynamics** — community value lists disagree with each other by design;
    no official values exist; all "win/fair/loss" thresholds are estimates ⚠️ [S113].
11. **Venom rework & Bulletin 27/28 reworks** — announced/in progress at research time
    (Dec 2026); moveset, damage and dates unconfirmed ⚠️ [S105].
12. **Permanent-Leopard treatment** — what happened to pre-rework Perm owners is explicitly
    undocumented; no claim made ⚠️ [S115].
13. **PvP strength rankings** — all "best fruit" statements are dated community opinion,
    not mechanics ⚠️ [S122][S121].
14. **Fruit drop from raids** — stated by one guide among physical-fruit sources without a
    rate ⚠️ [S107].

## 16. Sources and source-quality classifications

**FW — first-hand:** none new this phase (Phase 1's S01 covers First Sea locations/quest flow;
referenced in §13).

**IND — independent editorial**
- **S98** progameguides — *All 42 Fruits* (15 Oct 2026) — count, types, price table.
- **S99** Beebom — *All Fruits* (15 Oct 2026) — type definitions, Control move table; says 41
  (§15.1).
- **S100** games.gg — *All Fruits: Prices, Rarities, Values* (10 Dec 2026) — rarity bands,
  type/rarity independence, price bands.
- **S103** Goomba Stomp — *Physical vs Permanent Fruits* (19 Sep 2026) — ownership states.
- **S106** timesaver.gg — *Gacha: Cost, Cooldown, Odds* (12 Dec 2026) — gacha formula/tables.
- **S107** bloxfruitscalc — *How to Get Fruits* (21 Nov 2026) — dealer/gacha/spawn mechanics.
- **S114** bloxfruits.gg — *Updates & Patch Notes* — dated rework/update history.
- **S115** calcurax — *Leopard/Tiger rework* (26 Oct 2026) — rework history, Perm ambiguity.
- **S118** thegamer — *How To Awaken A Fruit* (Dec 2023 — dated) — early awakening tables.
- **S119** bloxmeta — *Fruit Awakening Guide* (Apr 2026) — fragment source table, costs.
- **S121** switchblade gaming — *Fruits, Levelling & Combat* (26 May 2026) — type/Haki
  framing, Buddha/Magma notes.
- **S123** voxelupdates — *Tiger guide* (8 Dec 2026) — per-move mastery thresholds example.

**WIKI — community wiki (one source)**
- **S109** fandom — *Elemental · Fruit Spawn Locations · Fruit Notifier · Trading · +1 Fruit
  Storage* (extracts) — immunity rules, spawn rules, trade rules, storage.
- **S101** bffr mirror is listed below; the fandom *Beast/Awakening* pages appear only through
  mirrors this phase.

**MIR — mirrors of the wiki (repeat; never extra votes)**
- **S101** bffr — *Beast Fruits · Elemental · Raids* (extracts) — type counts/exceptions,
  awakening roster, immunity tables.
- **S111** BloxCart — *Trading guide* (15 Dec 2026; declares wiki verification).
- **S112** bloxguidesgg — *Prices 2026* (wiki-verified restatement).
- **S113** calculatorkaro — *Trade Values WFL guide* (18 Nov 2026; wiki-verified restatement).
- **S116** gamersberg — *Tiger fruit page* (MIR) — U29.6 buffs, form stats.
- **S117** bloxfruitswiki.org — *Update Log* (MIR) — update dating.
- **S120** bloxfruitsninja — *Phoenix/Magma awakening guides* (17 Nov 2026; wiki-derived) —
  per-move mastery-to-use tables, Awakenings Expert toggle.

**LOW — flagged; used only where noted**
- **S97** stanshop — fruit list (Oct 2026, shop site).
- **S102** newgame.co.jp — storage/trading explainer (lineage unverified; used only where it
  matches S103/S109).
- **S104** reddit — permanent-fruit Q&A (anecdotal).
- **S105** u7buy — gacha/awaken/trading/Bulletin 28 pages (RMT site; primary source for the
  awakening roster of 12 and Dec-2026 rework news — flagged accordingly).
- **S108** playercounter — dealer explainer.
- **S110** bloxfruit.io — spawn locations & mastery calculator (community odds/formula).
- **S122** bloxfruitstradecalculator — Logia tier list (tier-list site; opinion).
- **S124** bloxfruit.io mastery XP calculator; **S125** rblxguide mastery grind (generic
  threshold tables); **S126** fandom forum thread (awakening mastery question).

**Phase reuse (defined in those reports):** **S01** (Phase 1, FW), **S66** (Phase 2),
**S78** (Phase 1), **S83**, **S84**, **S85**, **S86**, **S95** (Phase 3).

**Mirror discipline note:** S101, S111, S112, S113, S116, S117, S120 restate the same community
wiki; no claim rests on "two sources" when both are from that list. Independent corroboration
points are S98/S99/S100/S103/S106/S107/S114/S115/S118/S119/S121/S123 (IND) and the fandom
pages (WIKI), as marked.

---

*End of Phase 4 research report. Research only — no code, no implementation, no Phase 5.*
