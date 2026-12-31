// Typed commands in the First Sea group must not go silent: the captain is pointed to the private chat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register } from './helpers.js';

test('typed commands work in the First Sea group and reply there', () => {
  const { game } = makeGame({ SEA1_GROUP_JID: '120363000000000001@g.us', SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' });
  register(game, 'u1', '1', 'Test');
  for (const cmd of ['!map', '!stats', '!compass', '!help', '!profile']) {
    const out = say(game, 'u1', cmd, 'sea1');
    assert.ok(out.length > 0, `${cmd} gets a reply`);
    assert.ok(out.every((o) => o.channel === 'sea1'), `${cmd} replies in the group`);
    assert.doesNotMatch(text(out), /private chat/);
  }
});

test('!island and !tutorial still work in the First Sea group', () => {
  const { game } = makeGame({ SEA1_GROUP_JID: '120363000000000001@g.us', SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' });
  register(game, 'u1', '1', 'Test');
  assert.match(text(say(game, 'u1', '!island', 'sea1')), /Rustwater Cove|Bastion Quay/);
  assert.ok(text(say(game, 'u1', '!tutorial', 'sea1')).length > 0);
});

// Every captain command must respond in the First Sea group. Add new commands to this list.
test('every captain command responds in the First Sea group', () => {
  const { game } = makeGame({ SEA1_GROUP_JID: '120363000000000001@g.us', SEA1_INVITE_LINK: 'https://chat.whatsapp.com/TESTLINK12345' });
  register(game, 'u1', '1', 'Test');
  const commands = ['!help', '!island', '!here', '!map', '!quest', '!abandon', '!hunt', '!stats', '!respec',
    '!spend melee 1', '!compass', '!travel', '!sail', '!sea', '!tutorial', '!profile', '!fruit'];
  for (const cmd of commands) {
    const out = say(game, 'u1', cmd, 'sea1');
    assert.ok(out.length > 0, `${cmd} gets no reply in the First Sea group`);
    assert.ok(out.every((o) => o.channel === 'sea1'), `${cmd} replies outside the group`);
  }
});
