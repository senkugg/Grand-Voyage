# Phase 1 — First Sea reference (condensed from the Rev. E research)

Condensed from the Rev. E research document supplied by the owner (post-Update 30 data).
Claim labels: ✅ verified · ⚠️ uncertain · 💡 WhatsApp proposal. Source IDs refer to the
full research document (S##). This file keeps only what Phase 1 implementation depends on.
The full document is not stored verbatim in the repo.

## Island ladder (16 islands; quest level bands)
| Island | Band | Boss (research name) | Giver (research role) |
|---|---|---|---|
| Pirate Starter | 0–10 | none | Bandit Quest Giver |
| Marine Starter | 0–10 | none | Marine Leader |
| Jungle | 10–30 | Gorilla King (20) | Adventurer |
| Pirate Village | 30–60 | Chef, formerly Bobby (55) | Pirate Adventurer |
| Desert | 60–90 | none | Desert Adventurer |
| Frozen Village | 90–120 | Yeti (105); sea-gate cave | Villager |
| Marine Fortress | 120–150 | Vice Admiral (130) | Marine |
| Skylands (Lower) | 150–190 | none | Sky Adventurer |
| Prison | 190–250 | Warden (230) | Jail Keeper / Head Jailer; Military Detective (key) |
| Colosseum | 250–300 | none | Colosseum Quest Giver |
| Magma Village | 300–375 | Magma General (350) | The Mayor ‡ |
| Underwater City | 375–450 | Fishman Lord (425) | King Neptune |
| Upper Skylands | 450–625 | Sky Warlord (500), Lightning God (575) | Mole ‡ / Sky Quest Giver 2 ‡ |
| Fountain City | 625–700 | Cyborg (675) | Freezeburg Quest Giver ‡ |
| Middle Town (hub) | any | The Saw (100) ⚠️ timer | — (Experienced Captain, Boat Dealers, Weapons Dealer) |
| Mob Island (side, no quests, no shops) | none | Mob Boss / Mob Leader (120) ⚠️ name | — |

‡ post-Update 30 name, community-wiki only. Bossless: both starters, Desert, Colosseum, Skylands.
Compass bearings between islands disagree across sources ⚠️ (not used by the game).

## Quest rules ✅
- 38 quest rows (matches `src/content/quests.js`; level, count, XP, Beli checked row by row).
- One active quest at a time; accepting a new one replaces it.
- **Completion is automatic on the final kill. There is no turn-in.** Repeats are accepted from
  the Quest Giver.
- Starter quests: Lv 0, 5 kills, $350 + 300 XP.
- ⚠️ First-join behaviour: the research reports the first quest is pre-activated on the very
  first join, and NPC acceptance for every repeat. The owner's Phase 1 direction is NPC-driven
  acceptance for all quests, so the game does not auto-activate. See owner decisions.

## Starter facts ✅
- Lv 1, $100, Health 100, Energy 100.
- Stats: only Melee and Defense take points on a new character. Sword, Gun and Blox Fruit are
  padlocked. Blox Fruit opens on eating a fruit (fruits are out of scope).
- Sword Dealer: Katana / Cutlass, $1,000 each.
- Free Dinghy at the Boat Dealer (two sources). A paid Sloop is also mentioned.
- Starter NPCs listed by research: Boat Dealers, Luxury Boat Dealer, Sword Dealer, Blox Fruit
  Dealer (fruits: out of scope), and the opposite-faction Recruiter (defection: ⚠️).

## Home Point ✅/⚠️
- The button reads "Home Point disabled until Level 30" before Level 30 ✅.
- No Set Home Point NPC exists on any First Sea island after Update 30 ✅ (replaced by the
  Middle Town teleporter).
- ⚠️ Whether a Level 30+ player can actually set or recall a First Sea home point is unconfirmed.

## Travel & freedom
- No level gates on any First Sea island. Quest level requirements only ✅.
- The research says players can sail anywhere at any time ✅. This conflicts with the owner's
  discovery-based map direction. See owner decisions.
- Second Sea entry: Level 700, plus the sea-gate chain ✅ — Military Detective at Prison (key),
  Ice Admiral (Lv 700) behind the Frozen Village cave's brown door, then the Experienced Captain
  at Middle Town ✅.
- Upper Skylands: research says the current route is a portal in the Skylands ⚠️ (single source).
  The pre-Update 30 route was air-jump to a temple ⚠️. The game currently requires a visit to
  Cloudreach (Skylands) first, as a placeholder rule.

## PvP ✅/⚠️
- PvP unlocks at Level 20 (community wiki). PvP is Phase 15 and is not implemented.

## Not in Phase 1 (research-listed)
Fruits and Blox Fruit Dealer, Ability Teacher purchases, Recruiter defection, Greybeard raid,
Saber Expert secret, Island Secrets, Awakened Bosses, gacha, Create Crew, Refund stats.
