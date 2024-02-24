//@author Kobe Raspoet
//@date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { User, Channel } from './interfaces.mjs';
import { Query } from './queries.mjs';
import { readFileSync, existsSync } from 'fs';

let db: Query;
let file_name: string;
describe('we can give, get and remove files from the database', () => {
  beforeEach(() => {
    if (__filename.endsWith('js')) {
      file_name = './database-files/database-test/database-files-shared-js';
    } else {
      file_name = './database-files/database-test/database-files-shared-ts';
    }
    db = new Query('', './database-files/database-test/database-messages-test', file_name);
  });

  it('can add, get and remove a file to the database', () => {
    const user1: User = {
      user: 'user1',
      username: 'Kobe',
      hashed_pass: 'wajooo',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: '0811128',
      public_key: '',
    };
    const channelTest: Channel = {
      name: 'testChannel',
      id: 'channel1',
      users: ['user1'],
      messages: [],
      files: [],
      isEncrypted: false,
    };
    const shared_file = Buffer.from([1, 2, 3, 4, 5]);
    db.addUser(user1);
    db.addChannel(channelTest);
    db.addFile('testFile', 'channel1', shared_file);
    expect(existsSync(file_name)).toEqual(true);
    const file = readFileSync(file_name + '/testFile.bin');
    expect(file).toEqual(shared_file);
    expect(db.getFile('random')).toEqual(undefined);
    expect(db.getFile('testFile')).toEqual(shared_file);
    expect(db.removeFile('random')).toEqual(false);
    expect(existsSync(file_name + '/testFile.bin')).toEqual(true);
    db.removeFile('testFile');
    expect(existsSync(file_name + '/testFile.bin')).toEqual(false);
  });
});
