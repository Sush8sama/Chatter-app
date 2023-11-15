// @author Abtin Mojarad
// @date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { DatabaseClientsChannels, Channel, User } from './interfaces.mjs';
import * as fs from 'fs';
import { Query } from './queries.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './src/database/database-test/database-purging-test-js.json';
} else {
  file_name = './src/database/database-test/database-purging-test-ts.json';
}

let db: Query;
beforeEach(() => {
  db = new Query(file_name, './src/database/database-test/database-messages-test');
});

describe('the database deletes inactive users and channels', () => {
  it('can delete an inactive user', () => {
    const purgingTest1User: User = {
      user: 'user-1@kuleuven.be',
      username: 'user1',
      hashed_pass: '1234',
      channels: ['channel1', 'channel2'],
      last_seen: '2023-11-20',
      self_destruct: '2023-11-20',
    };

    const purgingTest1Channel1: Channel = {
      name: 'channelTest',
      id: 'channel1',
      users: ['user-1@kuleuven.be', 'user-2@kuleuven.be'],
      messages: ['message1', 'message2'],
    };
    const purgingTest1Channel2: Channel = {
      name: 'channelTest',
      id: 'channel2',
      users: ['user-1@kuleuven.be', 'user-2@kuleuven.be'],
      messages: ['message1', 'message2'],
    };

    db.addChannel(purgingTest1Channel1);
    db.addChannel(purgingTest1Channel2);
    db.addUser(purgingTest1User);
    db.databasePurge();
  });
});
