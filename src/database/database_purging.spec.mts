// @author Abtin Mojarad
// @date 06-11-2023

import { expect, describe, it } from 'vitest';
import type { DatabaseClientsChannels, Channel, User } from './interfaces.mjs';
import * as fs from 'fs';
import { Query } from './queries.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-purging-test-js.json';
} else {
  file_name = './database-files/database-test/database-purging-test-ts.json';
}

describe('the database deletes inactive users and channels', () => {
  const test_id: string = __filename.endsWith('js') ? 'js' : 'ts';
  const db = new Query(file_name, './database-files/database-test/database-messages-test-' + test_id);

  // afterAll(() => {
  //   db.removeChannel(purgingTest1Channel1.id);
  //   db.removeChannel(purgingTest1Channel2.id);
  //   console.log('removed????');
  // });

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
    // add inactive user and 2 channels in which the user is located
    db.addUser(purgingTest1User);
    db.addChannel(purgingTest1Channel1);
    db.addChannel(purgingTest1Channel2);
    db.databasePurge();
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients.length).toEqual(0);
    for (const channel of databaseParsed.channels) {
      for (const userID of channel.users) {
        expect(userID).not.toEqual(purgingTest1User.user);
      }
    }
    db.removeChannel(purgingTest1Channel1.id);
    db.removeChannel(purgingTest1Channel2.id);
  });
});
