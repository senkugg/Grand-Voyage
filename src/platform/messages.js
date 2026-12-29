// Outbound message helpers. A message is { to, channel, text, options?, image? }.
// `text` already contains the numbered menu, so every adapter can show it without buttons.
// `options` is kept so a future button-capable adapter can render real buttons.

export function dm(playerId, text, extra = {}) {
  return { to: playerId, channel: 'dm', text, ...extra };
}
export function general(text, extra = {}) {
  return { to: 'GENERAL', channel: 'general', text, ...extra };
}

export function renderMenu(header, options) {
  const lines = options.map((o, i) => `${i + 1}) ${o.label}`);
  return [header, '', ...lines, '', 'Reply with a number.'].filter((l) => l !== undefined).join('\n');
}
