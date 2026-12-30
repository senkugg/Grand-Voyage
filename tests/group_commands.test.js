// Typed commands in the First Sea group must not go silent: the captain is pointed to the private chat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, say, text, register } from './helpers.js';

test('a typed command in the First Sea group gets a reply, not silence', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  const out = say(game, 'u1', '!map', 'sea1');
  assert.ok(out.length > 0, 'expected a reply');
  assert.match(text(out), /private chat/);
});

test('!island and !tutorial still work in the First Sea group', () => {
  const { game } = makeGame({});
  register(game, 'u1', '1', 'Test');
  assert.match(text(say(game, 'u1', '!island', 'sea1')), /Rustwater Cove|Bastion Quay/);
  assert.ok(text(say(game, 'u1', '!tutorial', 'sea1')).length > 0);
});
