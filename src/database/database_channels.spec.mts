// @author Abtin Mojarad
// @date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { DatabaseClientsChannels, Channel } from './interfaces.mjs';
import * as fs from 'fs';
import { Query } from './queries.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-clients-channels-test1.json';
} else {
  file_name = './database-files/database-test/database-clients-channels-test2.json';
}

let db: Query;
beforeEach(() => {
  db = new Query(file_name, './database-files/database-test/database-messages-test-js', '');
});

describe('the database manages the channels', () => {
  it('can add a channel to the database', () => {
    const channelTest1: Channel = {
      name: 'channelTest',
      id: '123',
      users: [],
      messages: ['message1', 'message2'],
      files: [],
    };

    db.loadUsersAndChannels();
    db.addChannel(channelTest1);
    db.saveUsersAndChannels();
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.channels).toEqual(new Array(channelTest1));
  });

  it('can update and return a given channel from the database', () => {
    const channelTest2: Channel = {
      name: 'channelTestUpdatedName',
      id: '123',
      users: [],
      messages: ['message1', 'message2'],
      files: [],
    };
    db.loadUsersAndChannels();
    db.updateChannel(channelTest2);
    db.saveUsersAndChannels();
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.channels).toEqual(new Array(channelTest2));
    expect(db.getChannel('123')).toEqual(channelTest2);
  });

  it('can remove a channel from the database', () => {
    const channelTest3: Channel = {
      name: 'channelTest',
      id: '123',
      users: [],
      messages: ['message1', 'message2'],
      files: [],
    };
    db.loadUsersAndChannels();
    db.removeChannel(channelTest3.id);
    db.saveUsersAndChannels();
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.channels.length).toEqual(0);
  });
});
