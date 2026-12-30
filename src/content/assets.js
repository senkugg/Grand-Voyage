// Faction-selection artwork. The owner supplies final images; these paths are the only thing to change.
// Both images are composed into ONE side-by-side visual (Pirates left, Marines right) at registration.
// Supported: .png, .jpg, .jpeg — the card auto-detects the same base name with any of these
// extensions, so you can drop in faction-pirate.jpg / faction-marine.jpg without editing this file.
// Keep one image per faction. Do not change the keys (pirate, marine).
//
// Current files are TEMPORARY PLACEHOLDERS. They are AI-generated, NOT approved as final artwork.
export const FACTION_ARTWORK = {
  pirate: {
    path: 'assets/faction-pirate.png',
    status: 'PLACEHOLDER — not approved final artwork',
    alt: 'Pirate faction illustration',
    label: 'PIRATES',
    panel: 0x221317ff,
    accent: 0xf06449ff,
  },
  marine: {
    path: 'assets/faction-marine.png',
    status: 'PLACEHOLDER — not approved final artwork',
    alt: 'Marine faction illustration',
    label: 'MARINES',
    panel: 0x101c2cff,
    accent: 0x58a6ffff,
  },
};

// Layout of the combined faction visual. No new artwork is generated: only the two configured
// files above are resized and placed side by side with a vertical divider and faction labels.
export const FACTION_CARD = {
  width: 1000,
  height: 560,
  background: 0x0e1116ff,
  divider: 0xd4af37ff,
  dividerWidth: 4,
  padding: 24,
};
