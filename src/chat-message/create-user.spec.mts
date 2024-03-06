// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect, afterEach } from 'vitest';
import { Query } from '../database/queries.mjs';
import type { User } from '../database/interfaces.mjs';
import * as fs from 'fs';
import { createUser } from './create-user.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-createUserTest-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-createUserTest-mts.json';
}

describe('CreateUser test', () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-messages-test-js',
    './database-files/database-test/database-files-shared-js',
  );
  db.loadUsersAndChannels();
  it('adds a user and a channel to the database', async () => {
    const newUser: User = {
      user: 'user1',
      username: 'user1',
      hashed_pass: 'paswoord',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'today',
    };
    await createUser(newUser.user, db);
    expect(db.getUser(newUser.user) !== undefined).toEqual(true);
    if (db.getUser(newUser.user) !== undefined) {
      const currUserChannels = db.getUser(newUser.user)!.channels;
      expect([]).toEqual(currUserChannels);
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
