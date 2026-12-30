# Development Phase 1 — Final Report (Grand Voyage)

## Summary

- **Built:** a WhatsApp bot adapter for the game core, an entrypoint (`npm run wa`), and a pairing page.
  The adapter routes General Group `!start` and private-chat commands into the game.
- **Automated tests:** `npm test` → **60 tests, 60 pass, 0 fail.** The WhatsApp adapter is tested against a fake socket, not a live account.
- **Not yet done:** the bot has **not** been linked to a real WhatsApp account, and no live group has been tested. WhatsApp integration is therefore **not complete**. See the live checklist in `WHATSAPP_SETUP_AND_TESTING.md`.
- **Not started:** Development Phase 2.

## 1. What is connected to WhatsApp (code level)

| Piece | Status |
|---|---|
| Inbound routing (General Group, other groups ignored, private chat) | Built; unit-tested with simulated Baileys messages. Not observed on a live account. |
| Outbound sends (text, combined faction card + interactive buttons, arrival notices), per-chat queue, 450 ms spacing, 25 s timeout | Built; unit-tested with a fake socket and Baileys' interactive message builder. |
| Duplicate-message protection (same message id processed once) | Built; tested. |
| Session link, QR pairing page, reconnects, creds persistence | Reused pattern (see §2); not yet run against WhatsApp in this build. |
| `/health` counters (no secrets) and `/pair` key protection | Built; `/health` 200, `/pair` 404 without key or with wrong key, page loads with key — tested locally. |
| Optional Turso durable mirror | Built; **untested** (no database). |

## 2. Existing code reused and new code

**Reused from the game core (unchanged in behaviour):** `src/game.js` command router; `src/engine/*`
(levels, player, world); `src/content/*` (islands, quests, rules, assets); `src/platform/invites.js`,
`messages.js`, `store.js` (JSON store with atomic write).

**Reused as a pattern from the earlier `soul-gacha-bot` (copied, then renamed; needs your approval):**
- `src/platform/wa/session.js` — Baileys 7 session, reconnect state machine, 440/401 handling, SQLite auth state.
- `src/platform/wa/pairServer.js` — pairing page with streamed QR and `/health`.
- `src/platform/wa/store.js` — Turso/file store and debounced mirror, restore-if-missing.
- The soul-gacha project itself was **not** modified and is not used as a base.

**New (this phase):**
- `src/platform/wa/adapter.js` — WhatsApp adapter written for this game (about 200 lines; the soul-gacha adapter was 454 and tied to its command set, so it was not copied).
- `src/wa.js` — entrypoint wiring the game, store, session and pairing page.
- `src/content/assets.js` — faction image paths in one place, so owner images can be swapped in.
- `tests/wa_adapter.test.js` — 15 adapter tests.
- `tests/assets.test.js` — checks that the faction images exist and are marked placeholder.
- `WHATSAPP_SETUP_AND_TESTING.md` — setup, limits, command list and live test checklist.
- `src/cli.js` — local console tool (development aid only; **not** the deliverable).

## 3. Commands that work in WhatsApp (code-verified; live checks pending)

- **General Group:** `!start` (ONE combined faction card + welcome + two tappable buttons; 1/2 text replies still work), `!help`, `!profile <name>`. Other `!` commands get a redirect to private chat.
- **Private chat:** numbered menus, `!help`, `!island`, `!map`, `!quest`, `!hunt <1–10>`, `!stats`, `!travel`, `!home`, `!sea`, `!tutorial`, `!profile`. Arrival notices are pushed by a 10-second timer.
- **Registration:** faction (1 or 2), then captain name, both sent in the General Group by the same player.

## 4. Gameplay scope (First Sea)

Implemented in the game core and covered by tests: registration with Pirate or Marine starter
experiences; 16 First Sea islands with level bands; 38 quests with counts, EXP and Beli from the
research; hunting; 12 bosses with a cooldown; level-ups (3 stat points per level) to the 700 cap; stat
spending; shops and boat claim; travel with a timer and sea lock; Upper Skylands visit rule; Home Point
locked until Lv.30; the 4-step Sea 2 gate chain; invite links that are sent only after unlock and
placeholders when unset; profile privacy; and persistence (including refusing to load a corrupt save).

Research used: `PHASE1_FIRST_SEA.md` (§§B–D.4, E, G), `PHASE3_LEVELS_STATS.md` (XP formula
`ceil(2·L^2.3+84)`, verified: L1 = 86; EXP sum to level 700 ≈ 1.48 B, which conflicts with the Phase 1 table's 3.32 B, flagged).

## 5. Tests and results

`npm test` → **60 pass, 0 fail** (`node --test tests/*.test.js`, Node 22.22.3).

- Game rules (success and failure): registration, faction and name rules, shops, travel, map, Home Point,
  quests, boss cooldown, death from a too-strong enemy, sea gate refusals, invite access control,
  one-time Sea 2 unlock, persistence and corruption refusal.
- WhatsApp adapter (fake socket): group vs other group vs private routing, LID identity mapping, ignored
  message types, registration through the group, private profile reply, dedupe, missing image fallback,
  send failure (queue continues), send timeout, game exception fallback, no socket, tick notices.
- Pairing page (run locally, outside the tests): `/health` 200; `/pair` 404 without or with wrong key; 200 with key.

Earlier notes listed 43 tests and 15 failures. The current suite is 60 tests with 0 failures. The
earlier failing cases were fixed in the last session (`game.js` was patched, and `assets.js` and its test
were added); I did not re-derive the root cause in this session.

## 6. Incomplete items

1. **Live WhatsApp connection not run.** Pairing, group join, real message flow, and reconnect after restart are untested (checklist §5 of the setup file).
2. **Turso durable mirror** untested against a real database.
3. **LID identity mapping** taken from Baileys type definitions, not observed live.
4. **Placeholder content:** island, giver, enemy and boss names; the combat win margin, travel time, kill rewards and respawn are placeholders because research does not define them.
5. **Faction images** are temporary AI placeholders; the owner will supply final files.
6. **Not built:** Communities, member management, group creation, buttons/interactive messages (text numbered menus only), Gun and Blox Fruit stat rows (out of Phase 1), Sea 2 content.
7. **Dedicated bot account and host** are not provisioned.

## 7. WhatsApp and API limits

- **Baileys (used):** unofficial. Its own documentation says use may violate WhatsApp's Terms of Service, and accounts can be banned or restricted. Use a dedicated test account.
- **Official Groups API (not used):** per secondary sources found in research (not re-verified), Official Business Accounts only, 8 participants, invite-only, cannot run existing groups or Communities. This does not fit the General Group design.
- **Communities:** invite and member-management behaviour was **not verified**. This build does not automate it and does not claim it.
- **Operational:** run exactly one replica (two sessions evict each other); without `TURSO_URL`/`TURSO_TOKEN`, state is lost on ephemeral hosts.
- **Message rate:** sends are spaced, but there is no formal rate-limit guarantee from WhatsApp; burst behaviour is a risk to test on the bot account.

## 8. Decisions that need your approval

1. **Connection route:** Baileys (unofficial, ban risk) versus the official API (not suitable as described). Approve Baileys on a dedicated account, or choose another route.
2. **Reuse of soul-gacha modules:** `session.js`, `pairServer.js` and `store.js` were copied and renamed as patterns. Approve keeping copies, or ask for a rewrite.
3. **Faction selection:** RESOLVED — real Baileys native-flow quick-reply buttons (Choose Pirates / Choose Marines) on a single combined side-by-side card with welcome text; numbered replies kept as a text fallback.
4. **Placeholder names:** replace all island, giver, enemy and boss names with owner-approved original names.
5. **Home Point at Lv.30:** the research does not confirm First Sea behaviour; confirm.
6. **XP and HP/Energy:** adopt the research formula (note the 1.48 B vs 3.32 B conflict and the HP/Energy contradiction in PHASE3), or set original values.
7. **Combat resolution, respawn, travel time, kill rewards, win margin:** placeholders to be decided.
8. **Community automation:** not in scope until the Community limits are verified; confirm.

## 9. Run and test

```bash
cd game
npm install
npm test                       # 60 automated tests
npm run play                   # local console simulation (not WhatsApp)
export PAIR_KEY="<24+ random chars>"
npm run wa                     # WhatsApp bot: open /pair?key=$PAIR_KEY and scan the QR
```

Full setup, environment variables, command list, and the live checklist are in
`WHATSAPP_SETUP_AND_TESTING.md`.
