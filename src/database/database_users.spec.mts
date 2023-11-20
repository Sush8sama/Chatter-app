//@authors  Yusuf Taskiran

import { expect, describe, it, beforeEach } from 'vitest';
import type { DatabaseClientsChannels, User, Channel } from './interfaces.mjs';
import { Query } from './queries.mjs';
import * as fs from 'fs';

let db: Query;

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-user-test1.json';
} else {
  file_name = './database-files/database-test/database-user-test2.json';
}

beforeEach(() => {
  db = new Query(file_name, './src/database/database-test/database-messages-test', '');
});

describe('the database manages the clients, channels and messages', () => {
  //Add & Remove User
  it('can add a new user to the database', () => {
    const user1: User = {
      user: '1',
      username: 'jo',
      hashed_pass: 'wja',
      channels: [],
      last_seen: '0828',
      self_destruct: '15-02-2023',
    };
    db.loadUsersAndChannels();
    db.addUser(user1);
    db.saveUsersAndChannels();
    let database = fs.readFileSync(file_name, 'utf-8');
    let databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(user1));

    db.removeUser(user1.user);
    db.saveUsersAndChannels();
    database = fs.readFileSync(file_name, 'utf-8');
    databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients.length).toEqual(0);
  });

  // Update User
  it('updates a user', () => {
    const user2: User = {
      user: '1',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
      self_destruct: '15-02-2023',
    };
    db.loadUsersAndChannels();
    db.addUser(user2);

    const user3: User = {
      user: '1',
      username: 'lo',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
      self_destruct: '15-02-2023',
    };

    db.updateUser(user3);
    db.saveUsersAndChannels();
    const database = fs.readFileSync(file_name, 'utf-8');
    const databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(user3));

    db.removeUser('1');
    db.saveUsersAndChannels();
  });

  // getUser
  it('returns user from the database', () => {
    const user4: User = {
      user: '4',
      username: 'jo',
      hashed_pass: 'wajooo',
      channels: [],
      last_seen: '0811128',
      self_destruct: '15-02-2023',
    };
    db.loadUsersAndChannels();
    db.addUser(user4);
    expect(db.getUser('4')).toEqual(user4);
    db.removeUser(user4.user);
    db.saveUsersAndChannels();
  });
});
