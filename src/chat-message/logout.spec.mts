// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect, afterAll } from 'vitest';
import { Query } from '../database/queries.mjs';
import type { User } from '../database/interfaces.mjs';
import * as fs from 'fs';
import { clientLogout } from './logout.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-test-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-test-mts.json';
}

describe('JoinChannel test', () => {
  const db: Query = new Query(file_name, './database-files/database-test/database-messages-test-js');
  it('adds a user and a channel to the database', () => {
    db.loadUsersAndChannels();
    const newUser: User = {
      user: 'user1',
      hashed_pass: 'paswoord',
      channels: [],
      last_seen: 'Fri, 24 Nov 2023 07:07:53 GMT',
      self_destruct: 'never',
    };
    db.addUser(newUser);
    db.saveUsersAndChannels();
    clientLogout(newUser.user, db);
    expect(db.getUser(newUser.user) !== undefined);
    if (db.getUser(newUser.user) !== undefined) {
      expect(new Date(Date.now()).toUTCString()).toEqual(db.getUser(newUser.user)!.last_seen);
    }
  });
});

afterAll(() => {
  const originalContent = {
    clients: [],
    channels: [],
  };

  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
