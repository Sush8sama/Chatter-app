// @author Abtin Mojarad
// @date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { DatabaseClientsChannels, Channel, User, Message } from './interfaces.mjs';
import * as fs from 'fs';
import { Query } from './queries.mjs';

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

  const purgingTestUser: User = {
    user: 'user-1@kuleuven.be',
    username: 'user1',
    hashed_pass: '1234',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000 - 5000).toLocaleString('en-GB', {
      timeZone: 'Europe/Brussels',
    }),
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
    M_id: 'message1',
    time: new Date('06-11-5023').toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
    sender: 'user-1@kuleuven.be',
    msg: 'content of message',
    channel: 'inactiveChannel',
  };
  if (__filename.endsWith('ts')) {
    message1.time = new Date('06-11-7023').toLocaleString('en-GB', { timeZone: 'Europe/Brussels' });
  }
  const message2: Message = {
    M_id: 'message2',
    time: new Date('06-11-6023').toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
    sender: 'user-1@kuleuven.be',
    msg: 'content of message',
    channel: 'inactiveChannel',
  };
  if (__filename.endsWith('ts')) {
    message2.time = new Date('06-11-8023').toLocaleString('en-GB', { timeZone: 'Europe/Brussels' });
  }

  it('can delete inactive users', () => {
    // add inactive user and 2 channels in which the user is located
    db.addUser(purgingTestUser);
    db.addChannel(purgingTestChannel1);
    db.addChannel(purgingTestChannel2);
    db.saveUsersAndChannels();
    db.databasePurge([]);
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients.length).toEqual(0);
    for (const channel of databaseParsed.channels) {
      for (const userID of channel.users) {
        expect(userID).not.toEqual(purgingTestUser.user);
      }
    }
    db.removeChannel(purgingTestChannel1.id);
    db.removeChannel(purgingTestChannel2.id);
    db.saveUsersAndChannels();
  });

  it('can delete inactive channels and its messages', () => {
    // add inactive channel with 2 messages
    db.addChannel(inactiveChannel);
    db.addMessage(message1);
    db.addMessage(message2);
    db.saveUsersAndChannels();
    db.storeAllMessages();
    db.databasePurge([]);
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;

    for (const channel of databaseParsed.channels) {
      expect(channel).not.toEqual(inactiveChannel);
    }
    expect(fs.existsSync(file_name_message)).toEqual(false);
    db.saveUsersAndChannels();
  });
});
