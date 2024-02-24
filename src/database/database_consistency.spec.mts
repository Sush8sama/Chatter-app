//@author Kobe Raspoet
//@date 18-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { User, Channel } from './interfaces.mjs';
import { Query } from './queries.mjs';

let db: Query;
describe('we can give requests to the database that do not break data consistency', () => {
  beforeEach(() => {
    let file_name: string;
    if (__filename.endsWith('js')) {
      file_name = './database-files/database-test/database-consistency-test-js.json';
    } else {
      file_name = './database-files/database-test/database-consistency-test-ts.json';
    }
    db = new Query(file_name, './database-files/database-test/database-messages-test', '');
  });
  it('removes the user from its channels when user is removed, and a channel with no users is removed', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const user5: User = {
      user: '5',
      username: 'bert',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const channelTest: Channel = {
      name: 'channelTest',
      id: '123',
      users: ['4', '5'],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    db.addUser(user4);
    db.addUser(user5);
    db.addChannel(channelTest);
    //channel is added normally
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['4', '5'],
      messages: [],
      files: [],
      isEncrypted: false,
    });
    //channel was added to user
    expect(db.getUser(user4.user)?.channels).toEqual(['123']);
    db.removeUser(user4.user);
    //user removed from channel
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['5'],
      messages: [],
      files: [],
      isEncrypted: false,
    });
    db.removeUser(user5.user);
    //zero users => removed channel
    expect(db.getChannel(channelTest.id)).toEqual(undefined);
  });
  it('removes the user from friends requests, invites and friends list of other users', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      friends: ['5'],
      friend_requests: ['6'],
      invites: [{ user: '5', channel: '123' }],
      last_seen: '0811128',
      public_key: '',
    };
    const user5: User = {
      user: '5',
      username: 'bert',
      hashed_pass: 'wajooo',
      channels: [],
      friends: ['4'],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const user6: User = {
      user: '6',
      username: 'bert',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const channelTest: Channel = {
      name: 'channelTest',
      id: '123',
      users: ['6', '5'],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    db.addUser(user4);
    db.addUser(user5);
    db.addUser(user6);
    db.addChannel(channelTest);
    db.removeUser(user5.user);
    expect(db.getUser(user4.user)?.friends).toEqual([]);
    expect(db.getUser(user4.user)?.invites).toEqual([]);
    db.removeUser(user6.user);
    expect(db.getUser(user4.user)?.friend_requests).toEqual([]);
  });

  it('stays consistent when a user joins a channel', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const channelTest: Channel = {
      name: 'channelTest',
      id: '123',
      users: [],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    db.addUser(user4);
    db.addChannel(channelTest);
    db.joinChannel(user4.user, channelTest.id);
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['4'],
      messages: [],
      files: [],
      isEncrypted: false,
    });
    expect(db.getUser(user4.user)).toEqual({
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: ['123'],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    });
    db.removeChannel(channelTest.id);
    db.removeUser(user4.user);
  });

  it('stays consistent when a user leaves a channel', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const user5: User = {
      user: '5',
      username: 'bert',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const channelTest: Channel = {
      name: 'channelTest',
      id: '123',
      users: ['4', '5'],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    db.addUser(user4);
    db.addUser(user5);
    db.addChannel(channelTest);
    db.leaveChannel(user4.user, channelTest.id);
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['5'],
      messages: [],
      files: [],
      isEncrypted: false,
    });
    db.removeChannel(channelTest.id);
    db.removeUser(user4.user);
    db.removeUser(user5.user);
  });
});
