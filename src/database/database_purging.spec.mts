// @author Abtin Mojarad
// @date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { DatabaseClientsChannels, Channel, User, Message, DatabaseMessages } from './interfaces.mjs';
import * as fs from 'fs';
import { Query } from './queries.mjs';

let file_name: string;
let file_name_message1: string;
let file_name_message2: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-purging-test-js.json';
  file_name_message1 = './database-files/database-test/database-purging-messages-test-js/06-11-5023.json';
  file_name_message2 = './database-files/database-test/database-purging-messages-test-js/06-11-6023.json';
} else {
  file_name = './database-files/database-test/database-purging-test-ts.json';
  file_name_message1 = './database-files/database-test/database-purging-messages-test-ts/06-11-7023.json';
  file_name_message2 = './database-files/database-test/database-purging-messages-test-ts/06-11-8023.json';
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
    channels: ['channel1', 'channel2'],
    last_seen: '2023-11-20',
    self_destruct: new Date('2023-11-20').toUTCString(),
  };
  const purgingTestChannel1: Channel = {
    name: 'channelTest',
    id: 'channel1',
    users: ['user-1@kuleuven.be', 'user-2@kuleuven.be'],
    messages: ['message_1', 'message_2'],
    files: [],
  };
  const purgingTestChannel2: Channel = {
    name: 'channelTest',
    id: 'channel2',
    users: ['user-1@kuleuven.be', 'user-2@kuleuven.be'],
    messages: ['message-1', 'message-2'],
    files: [],
  };
  const inactiveChannel: Channel = {
    name: 'channelTest',
    id: 'inactiveChannel',
    users: [],
    messages: ['message1', 'message2'],
    files: [],
  };
  const message1: Message = {
    M_id: 'message1',
    time: new Date('06-11-5023').toUTCString(),
    sender: 'user-1@kuleuven.be',
    msg: 'content of message',
    channel: 'inactiveChannel',
  };
  if (__filename.endsWith('ts')) {
    message1.time = new Date('06-11-7023').toUTCString();
  }
  const message2: Message = {
    M_id: 'message2',
    time: new Date('06-11-6023').toUTCString(),
    sender: 'user-1@kuleuven.be',
    msg: 'content of message',
    channel: 'inactiveChannel',
  };
  if (__filename.endsWith('ts')) {
    message2.time = new Date('06-11-8023').toUTCString();
  }

  it('can delete inactive users', () => {
    // add inactive user and 2 channels in which the user is located
    db.addUser(purgingTestUser);
    db.addChannel(purgingTestChannel1);
    db.addChannel(purgingTestChannel2);
    db.databasePurge();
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
  });

  it('can delete inactive channels', () => {
    // add inactive channel with 2 messages
    db.addChannel(purgingTestChannel1);
    db.addChannel(inactiveChannel);
    db.addMessage(message1);
    db.addMessage(message2);
    db.databasePurge();
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    const databaseMessage1 = fs.readFileSync(file_name_message1, 'utf-8');
    const databaseMessageParsed1 = JSON.parse(databaseMessage1) as DatabaseMessages;
    const databaseMessage2 = fs.readFileSync(file_name_message2, 'utf-8');
    const databaseMessageParsed2 = JSON.parse(databaseMessage2) as DatabaseMessages;
    for (const channel of databaseParsed.channels) {
      expect(channel).not.toEqual(inactiveChannel);
    }
    expect(databaseMessageParsed1.messages.length).toEqual(0);
    expect(databaseMessageParsed2.messages.length).toEqual(0);
    db.removeChannel(purgingTestChannel1.id);
  });
});
