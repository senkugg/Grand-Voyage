# Grand Voyage — Development Phase 1

Original WhatsApp game, Grand Voyage. Blox Fruits is the mechanics reference only. Island, NPC and enemy names are
PLACEHOLDERS pending owner approval. Not yet connected to a live WhatsApp account: see
`WHATSAPP_SETUP_AND_TESTING.md` and `DEV_PHASE1_REPORT.md`.

    cd game
    npm install
    npm test                  # 60 automated tests
    npm run play              # local console simulation (not WhatsApp)
    PAIR_KEY=<24+ chars> npm run wa   # WhatsApp bot; open /pair?key=<PAIR_KEY> to link

Faction artwork (temporary placeholders): `assets/faction-pirate.png`, `assets/faction-marine.png`.
Replace them with owner files; see `assets/README.md`.
