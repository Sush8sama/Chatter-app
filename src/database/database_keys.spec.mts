import { expect, describe, it, beforeAll, afterAll } from 'vitest';
import type { User, Channel } from './interfaces.mjs';
import { createSeparateFiles, createTestDb, deleteTestDb } from './db-helper.mjs';

const identifier = createSeparateFiles(__filename);
const testDb = createTestDb('user-key-test' + identifier);

// user
const userId = 'user@example.com';
const user: User = {
  user: userId,
  username: 'test',
  hashed_pass: 'test',
  salt: 'salt',
  channels: [],
  friends: [],
  friend_requests: [],
  invites: [],
  last_seen: 'test',
};

// channel
const channelId = '123';
const channel: Channel = {
  id: channelId,
  name: 'test',
  users: [userId],
  messages: [],
  files: [],
};

beforeAll(async () => {
  testDb.addUser(user);
  testDb.addChannel(channel);
  testDb.joinChannel(userId, channelId);
  await testDb.saveUsersAndChannels();
});

describe('Handle user keys', () => {
  it('Adds a key to the database', () => {
    const success = testDb.addKey(userId, 'publicKey', 'public');
    expect(success).toBe(true);
    let fail = testDb.addKey(userId, 'publicKey', 'public');
    expect(fail).toBe(false);
    fail = testDb.addKey(userId, 'invalidKey', 'invalidKeyType');
    expect(fail).toBe(false);
  });
  it('Gets a key from the database', () => {
    const key = testDb.getKey(userId, 'public');
    expect(key).toBe('publicKey');
    let fail = testDb.getKey('invalidUser', 'public');
    expect(fail).toBe(undefined);
    fail = testDb.getKey(userId, 'invalidKeyType');
    expect(fail).toBe(undefined);
  });
  it('Deletes a key from the database', () => {
    const success = testDb.removeKey(userId, 'public');
    expect(success).toBe(true);
    let fail = testDb.removeKey(userId, 'public');
    expect(fail).toBe(false);
    fail = testDb.removeKey('invalidUser', 'public');
    expect(fail).toBe(false);
    fail = testDb.removeKey(userId, 'invalidKeyType');
    expect(fail).toBe(false);
    const key = testDb.getKey(userId, 'public');
    expect(key).toBe(undefined);
  });
});

afterAll(() => {
  deleteTestDb('user-key-test' + identifier);
});
