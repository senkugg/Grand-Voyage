# Grand Voyage — Setup, Limits and Testing Checklist (Development Phase 1)

Status: the WhatsApp adapter, entrypoint and pairing page are written and automated-tested against a
fake socket. **They have NOT yet been connected to a live WhatsApp account or group.** Until the live
checklist in §5 passes, WhatsApp integration is not complete.

## 1. Connection route and limits (read before linking any account)

| Route | What it is | Limits and risks |
|---|---|---|
| **Baileys (used here)** | Unofficial WhatsApp Web protocol client. The bot links as a companion device on a real WhatsApp account. | Not an official WhatsApp API. Automated use can get the account restricted or banned. Use a dedicated test account, not a personal one. Protocol changes can break the bot. |
| Meta WhatsApp Groups API (official) | Official route for groups. | Per secondary sources found in research (not re-verified here): Official Business Accounts only, max 8 participants, invite-only, cannot run existing groups or Communities. Not suitable for this 'General Group' design. |
| WhatsApp Communities | Not automated. | Community invite and member-management behaviour was NOT verified live in this phase. The bot does not create Communities, manage members, or add/remove people. Nothing in this build claims those abilities. |

The General Group must be an ordinary group that the bot's account is a member of. The bot does not
add members; players join the group themselves.

## 2. Requirements

- Node.js 22.13 or newer (checked here: v22.22.3). No native build step: the WhatsApp session uses
  Node's built-in `node:sqlite`, so `better-sqlite3` is not installed (it failed to compile on
  Bot-Hosting). Baileys auto-detects the driver; `npm install` has no native addon to compile.
- A dedicated WhatsApp account for the bot, with its phone available to scan the QR code.
- A WhatsApp group named for the game (the "General Group"), with the bot account as a member.
- A host that stays running. Run **exactly one** replica: two processes on one session evict each other.
- Optional durable storage: a Turso database (`TURSO_URL`, `TURSO_TOKEN`). Without it, state is only
  on local disk, which is lost on ephemeral hosts (for example, Render free tier restarts).

## 3. Setup and launch

```bash
cd game
npm install
export PAIR_KEY="$(node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))")"
export PORT=3000
npm run wa
```

1. Open `http://<host>:3000/pair?key=<PAIR_KEY>` in a browser. Scan the QR code from WhatsApp:
   Linked Devices > Link a device. The QR refreshes about every 20 seconds.
2. Watch the log for `[wa] ready`. If `GENERAL_GROUP_JID` is unset, send any message in the group;
   the log prints `group seen: <jid>`. Copy it, then set `GENERAL_GROUP_JID=<jid>` and restart.
3. `http://<host>:3000/health` returns 200 with counters (`general=set|unset rx tx txErr ignored`).
   It contains no secrets.

Optional: `SEA1_INVITE_LINK` and `SEA2_INVITE_LINK` hold real invite links. Without them the bot sends an
explicit placeholder, never a fake link.

Local console (no WhatsApp, for game-logic checks only): `npm run play`.
Automated tests: `npm test`.

## 4. Commands that the adapter routes

General Group (only these work there):
- `!start` — begin registration (ONE combined faction card with welcome, choice text and two tappable buttons; text replies 1/2 also work).
- `!help`
- `!profile <name>` — public profile of another captain.

Private chat (after registration):
- Numbered replies to menus; `!help`, `!island`, `!map`, `!quest`, `!hunt <1–10>`, `!stats`,
  `!travel`, `!home`, `!sea`, `!tutorial`, `!profile`.
- Registration steps (faction 1/2, then name) are answered in the General Group, by the same player.

### Owner-only wipe (for re-testing registration)

Set `OWNER_PHONE` in Environment (your WhatsApp number, digits only, with country code; `OWNER_JID`
is also accepted). Until one of those is set, the command is **disabled for everyone**. Then, in **private
chat with the bot**, only the owner can use:

- `!wipe` — delete your own captain (and any pending signup) so `!start` works again.
- `!wipe <captain name>` — delete that named captain and free up their name.
- `!wipe all` — delete every captain, name and pending signup.

Other players get no reply and no state change.

### Owner-only faction artwork upload

With `OWNER_PHONE` set, in **private chat** with the bot:
- Send a photo (PNG or JPG) with caption `!setart pirate` or `!setart marine` — the bot downloads and
  saves it as `assets/faction-pirate.*` or `assets/faction-marine.*`, deletes any old variant for
  that side, and clears the card cache. Then `!start` shows the new combined card.
- `!art` — shows the exact artwork files, sizes and timestamps the bot currently sees (useful for
  diagnosing uploads made through the host's file manager).

## 5. Live testing checklist (run with a test account and test group)

Mark each item PASS/FAIL with date and tester. A FAIL means the feature is not done.

| # | Test | Expected result |
|---|---|---|
| L1 | Pair via `/pair` page | Page shows QR, then "linked"; log shows `LINKED`. |
| L2 | Restart the process | Reconnects without re-pairing (session kept). |
| L3 | `!start` in General Group | ONE message: side-by-side Pirates/Marines card with divider and labels, WELCOME TO GRAND SEAS!, CHOOSE YOUR SIDE, and two tappable buttons (Choose Pirates / Choose Marines). |
| L4 | `!start` in a DIFFERENT group | No reply. |
| L5 | Tap a faction button (or reply `1`/`2`), then send a captain name in the General Group | Registration finishes; welcome and Sea 1 invite arrive privately, not in the group. |
| L6 | Invalid faction (`5`), invalid name (`x`, duplicate name) | Clear refusal; registration continues. |
| L7 | `!profile` in private chat | Own profile with Beli, level, EXP, stats. |
| L8 | `!profile <name>` in General Group | Public profile; no private fields. |
| L9 | `!help` in General Group | Help text, no game state change. |
| L10 | Any game command in General Group (e.g. `!hunt 1`) | Reply that it continues in private chat. |
| L11 | `!hunt 1` then the menu and EXP | Kill reward; level and EXP change as shown. |
| L12 | `!travel`, wait for arrival | Arrival message arrives privately without any new command. |
| L13 | Unregistered private message | Reply: type `!start` in the General Group. |
| L14 | Send the same message twice quickly (two real sends) | Each new message handled once; no doubled images. |
| L15 | Stop the bot, send a command, restart | Only commands sent while the bot is up get replies; state persists. |
| L16 | Image files replaced with owner images | Same two paths in `src/content/assets.js`; images change in the next `!start`. |
| L17 | `GET /health` | 200 with counters; no session data. |
| L18 | Burst test: 10 commands in 10 seconds | Replies are spaced (about 0.5 s apart per chat); no failures. |

Before a wider rollout, confirm the phone-number identity behaviour: a player who first writes in the
General Group and then in private chat must keep one profile (check L5 then L7).

## 6. Known limits in this build

- The live connection, pairing, group discovery and all checklist items in §5 have not been run yet.
- The Turso durable mirror is written but not tested against a real database.
- Identity mapping for LID accounts (`participantAlt`/`remoteJidAlt`) is implemented from the Baileys 7
  type definitions, not yet observed on a live account.
- Sea 2 invite behaviour is tested with placeholders only.
- Placeholder names (islands, givers, enemies, bosses) and the placeholder combat rules are listed in the
  Phase 1 report as approval items.
- Faction images are temporary AI placeholders; the owner will supply final files.
