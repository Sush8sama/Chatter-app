//@author Kobe Raspoet
//@date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { User, Channel } from './interfaces.mjs';
import { Query } from './queries.mjs';

let db: Query;
describe('we can give requests to the database', () => {
  beforeEach(() => {
    let file_name: string;
    if (__filename.endsWith('js')) {
      file_name = './database-files/database-test/database-requests-test-js.json';
    } else {
      file_name = './database-files/database-test/database-requests-test-ts.json';
    }
    db = new Query(file_name, './database-files/database-test/database-messages-test', '');
  });
  it('can give a list of users with a username', () => {
    const new_user: User = {
      user: '1',
      username: 'Bert',
      hashed_pass: 'pass',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'yesterday',
      public_key: '',
    };
    db.addUser(new_user);
    expect(db.getUsersWithUsername('bert')).toEqual(new Array(new_user));
    db.removeUser(new_user.user);
  });

  it('can give a list of channels with a name', () => {
    const new_channel: Channel = {
      name: 'poCW',
      id: '123',
      users: [],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    db.addChannel(new_channel);
    expect(db.getChannelsWithName('poCW')).toEqual(new Array(new_channel));
    db.removeChannel(new_channel.id);
  });

  it('can give a list of channels with users', () => {
    const new_channel: Channel = {
      name: 'poCW',
      id: '123',
      users: ['bert', 'frank'],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    const user1: User = {
      user: 'bert',
      username: 'Bert',
      hashed_pass: 'pass',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'yesterday',
      public_key: '',
    };
    const user2: User = {
      user: 'frank',
      username: 'Frank',
      hashed_pass: 'pass',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'yesterday',
      public_key: '',
    };
    db.addUser(user1);
    db.addUser(user2);
    db.addChannel(new_channel);
    expect(db.getChannelsWithUsers(['bert'])).toEqual(new Array(new_channel));
    expect(db.getChannelsWithUsers(['user-4'])).toEqual([]);
    db.removeChannel(new_channel.id);
    db.removeUser(user1.user);
    db.removeUser(user2.user);
  });
});
