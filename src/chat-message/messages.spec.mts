// @author Joran Dams
// @date 2023-11-20

import { describe, it, expect, afterAll } from 'vitest';
import { Query } from '../database/queries.mjs';
import { handleSendMessage, handleSendPrivateMessage } from './messages.mjs';
import type { Channel, Message, User } from '../database/interfaces.mjs';
import { MessageInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import * as fs from 'fs';
import { ChatServer } from '../chat-server/chat-server.mjs';
import { MockIWebSocket, MockWebSocketServer } from '../protocol/__mock__/ws-mock.mjs';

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
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://dfxghj'));
  db.loadUsersAndChannels();
  const ws = new MockIWebSocket('https://skdjbsd');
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
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const newUser2: User = {
    user: 'user2',
    hashed_pass: 'paswoord2',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };

  it(`doesn't works if sender and channel are in database and receiver is not`, () => {
    const testMessage1: MessageInfo = {
      M_id: 'TestId1',
      sender: 'user1',
      msg: 'Testmsg1',
      time: new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
      channel: 'channelID',
      to: 'Nobody',
      action: 'send_private',
    };
    db.addUser(newUser1);
    db.addChannel(newChannel);
    db.joinChannel('user1', 'channelID');
    db.saveUsersAndChannels();

    handleSendPrivateMessage(testMessage1, db, cs, ws);
    expect(db.getMessage('TestId1', 'channelID')).toEqual(undefined);
  });
  it(`doesn't work if sender and channel are in database and receiver is as well but sender and receiver are not friends`, () => {
    const testMessage2: MessageInfo = {
      M_id: 'TestId2',
      sender: 'user1',
      msg: 'Testmsg2',
      time: new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
      channel: 'channelID',
      to: 'user2',
      action: 'send_private',
    };
    db.addUser(newUser2);
    db.joinChannel('user2', 'channelID');
    db.saveUsersAndChannels();

    handleSendPrivateMessage(testMessage2, db, cs, ws);
    expect(db.getMessage('TestId2', 'channelID')).toEqual(undefined);
  });
  it('works if sender and channel are in database and receiver is as well and sender and receiver are friends', () => {
    const testMessage2: MessageInfo = {
      M_id: 'TestId2',
      sender: 'user1',
      msg: 'Testmsg2',
      time: 'now',
      channel: 'channelID',
      to: 'user2',
      action: 'send_private',
    };
    const expected: Message = {
      M_id: 'TestId2',
      sender: 'user1',
      msg: 'Testmsg2',
      time: 'now',
      channel: 'channelID',
      to: 'user2',
    };
    newUser1.friends.push(newUser2.user);
    newUser2.friends.push(newUser1.user);
    db.updateUser(newUser1);
    db.updateUser(newUser2);
    db.saveUsersAndChannels();

    handleSendPrivateMessage(testMessage2, db, cs, ws);
    expect(db.getMessage('TestId2', 'channelID')).toEqual(expected);
  });
  it('works if sender and channel are in database', () => {
    const testMessage3: MessageInfo = {
      M_id: 'TestId100',
      sender: 'user1',
      msg: 'Testmsg3',
      time: 'now',
      channel: 'channelID',
      action: 'send',
      to: '',
    };
    const expected: Message = {
      M_id: 'TestId100',
      sender: 'user1',
      msg: 'Testmsg3',
      time: 'now',
      channel: 'channelID',
    };
    db.saveUsersAndChannels();
    handleSendMessage(testMessage3, db, cs);
    expect(db.getMessage('TestId100', 'channelID')).toEqual(expected);
  });
  it('doens`t work if sender is not in database', () => {
    const testMessage3: MessageInfo = {
      M_id: 'TestId101',
      sender: '',
      msg: 'Testmsg3',
      time: 'now',
      channel: 'channelID',
      action: 'send',
      to: '',
    };
    db.saveUsersAndChannels();
    handleSendMessage(testMessage3, db, cs);
    expect(db.getMessage('TestId101', 'channelID')).toEqual(undefined);
  });
  it('doens`t work if sender is not in database', () => {
    const newUser5: User = {
      user: 'user5',
      hashed_pass: 'paswoord',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'today',
    };
    db.addUser(newUser5);
    const testMessage3: MessageInfo = {
      M_id: 'TestId102',
      sender: newUser5.user,
      msg: 'Testmsg3',
      time: 'now',
      channel: 'channelID',
      action: 'send',
      to: '',
    };
    db.saveUsersAndChannels();
    handleSendMessage(testMessage3, db, cs);
    expect(db.getMessage('TestId102', 'channelID')).toEqual(undefined);
  });
  it("doesn't work if receiver exist but not in channel", () => {
    const testMessage3: MessageInfo = {
      M_id: 'TestId3',
      sender: 'user1',
      msg: 'Testmsg3',
      time: new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
      channel: 'channelID',
      to: 'user2',
      action: 'send_private',
    };

    db.leaveChannel('user2', 'channelID');
    db.saveUsersAndChannels();

    handleSendPrivateMessage(testMessage3, db, cs, ws);
    expect(db.getMessage('TestId3', 'channelID')).toEqual(undefined);
  });
  it("doesn't work if channel doesn't exist", () => {
    const testMessage4: MessageInfo = {
      M_id: 'TestId4',
      sender: 'user1',
      msg: 'Testmsg4',
      time: new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
      channel: 'channelID2',
      to: 'user2',
      action: 'send_private',
    };

    db.joinChannel('user2', 'channelID');
    db.saveUsersAndChannels();

    handleSendPrivateMessage(testMessage4, db, cs, ws);
    expect(db.getMessage('TestId4', 'channelID2')).toEqual(undefined);
  });
  it("doesn't work if sender doesn't exist", () => {
    const testMessage5: MessageInfo = {
      M_id: 'TestId5',
      sender: 'user3',
      msg: 'Testmsg5',
      time: new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
      channel: 'channelID',
      to: 'user2',
      action: 'send_private',
    };

    handleSendPrivateMessage(testMessage5, db, cs, ws);
    expect(db.getMessage('TestId5', 'channelID')).toEqual(undefined);
  });

  it("doesn't work if sender not in channel", () => {
    const testMessage6: MessageInfo = {
      M_id: 'TestId6',
      sender: 'user1',
      msg: 'Testmsg6',
      time: new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' }),
      channel: 'channelID',
      to: 'user2',
      action: 'send_private',
    };
    db.leaveChannel('user1', 'channelID');
    db.saveUsersAndChannels();
    handleSendPrivateMessage(testMessage6, db, cs, ws);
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
