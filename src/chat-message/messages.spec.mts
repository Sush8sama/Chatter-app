// @author Joran Dams
// @date 2023-11-20

import { describe, it, expect, afterAll } from 'vitest';
import { Query } from '../database/queries.mjs';
import { handleSendMessage } from './messages.mjs';
import type { Channel, Message, User } from '../database/interfaces.mjs';
import { MessageInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import * as fs from 'fs';
import { ChatServer } from '../chat-server/chat-server.mjs';
import { MockIWebSocket, MockWebSocketServer } from '../protocol/__mock__/ws-mock.mjs';
import { encryptData, generateKeyPair } from '../help-functions/crypto/asymmetric-encryption.mjs';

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
    username: 'user1',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const newUser2: User = {
    user: 'user2',
    username: 'user2',
    hashed_pass: 'paswoord2',
    salt: 'salt2',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  it('works if sender and channel are in database', async () => {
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
    await db.saveUsersAndChannels();
    await handleSendMessage(testMessage3, 'send', db, cs);
    expect(await db.getMessage('TestId100', 'channelID')).toEqual(undefined);
  });
  it('doens`t work if sender is not in database', async () => {
    const testMessage3: MessageInfo = {
      M_id: 'TestId101',
      sender: '',
      msg: 'Testmsg3',
      time: 'now',
      channel: 'channelID',
      action: 'send',
      to: '',
    };
    await db.saveUsersAndChannels();
    await handleSendMessage(testMessage3, 'send', db, cs);
    expect(await db.getMessage('TestId101', 'channelID')).toEqual(undefined);
  });
  it('doens`t work if sender is not in database', async () => {
    const newUser5: User = {
      user: 'user5',
      username: 'user5',
      hashed_pass: 'paswoord',
      salt: 'salt',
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
    await db.saveUsersAndChannels();
    await handleSendMessage(testMessage3, 'send', db, cs);
    expect(await db.getMessage('TestId102', 'channelID')).toEqual(undefined);
  });

  it('works for an encrypted channel', async () => {
    const encrChannel: Channel = {
      name: 'encrchannel',
      id: 'encrchannelID',
      users: [],
      messages: [],
      files: [],
    };

    const user1Keys = generateKeyPair();
    const user2Keys = generateKeyPair();

    const encrMsg1: [string, string][] = [
      ['user1', encryptData(user1Keys.publicKey, Buffer.from('message')).toString('base64')],
    ];
    const encrMsg2: [string, string][] = [
      ['user1', encryptData(user1Keys.publicKey, Buffer.from('message')).toString('base64')],
      ['user2', encryptData(user2Keys.publicKey, Buffer.from('message')).toString('base64')],
    ];

    const newMessageInfo1: MessageInfo = {
      M_id: 'message1',
      time: 'now',
      sender: newUser1.user,
      msg: encrMsg1,
      channel: encrChannel.id,
      action: 'send',
      to: '',
    };
    const newMessageInfo2: MessageInfo = {
      M_id: 'message2',
      time: 'now',
      sender: newUser1.user,
      msg: encrMsg2,
      channel: encrChannel.id,
      action: 'send',
      to: '',
    };
    const newMessage1: Message = {
      M_id: 'message1',
      time: 'now',
      sender: newUser1.user,
      msg: encrMsg1,
      channel: encrChannel.id,
    };
    const newMessage2: Message = {
      M_id: 'message2',
      time: 'now',
      sender: newUser1.user,
      msg: encrMsg2,
      channel: encrChannel.id,
    };

    db.addChannel(encrChannel);

    db.joinChannel(newUser1.user, encrChannel.id);
    await db.saveUsersAndChannels();

    await handleSendMessage(newMessageInfo1, 'send', db, cs);
    expect(await db.getMessage(newMessage1.M_id, encrChannel.id)).toEqual(undefined);

    db.joinChannel(newUser2.user, encrChannel.id);
    await db.saveUsersAndChannels();

    await handleSendMessage(newMessageInfo2, 'send', db, cs);
    expect(await db.getMessage(newMessage2.M_id, encrChannel.id)).toEqual(undefined);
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
  if (fs.existsSync('./database-files/database-test/database-handleMessagesTest-js/encrchannelID.json')) {
    fs.unlinkSync('./database-files/database-test/database-handleMessagesTest-js/encrchannelID.json');
  }
});
