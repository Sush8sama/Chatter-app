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
  it('can add a new user to the database', async () => {
    // USER1

    // User1 with already channels
    const user1_wrong: User = {
      user: '1',
      username: 'jo',
      hashed_pass: 'wja',
      salt: 'salt',
      channels: ['123'],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0828',
    };

    const user1_correct: User = {
      user: '1',
      username: 'jo',
      hashed_pass: 'wja',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0828',
    };

    const user1_not_present: User = {
      user: '2',
      username: 'jo',
      hashed_pass: 'wja',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0828',
    };

    // ADD_USER
    // user with wrong input test
    db.loadUsersAndChannels();
    db.addUser(user1_wrong);
    await db.saveUsersAndChannels();
    let database = fs.readFileSync(file_name, 'utf-8');
    let databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual([]);

    // user already present test
    db.loadUsersAndChannels();
    db.addUser(user1_correct);
    await db.saveUsersAndChannels();
    database = fs.readFileSync(file_name, 'utf-8');
    databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(user1_correct));

    // user added test
    db.loadUsersAndChannels();
    db.addUser(user1_correct);
    await db.saveUsersAndChannels();
    database = fs.readFileSync(file_name, 'utf-8');
    databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(user1_correct));
    expect(databaseParsed.clients.length === 1);

    // REMOVE_USER
    // user not present test
    db.removeUser(user1_not_present.user);
    await db.saveUsersAndChannels();
    database = fs.readFileSync(file_name, 'utf-8');
    databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(user1_correct));

    // user remove test
    // also check if user deleted from channels and there is no empty channel
    db.removeUser(user1_correct.user);
    await db.saveUsersAndChannels();
    database = fs.readFileSync(file_name, 'utf-8');
    databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients.length).toEqual(0);
    Object.entries(db.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const channel = db.hashtableChannel.search(key) as Channel;
        expect(!channel.users.includes(user1_correct.user));
        expect(channel.users.length !== 0);
      }
    });
    // for (const channel of db.channels) {
    //   expect(!channel.users.includes(user1_correct.user));
    //   expect(channel.users.length !== 0);
    // }
  });

  // UPDATE_USER
  it('updates a user', async () => {
    // old_user2
    const old_user2: User = {
      user: '1',
      username: 'jo',
      hashed_pass: 'wajooo',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
    };

    db.loadUsersAndChannels();
    db.addUser(old_user2);

    const new_user2_wrong: User = {
      user: '1',
      username: 'jo',
      hashed_pass: 'wajooo',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
    };

    db.loadUsersAndChannels();
    db.addUser(old_user2);

    // new_user2
    const new_user2: User = {
      user: '1',
      username: 'lo',
      hashed_pass: 'wajooo',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
    };

    // user not present test
    db.updateUser(new_user2_wrong);
    await db.saveUsersAndChannels();
    let database = fs.readFileSync(file_name, 'utf-8');
    let databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(old_user2));

    // update user test
    db.updateUser(new_user2);
    await db.saveUsersAndChannels();
    database = fs.readFileSync(file_name, 'utf-8');
    databaseParsed = JSON.parse(database) as DatabaseClientsChannels;
    expect(databaseParsed.clients).toEqual(new Array(new_user2));

    db.removeUser('1');
    await db.saveUsersAndChannels();
  });

  // GET_USER
  it('returns user from the database', async () => {
    const user3: User = {
      user: '3',
      username: 'jo',
      hashed_pass: 'wajooo',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
    };

    db.loadUsersAndChannels();
    db.addUser(user3);

    // user not present test
    expect(db.getUser('4')).toEqual(undefined);

    // get user test
    expect(db.getUser('3')).toEqual(user3);
    db.removeUser(user3.user);
    await db.saveUsersAndChannels();
  });
});
