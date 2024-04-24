// @author Abtin Mojarad
// @date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { DatabaseClientsChannels, Channel, User, Message } from './interfaces.mjs';
import * as fs from 'fs';
import { Query } from './queries.mjs';
import { calculateHash } from './index.mjs';

let file_name: string;
let file_name_message: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-purging-test-js.json';
  file_name_message = './database-files/database-test/database-purging-messages-test-js/inactiveChannel.json';
} else {
  file_name = './database-files/database-test/database-purging-test-ts.json';
  file_name_message = './database-files/database-test/database-purging-messages-test-ts/inactiveChannel.json';
}

describe('the database deletes inactive users and channels', () => {
  let db: Query;
  beforeEach(() => {
    const test_id: string = __filename.endsWith('js') ? 'js' : 'ts';
    db = new Query(file_name, './database-files/database-test/database-purging-messages-test-' + test_id, '');
  });

  const activeUser: User = {
    user: 'active.user@poeze.ke',
    username: 'activeUser',
    hashed_pass: '1234',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: new Date().toUTCString(),
  };
  const onlineUser: User = {
    user: 'online.user@poeze.ke',
    username: 'onlineUser',
    hashed_pass: '1234',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: new Date('06-11-2021').toUTCString(),
  };
  const inactiveUser: User = {
    user: 'inactive.user@poeze.ke',
    username: 'inactiveUser',
    hashed_pass: '1234',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: new Date('06-11-2021').toUTCString(),
  };

  const purgingTestUser: User = {
    user: 'user-1@kuleuven.be',
    username: 'user1',
    hashed_pass: '1234',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: new Date('06-11-2021').toUTCString(),
  };
  const purgingTestChannel1: Channel = {
    name: 'channelTest',
    id: 'channel1',
    users: ['user-1@kuleuven.be'],
    messages: [],
    files: [],
  };
  const purgingTestChannel2: Channel = {
    name: 'channelTest',
    id: 'channel2',
    users: ['user-1@kuleuven.be'],
    messages: [],
    files: [],
  };
  const inactiveChannel: Channel = {
    name: 'channelTest',
    id: 'inactiveChannel',
    users: [],
    messages: [],
    files: [],
  };
  const message1: Message = {
    M_id: calculateHash(new Date('06-11-5023').toUTCString()),
    time: new Date('06-11-5023').toUTCString(),
    sender: 'user-1@kuleuven.be',
    msg: 'content of message',
    channel: 'inactiveChannel',
  };
  if (__filename.endsWith('ts')) {
    message1.time = new Date('06-11-7023').toUTCString();
  }
  const message2: Message = {
    M_id: calculateHash(new Date('06-11-6023').toUTCString()),
    time: new Date('06-11-6023').toUTCString(),
    sender: 'user-1@kuleuven.be',
    msg: 'content of message',
    channel: 'inactiveChannel',
  };
  if (__filename.endsWith('ts')) {
    message2.time = new Date('06-11-8023').toUTCString();
  }

  it('can find the inactive users', async () => {
    // add users
    db.addUser(activeUser);
    db.addUser(onlineUser);
    db.addUser(inactiveUser);
    await db.saveUsersAndChannels();

    const oneMonth = 1000 * 60 * 60 * 24 * 31;

    let inactiveUsers = db.inactiveUsers([onlineUser.user], oneMonth);
    expect(inactiveUsers.length).toEqual(1);
    expect(inactiveUsers[0]).toEqual(inactiveUser);

    // test interval
    const oneDay = 1000 * 60 * 60 * 24;
    inactiveUsers = db.inactiveUsers([onlineUser.user], oneMonth, oneDay);
    expect(inactiveUsers.length).toEqual(0);

    const now = new Date();
    const oneMonthAgo = new Date(now.getTime() - oneMonth);
    inactiveUser.last_seen = oneMonthAgo.toUTCString();
    db.updateUser(inactiveUser);
    await db.saveUsersAndChannels();

    inactiveUsers = db.inactiveUsers([onlineUser.user], oneMonth, oneDay);
    expect(inactiveUsers.length).toEqual(1);
    expect(inactiveUsers[0]).toEqual(inactiveUser);

    const oneMonthAgoPlusOneDay = new Date(oneMonthAgo.getTime() - oneDay);
    inactiveUser.last_seen = oneMonthAgoPlusOneDay.toUTCString();
    db.updateUser(inactiveUser);
    await db.saveUsersAndChannels();

    inactiveUsers = db.inactiveUsers([onlineUser.user], oneMonth, oneDay);
    expect(inactiveUsers.length).toEqual(0);

    const oneMonthAgoPlusLessThanOneDay = new Date(oneMonthAgo.getTime() - oneDay / 2);
    inactiveUser.last_seen = oneMonthAgoPlusLessThanOneDay.toUTCString();
    db.updateUser(inactiveUser);
    await db.saveUsersAndChannels();

    inactiveUsers = db.inactiveUsers([onlineUser.user], oneMonth, oneDay);
    expect(inactiveUsers.length).toEqual(1);
    expect(inactiveUsers[0]).toEqual(inactiveUser);
  });

  it('can delete inactive users', async () => {
    // add inactive user and 2 channels in which the user is located
    db.addUser(purgingTestUser);
    db.addChannel(purgingTestChannel1);
    db.addChannel(purgingTestChannel2);
    await db.saveUsersAndChannels();
    db.databasePurge([]);
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients.length).toEqual(0);
    for (const channel of databaseParsed.channels) {
      for (const userID of channel.users) {
        expect(userID).not.toEqual(purgingTestUser.user);
      }
    }
    await db.removeChannel(purgingTestChannel1.id);
    await db.removeChannel(purgingTestChannel2.id);
    await db.saveUsersAndChannels();
  });

  it('can delete inactive channels and its messages', async () => {
    // add inactive channel with 2 messages
    db.addChannel(inactiveChannel);
    await db.addMessage(message1);
    await db.addMessage(message2);
    await db.saveUsersAndChannels();
    await db.storeAllMessages();
    db.databasePurge([]);
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;

    for (const channel of databaseParsed.channels) {
      expect(channel).not.toEqual(inactiveChannel);
    }
    expect(fs.existsSync(file_name_message)).toEqual(false);
    await db.saveUsersAndChannels();
  });
});
