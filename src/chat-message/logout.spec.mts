// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect, afterEach } from 'vitest';
import { Query } from '../database/queries.mjs';
import type { User } from '../database/interfaces.mjs';
import * as fs from 'fs';
import { clientLogout } from './logout.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-logoutTest-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-logoutTest-mts.json';
}

describe('Logout test', () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-messages-test-js',
    './database-files/database-test/database-files-shared-js',
  );
  it('logs user out and updates database', () => {
    db.loadUsersAndChannels();
    const newUser: User = {
      user: 'user1',
      hashed_pass: 'paswoord',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'Fri, 24 Nov 2023 07:07:53 GMT',
    };
    db.addUser(newUser);
    db.saveUsersAndChannels();
    clientLogout(newUser.user, db);
    expect(db.getUser(newUser.user) !== undefined).toEqual(true);
    if (db.getUser(newUser.user) !== undefined) {
      expect(
        Math.abs(
          new Date(db.getUser(newUser.user)?.last_seen ?? '').getTime() -
            new Date(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Brussels' })).getTime(),
        ),
      ).toBeLessThan(2001);
    }
  });
});

afterEach(() => {
  const originalContent = {
    clients: [],
    channels: [],
  };

  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
