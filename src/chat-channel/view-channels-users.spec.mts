// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, afterEach, expect } from 'vitest';
import { viewChannels, viewFriendRequests, viewFriends, viewUsers } from './view-channels-users-friends.mjs';
import { Query } from '../database/queries.mjs';
import * as fs from 'fs';
import type { Channel, User } from '../database/interfaces.mjs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-viewTest-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-viewTest-mts.json';
}

describe('ViewChannel test', () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-messages-test-js',
    './database-files/database-test/database-files-shared-js',
  );
  db.loadUsersAndChannels();
  const newChannel: Channel = {
    name: 'channel',
    id: 'channel',
    users: [],
    messages: [],
    files: [],
  };
  const newChannel2: Channel = {
    name: 'channel2',
    id: 'channel2',
    users: [],
    messages: [],
    files: [],
  };
  const newUser: User = {
    user: 'user1',
    hashed_pass: 'paswoord',
    channels: [],
    friends: [],
    friend_requests: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  const newUser2: User = {
    user: 'user2',
    hashed_pass: 'paswoord',
    channels: [],
    friends: [],
    friend_requests: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  const newUser3: User = {
    user: 'user3',
    hashed_pass: 'paswoord',
    channels: [],
    friends: [],
    friend_requests: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  newUser.friends.push(newUser2.user);
  newUser3.friend_requests.push(newUser.user);
  newUser2.friends.push(newUser.user);

  db.addUser(newUser);
  db.addUser(newUser2);
  db.addUser(newUser3);
  db.addChannel(newChannel);
  db.addChannel(newChannel2);
  db.joinChannel(newUser.user, newChannel.id);
  db.saveUsersAndChannels();

  const ws: MockIWebSocket = new MockIWebSocket('https://test');

  it(`returns the correct channels`, () => {
    expect(viewChannels(newUser.user, db, ws)).toEqual(['channel']);
  });
  it(`returns the correct users`, () => {
    db.saveUsersAndChannels();
    expect(viewUsers(newChannel.id, db, ws)).toEqual(['user1']);
  });
  it(`returns the correct friends`, () => {
    db.saveUsersAndChannels();
    expect(viewFriends(newUser.user, db, ws)).toEqual(['user2']);
    expect(viewFriends(newUser2.user, db, ws)).toEqual(['user1']);
  });
  it(`returns the correct friend requests`, () => {
    db.saveUsersAndChannels();
    expect(viewFriendRequests(newUser3.user, db, ws)).toEqual(['user1']);
  });
  it(`gives an empty array when user joined no channels`, () => {
    expect(viewChannels(newUser2.user, db, ws)).toEqual([]);
  });
  it(`gives an empty array when channel has no users`, () => {
    expect(viewUsers(newChannel2.id, db, ws)).toEqual([]);
  });
  it(`gives an empty array when user has no friends`, () => {
    expect(viewFriends(newUser3.user, db, ws)).toEqual([]);
  });
  it(`gives an empty array when user has no friend_requests`, () => {
    expect(viewFriendRequests(newUser.user, db, ws)).toEqual([]);
  });
});

afterEach(() => {
  const originalContent = {
    clients: [],
    channels: [],
  };
  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
