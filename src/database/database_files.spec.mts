//@author Kobe Raspoet
//@date 06-11-2023

import { expect, describe, it, beforeEach } from 'vitest';
import type { User, Channel } from './interfaces.mjs';
import { Query } from './queries.mjs';
import type { FileSharing } from '../help-functions/type-parsing/protocol-types.mjs';
import { readFileSync, readdirSync, existsSync } from 'fs';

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
      last_seen: '0811128',
      self_destruct: '',
    };
    const channelTest: Channel = { name: 'testChannel', id: 'channel1', users: ['user1'], messages: [], files: [] };
    const shared_file: FileSharing = {
      from: 'user1',
      to: 'channel1',
      fileName: 'testFile',
      fileData: 'blabla',
      decodeData: 'blabla',
    };
    db.addUser(user1);
    db.addChannel(channelTest);
    db.addFile('testFile', shared_file);
    expect(existsSync(file_name)).toEqual(true);
    const data = readFileSync(file_name + '/testFile.json', 'utf-8');
    const file = JSON.parse(data) as FileSharing;
    expect(file).toEqual(shared_file);
    expect(db.getFile('random')).toEqual(undefined);
    expect(db.getFile('testFile')).toEqual(shared_file);
    expect(db.removeFile('random')).toEqual(false);
    expect(existsSync(file_name + '/testFile.json')).toEqual(true);
    db.removeFile('testFile');
    expect(existsSync(file_name + '/testFile.json')).toEqual(false);
  });
});
