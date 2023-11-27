// @author Joran Dams
// @date 2023-11-20

import { describe, it, expect, afterAll } from 'vitest';
import { Query } from '../database/queries.mjs';
import { handleMessage } from './messages.mjs';
import type { Channel, Message, User } from '../database/interfaces.mjs';
import { MessageInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import * as fs from 'fs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-messageTest-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-messageTest-mts.json';
}

describe('handleMessage tests', () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-handleMessagesTest-js',
    './database-files/database-test/database-files-shared-js',
  );
  db.loadUsersAndChannels();

  const newChannel: Channel = {
    name: 'channel',
    id: 'channelID',
    users: [],
    messages: [],
    files: [],
  };
  const newUser1: User = {
    user: 'user1',
    hashed_pass: 'paswoord',
    channels: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  const newUser2: User = {
    user: 'user2',
    hashed_pass: 'paswoord2',
    channels: [],
    last_seen: 'today',
    self_destruct: 'never',
  };

  it('works if sender and channel are in database and reciever is not', () => {
    const testMessage1: MessageInfo = {
      M_id: 'TestId1',
      sender: 'user1',
      msg: 'Testmsg1',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID',
      to: 'Nobody',
    };
    const corMessage1: Message = {
      M_id: 'TestId1',
      sender: 'user1',
      msg: 'Testmsg1',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID',
    };
    db.addUser(newUser1);
    db.addChannel(newChannel);
    db.joinChannel('user1', 'channelID');
    db.saveUsersAndChannels();

    handleMessage(testMessage1, db);
    expect(db.getMessage('TestId1', 'channelID')).toEqual(corMessage1);
  });
  it('works if sender and channel are in database and reciever is as well', () => {
    const testMessage2: MessageInfo = {
      M_id: 'TestId2',
      sender: 'user1',
      msg: 'Testmsg2',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID',
      to: 'user2',
    };
    db.addUser(newUser2);
    db.joinChannel('user2', 'channelID');
    db.saveUsersAndChannels();

    handleMessage(testMessage2, db);
    expect(db.getMessage('TestId2', 'channelID')).toEqual(testMessage2);
  });
  it("doesn't work if reciever exist but not in channel", () => {
    const testMessage3: MessageInfo = {
      M_id: 'TestId3',
      sender: 'user1',
      msg: 'Testmsg3',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID',
      to: 'user2',
    };

    db.leaveChannel('user2', 'channelID');
    db.saveUsersAndChannels();

    handleMessage(testMessage3, db);
    expect(db.getMessage('TestId3', 'channelID')).toEqual(undefined);
  });
  it("doesn't work if channel doesn't exist", () => {
    const testMessage4: MessageInfo = {
      M_id: 'TestId4',
      sender: 'user1',
      msg: 'Testmsg4',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID2',
      to: 'user2',
    };

    db.joinChannel('user2', 'channelID');
    db.saveUsersAndChannels();

    handleMessage(testMessage4, db);
    expect(db.getMessage('TestId4', 'channelID2')).toEqual(undefined);
  });
  it("doesn't work if sender doesn't exist", () => {
    const testMessage5: MessageInfo = {
      M_id: 'TestId5',
      sender: 'user3',
      msg: 'Testmsg5',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID',
      to: 'user2',
    };

    handleMessage(testMessage5, db);
    expect(db.getMessage('TestId5', 'channelID')).toEqual(undefined);
  });

  it("doesn't work if sender not in channel", () => {
    const testMessage6: MessageInfo = {
      M_id: 'TestId6',
      sender: 'user1',
      msg: 'Testmsg6',
      time: new Date(Date.now()).toUTCString(),
      channel: 'channelID',
      to: 'user2',
    };
    db.leaveChannel('user1', 'channelID');
    db.saveUsersAndChannels();

    handleMessage(testMessage6, db);
    expect(db.getMessage('TestId6', 'channelID')).toEqual(undefined);
  });
});

afterAll(() => {
  const originalContentChannels = {
    clients: [],
    channels: [],
  };
  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContentChannels, null, 2));
  if (fs.existsSync('./database-files/database-test/database-handleMessagesTest-js/channelID.json')) {
    fs.unlinkSync('./database-files/database-test/database-handleMessagesTest-js/channelID.json');
  }
});
