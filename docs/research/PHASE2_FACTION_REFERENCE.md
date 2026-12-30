# Phase 2 — Pirate / Marine faction system: condensed reference

Research only. Nothing here is designed or implemented. Source IDs refer to the research report delivered by the owner (Phase 2, research stage). Blox Fruits is a design reference only; no names or assets are reused in our game.

Source tiers: **FW** first-hand · **IND** independent editorial · **WIKI** community wiki (one community = one source) · **MIR** mirrors of that wiki (never extra confirmation) · **LOW** low trust.

⚠️ = uncertain or conflicting; collected in §6.

## 1. Overview
- Two factions over one shared progression engine: **Pirates** and **Marines** [S65][S67][S71].
- Three deliberate asymmetries: (1) reputation currency (Pirates: Bounty, Marines: Honor), tracked separately; (2) social structure (Pirates may form crews; Marines are auto-allied and cannot); (3) economy of convenience (Marine boat discount and Wanted Poster money loop) [S65][S66][S68][S71].
- Shared: levels, stats, quests, islands, bosses, combat engine, free starter Dinghy, PvP unlock at Level 20 [S43][S65][S71].

## 2. Faction selection
**Project decision (owner):** the faction pick is **permanent**. No switching, no second character, no recruiter. Ways to earn money from the bot are to be explored separately. The Blox Fruits switch details below are reference only.

- Pick a side at every login (non-playable holding state first) [S01][S03][S69].
- Switching mid-game: opposite-faction recruiter NPC on the starter islands and hubs in all three seas. No documented fee. Blocked while in combat. Held temporary items are lost; level and stats are kept [S73][S77][S71].
- Known bug: switching Marine → Pirate can hide the crew button until rejoin [S71].

## 3. Reputation (Bounty / Honor), same rules both sides [S66][S70]
| Stage | Source | Cap |
|---|---|---|
| Early | Basic enemies | 250,000 |
| Mid | Bosses (25 × boss level) | 2,500,000 |
| Late | PvP only | 30,000,000 (hard cap) |

- PvP gains need the target within a level window; too large a gap pays nothing [S66][S71].
- Payout is a multiple of the loser's level; max gain 21,000 per kill [S66][S70].
- Losses: none below 2.5M; equal to gains from 2.5M to 3.99M; double at 4M+ (max 42,000) [S66].
- **Anti-farm:** the same two players can only gain or lose from each other 3 times per 72 hours [S66][S70].
- PvP buffs (players only): every 500k to 5M, then every 1M, last at 20M [S66][S70].
- Titles (Second and Third Sea only) and join announcements at 5M and 15M [S66][S67][S65] (⚠️ §6.1).

## 4. Pirates vs Marines (differences that are real)
- **Marines:** 18-step Honor rank ladder shown above the name (display only; no documented privileges). Cannot damage other Marines, except Colosseum and Temple of Time after the trials [S65].
- **Marine boats** cost less: Sloop $300 → $150, Brigade $1,000 → $600, Grand Brigade $4,000 → $2,000 (the wiki prose says "50%"; its table gives 50%/40%/50%) [S65][S68] (⚠️ §6.3).
- **Marines:** Wanted Poster quests against Pirate players (money, capped at $50,000) [S71][S65].
- **Pirates:** crews (create at Level 300; join at any level; invitations pirate-only; combined Bounty; top-100 board; titles "The Most Wanted" and "Pirate King") [S01][S67][S71]. Pirates may fight Pirates [S67].
- **Pirates:** no rank ladder (titles only) [S67].

## 5. WhatsApp implications (research only)
Likely transferable: pick-a-side with buttons; two reputation counters on the profile; level-window and rematch-limit rules as text rules; visible rank flair; poster-style contracts without a waypoint; tiered buffs. Needs adaptation: real-time PvP becomes asynchronous; boats become scheduled travel; leaderboards become commands. Do not assume: Roblox decal icons, server join messages, Robux items.

Questions for the design stage: does each faction get any mechanical advantage, or identity only? Is same-faction protection always on? What do switches cost? Does a faction aggregate score exist? How are ranks shown in messages? What are the rematch and timeout rules?

## 6. Uncertainties (⚠️)
1. 5M title mapping ("Pirate Hunter" / "Bounty Hunter") is ambiguous [S66][S67].
2. Which boats are gated by PvP kills, and by how many, conflicts across pages [S68][S75].
3. Marine speed claims conflate price with speed [S72][S65].
4. Crew creation cost and venue: a LOW page claims a Second Sea NPC and 3M Beli. Contradicted by first-hand evidence (Level 300+ button) [S01][S75].
5. Switch item-loss scope varies by source [S76][S73].
6. Wiki advantage text "pirates earn more bounty" has no mechanic behind it [S67].
7. Level-window typo: "+1.33%" likely means +33% [S67].
8. Wanted-poster reward basis conflicts (target's Bounty vs level) [S71].
9. Absences (no pirate rank ladder, no faction-wide objectives, no marine team score) are not verified in game [S65][S67].
10. Manual non-crew alliance action is implied but undocumented [S67].
11. Population skew (pirates outnumber marines) is anecdotal in numbers [S67][S77].

## 7. Scope note for Phase 2
- The Phase 1 brief put PvP in Phase 15. Bounty and Honor are PvP scores. Phase 2 scope must say whether PvP scoring is in or out.
- Blox Fruits boat lists and Marine discounts go beyond Phase 1's Dinghy-only boat rule. Adding them is new content and needs owner approval.
