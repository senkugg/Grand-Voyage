// Outbound message helpers. A message is { to, channel, text, options?, image? }.
// Menus are sent as WhatsApp buttons (see game.js withMenu/attachMenus); renderMenu is the numbered fallback only.
// `options` is kept so a future button-capable adapter can render real buttons.

export function dm(playerId, text, extra = {}) {
  return { to: playerId, channel: 'dm', text, ...extra };
}
export function general(text, extra = {}) {
  return { to: 'GENERAL', channel: 'general', text, ...extra };
}

// WhatsApp quick-reply titles are short. Placeholder markers stay in the text, not on buttons.
export function buttonTitle(label) {
  const t = String(label).replace(/ \[PLACEHOLDER\]/g, '').trim();
  return t.length <= 20 ? t : t.slice(0, 19).trimEnd() + '…';
}

// Numbered fallback, used only when buttons cannot be sent.
export function renderMenu(header, options) {
  const lines = options.map((o, i) => `${i + 1}) ${o.label}`);
  return [header, '', ...lines, '', 'Reply with a number.'].filter((l) => l !== undefined).join('\n');
}
