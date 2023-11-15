//@author Kobe Raspoet
//@date 15-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { User, Channel } from './interfaces.mjs';
import { Query } from './queries.mjs';

let db: Query;
describe('we can give requests to the database', () => {
  beforeEach(() => {
    let file_name: string;
    if (__filename.endsWith('js')) {
      file_name = './database-files/database-test/database-consistency-test-js.json';
    } else {
      file_name = './database-files/database-test/database-consistency-test-ts.json';
    }
    db = new Query(file_name, './database-files/database-test/database-messages-test');
  });
  it('removes the user from its channels when user is removed, and a channel with no users is removed', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
    };
    const user5: User = {
      user: '5',
      username: 'bert',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
    };
    const channelTest: Channel = {
      name: 'channelTest',
      id: '123',
      users: ['4', '5'],
      messages: ['message1', 'message2'],
    };
    db.addUser(user4);
    db.addUser(user5);
    db.addChannel(channelTest);
    //channel is added normally
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['4', '5'],
      messages: ['message1', 'message2'],
    });
    //channel was added to user
    expect(db.getUser(user4.user)?.channels).toEqual(['123']);
    db.removeUser(user4.user);
    //user removed from channel
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['5'],
      messages: ['message1', 'message2'],
    });
    db.removeUser(user5.user);
    //zero users => removed channel
    expect(db.getChannel(channelTest.id)).toEqual(undefined);
    db.removeChannel(channelTest.id);
  });

  it('stays consistent when a user leaves a channel', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
    };
    const user5: User = {
      user: '5',
      username: 'bert',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
    };
    const channelTest: Channel = {
      name: 'channelTest',
      id: '123',
      users: ['4', '5'],
      messages: ['message1', 'message2'],
    };
    db.addUser(user4);
    db.addUser(user5);
    db.addChannel(channelTest);
    db.leaveChannel(user4.user, channelTest.id);
    expect(db.getChannel(channelTest.id)).toEqual({
      name: 'channelTest',
      id: '123',
      users: ['5'],
      messages: ['message1', 'message2'],
    });
    db.removeChannel(channelTest.id);
    db.removeUser(user4.user);
    db.removeUser(user5.user);
  });
});
