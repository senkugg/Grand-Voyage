import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text } from './helpers.js';

test('a slur is refused as a captain name, with no echo to the General Group', () => {
  const { game } = makeGame({ SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' });
  say(game, 'u1', '!start', 'general'); say(game, 'u1', '1', 'general');
  for (const bad of ['Nigger', 'n1gger', 'N I G G E R', 'Faggot', 'Retard']) {
    const out = text(say(game, 'u1', bad, 'general'));
    assert.match(out, /not allowed/, bad);
    assert.doesNotMatch(out, /Welcome aboard|has joined/, bad);
  }
  assert.equal(game.state.players.u1, undefined, 'no captain created from a blocked name');
  assert.match(text(say(game, 'u1', 'Ada Ross', 'general')), /joined the Pirates/);
});

test('ordinary names with similar letters are still allowed', () => {
  const { game } = makeGame({});
  say(game, 'u2', '!start', 'general'); say(game, 'u2', '2', 'general');
  assert.match(text(say(game, 'u2', 'Cassidy Ross', 'general')), /joined the Marines/);
});

test('the invitation tells an existing member to send !tutorial', () => {
  const { game } = makeGame({ SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' });
  say(game, 'u3', '!start', 'general'); say(game, 'u3', '1', 'general');
  const out = text(say(game, 'u3', 'Ada Ross', 'general'));
  assert.match(out, /Send !tutorial here/);
});
