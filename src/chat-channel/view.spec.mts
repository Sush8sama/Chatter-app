// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, afterEach, expect } from 'vitest';
import {
  viewAllChannels,
  viewAllUsers,
  viewChannels,
  viewChannelsFriends,
  viewDownloads,
  viewFriendRequests,
  viewFriends,
  viewInvites,
  viewUsers,
} from './view.mjs';
import { Query } from '../database/queries.mjs';
import * as fs from 'fs';
import type { Channel, User } from '../database/interfaces.mjs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';
import type { View } from '../help-functions/type-parsing/protocol-types.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-viewTest-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-viewTest-mts.json';
}

describe('ViewChannel test', async () => {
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
    username: 'user1',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const newUser2: User = {
    user: 'user2',
    username: 'user2',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const newUser3: User = {
    user: 'user3',
    username: 'user3',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [{ user: newUser.user, channel: 'idk' }],
    last_seen: 'today',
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
  await db.saveUsersAndChannels();

  const ws: MockIWebSocket = new MockIWebSocket('https://test');

  it(`returns the correct channels`, () => {
    const viewChannel: View = {
      view: 'channel',
      action: '',
      channel: '',
      user: newUser.user,
    };
    expect(viewChannels(viewChannel, db, ws)).toEqual(['channel']);
  });
  it(`returns the correct users`, async () => {
    await db.saveUsersAndChannels();
    const viewUser: View = {
      view: 'users',
      action: '',
      channel: newChannel.id,
      user: '',
    };
    expect(viewUsers(viewUser, db, ws)).toEqual(['user1']);
  });
  it(`returns the correct friends`, async () => {
    await db.saveUsersAndChannels();
    const viewFriend1: View = {
      view: 'friends',
      action: '',
      channel: '',
      user: newUser.user,
    };
    const viewFriend2: View = {
      view: 'friends',
      action: '',
      channel: '',
      user: newUser2.user,
    };
    expect(viewFriends(viewFriend1, db, ws)).toEqual(['user2']);
    expect(viewFriends(viewFriend2, db, ws)).toEqual(['user1']);
  });
  it(`returns the correct friend requests`, async () => {
    await db.saveUsersAndChannels();
    const viewFriendsRequest: View = {
      view: 'friend_requests',
      action: '',
      channel: '',
      user: newUser3.user,
    };
    expect(viewFriendRequests(viewFriendsRequest, db, ws)).toEqual(['user1']);
  });
  it(`returns the correct invites`, async () => {
    await db.saveUsersAndChannels();
    const invite: View = {
      view: 'invites',
      action: '',
      channel: '',
      user: newUser3.user,
    };
    expect(viewInvites(invite, db, ws)).toEqual(['user1: idk']);
  });
  it(`returns all the correct channels`, async () => {
    await db.saveUsersAndChannels();
    const viewAllChannel: View = {
      view: 'allChannels',
      action: 'allChannels',
      channel: '',
      user: newUser.user,
    };
    expect(viewAllChannels(viewAllChannel, db, ws)).toEqual(['channel2']);
  });
  it(`returns all the correct users`, async () => {
    await db.saveUsersAndChannels();
    const viewAllUser: View = {
      view: 'allUsers',
      action: 'allUsers',
      channel: '',
      user: newUser3.user,
    };
    expect(viewAllUsers(viewAllUser, db, ws)).toEqual(['user1', 'user2']);
  });
  it(`returns all the correct friends and channels`, async () => {
    await db.saveUsersAndChannels();
    const viewAllChannelFriends: View = {
      view: 'channels_friends',
      action: 'channels_friends',
      channel: '',
      user: newUser.username,
    };
    expect(viewChannelsFriends(viewAllChannelFriends, db, ws)).toEqual(['channel:channel', 'friend:user2']);
  });
  it(`gives an empty array when user joined no channels`, () => {
    const viewChannel: View = {
      view: 'channels',
      action: '',
      channel: '',
      user: newUser2.user,
    };
    expect(viewChannels(viewChannel, db, ws)).toEqual([]);
  });
  it(`gives an empty array when channel has no users`, async () => {
    await db.saveUsersAndChannels();
    const viewUser: View = {
      view: 'users',
      action: '',
      channel: newChannel2.id,
      user: '',
    };
    expect(viewUsers(viewUser, db, ws)).toEqual([]);
  });
  it(`gives an empty array when user has no friends`, () => {
    const viewFriend: View = {
      view: 'friends',
      action: '',
      channel: '',
      user: newUser3.user,
    };
    expect(viewFriends(viewFriend, db, ws)).toEqual([]);
  });
  it(`gives an empty array when user has no friend_requests`, () => {
    const viewFriendsRequest: View = {
      view: 'friend_requests',
      action: '',
      channel: '',
      user: newUser.user,
    };
    expect(viewFriendRequests(viewFriendsRequest, db, ws)).toEqual([]);
  });
  it(`gives an empty array when user has no invites`, () => {
    const viewFriendsRequest: View = {
      view: 'invites',
      action: '',
      channel: '',
      user: newUser.user,
    };
    expect(viewFriendRequests(viewFriendsRequest, db, ws)).toEqual([]);
  });
  it(`gives an empty array when channel has no downloads`, () => {
    const viewDownload: View = {
      view: 'downloads',
      action: '',
      channel: newChannel.id,
      user: '',
    };
    expect(viewDownloads(viewDownload, db, ws)).toEqual([]);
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
