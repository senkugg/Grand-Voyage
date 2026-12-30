# Configuration: what lives where, and what survives a restart

Read this before deploying. The short version: **anything the bot writes into the deployed code
folder can be wiped by a redeploy.** Owner artwork and settings must live in a persistent folder.

## The four kinds of data

| Kind | Examples | Where it lives | Survives a redeploy? |
|---|---|---|---|
| **Project assets** (in Git) | `assets/faction-*.png` (placeholder art), island art templates | Repo `assets/` | Yes, but a redeploy resets them to the Git copy |
| **Owner artwork** (uploaded) | Pirate/Marine faction art, island art | `ART_DIR` (default `DATA_DIR/art`) | Yes, **if `DATA_DIR` is persistent storage** |
| **Configuration** | Sea invite links, group IDs | Host env **or** `DATA_DIR/config.json` (set with `!set`) | Yes, if `DATA_DIR` is persistent |
| **Credentials** | `PAIR_KEY`, `OWNER_PHONE`, `TURSO_TOKEN`, the WhatsApp session | Host env (never in Git, never in logs) and `DATA_DIR/wa-session.sqlite` | Env: yes. Session: only with `DATA_DIR` persistent or `TURSO_URL` set |
| **Player save data** | Captains, progress, quests, tutorial | `DATA_DIR/state.json`, mirrored to Turso if `TURSO_URL` is set | Only with persistent `DATA_DIR` or Turso |

## Why images had to be configured again after each restart

`!setart` used to save the image into the repo's `assets/` folder. That folder belongs to the deployed
code. A redeploy from GitHub restores the Git copy (the placeholder art) and the upload is gone.
The fix: owner art is written to `ART_DIR`, which defaults to `DATA_DIR/art`, and **that folder wins over the
repo copy regardless of file dates** (a fresh checkout always has a new timestamp, so date comparison
could not be trusted).

## Setting the values

**Host panel (recommended for credentials and group IDs):**
- `DATA_DIR` = a folder on persistent storage (for example `/data`). Check your host's docs for a persistent path.
- `OWNER_PHONE`, `PAIR_KEY`, `GENERAL_GROUP_JID`, `SEA1_GROUP_JID`, `SEA1_INVITE_LINK`, `SEA2_INVITE_LINK`, optional `ART_DIR`.

**In WhatsApp, private chat, as the owner (saved to `DATA_DIR/config.json`, no redeploy needed):**
- `!set` shows every setting and whether it is set. Values are never shown.
- `sea1_group` (First Sea JID) is found automatically from the saved `sea1_invite` link each time the bot connects, unless it is already set. You only need `!set sea1_group` if the lookup fails (see the bot log for `[sea1]`).
- `!groups` (owner DM only) lists the group JIDs the bot has seen since it started, so you can copy the General Group or First Sea JID into `!set`. Send any message in the group first. The list is not saved, so it empties after a restart until each group posts again.
- `!set sea1_invite https://chat.whatsapp.com/...`
- `!set sea2_invite https://chat.whatsapp.com/...`
- `!set general_group 1203...@g.us` and `!set sea1_group 1203...@g.us` (group IDs end in `@g.us`).
- `!set sea2_group ...` for the Second Sea group when it exists.

**Priority:** a host environment value always wins over `config.json`. The bot never rewrites a setting at
startup, and it never writes placeholder values. If `config.json` cannot be read, the bot refuses to save over it.

**Missing settings** produce a startup warning in the logs (names only, no values) and a neutral message to
players, never placeholder text or a fake link.

## Artwork

- Faction art: `faction-pirate` and `faction-marine` with `.png`, `.jpg` or `.jpeg`. Upload with
  `!setart pirate` or `!setart marine` (photo caption) in private chat, or place the file in `ART_DIR`.
- Island art: `ART_DIR/islands/<island-id>.png|jpg|jpeg` (for example `islands/pirate_start.jpg`).
  Without it, the island is sent as text with a log line naming the missing file.
- `!art` (owner) shows which files the bot is using and where the artwork folder is.

## Restart checklist for the owner

1. `DATA_DIR` points to persistent storage (otherwise player progress and `config.json` are lost on redeploy).
2. Run `!set` in private chat. Every setting you expect should say "set (saved)" or "set (host setting)".
3. Restart. `!set` should show the same result, and `!art` should show your uploaded images.
