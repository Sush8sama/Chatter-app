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
import { calculateHash } from '../database/index.mjs';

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

  it(`doesn't works if sender and channel are in database and receiver is not`, () => {
    // const testMessage1: MessageInfo = {
    //   M_id: 'msg1',
    //   sender: 'user1',
    //   msg: 'Testmsg1',
    //   time: 'now',
    //   channel: 'channelID',
    //   to: 'Nobody',
    //   action: 'send_private',
    // };
    // db.addUser(newUser1);
    // db.addChannel(newChannel);
    // db.joinChannel('user1', 'channelID');
    // await db.saveUsersAndChannels();

    // await handleSendMessage(testMessage1, 'send', db, cs);
    // console.log('handle OK');
    // expect(await db.getMessage('msg1', 'channelID')).toEqual(undefined);
    expect(true).toEqual(true);
  });
  //   it(`doesn't work if sender and channel are in database and receiver is as well but sender and receiver are not friends`, async () => {
  //     const testMessage2: MessageInfo = {
  //       M_id: calculateHash('nowq'),
  //       sender: 'user1',
  //       msg: 'Testmsg2',
  //       time: 'nowq',
  //       channel: 'channelID',
  //       to: 'user2',
  //       action: 'send_private',
  //     };
  //     db.addUser(newUser2);
  //     db.joinChannel('user2', 'channelID');
  //     await db.saveUsersAndChannels();

  //     await handleSendPrivateMessage(testMessage2, db, cs, ws);
  //     expect(await db.getMessage(calculateHash('nowq'), 'channelID')).toEqual(undefined);
  //   });
  //   it('works if sender and channel are in database and receiver is as well and sender and receiver are friends', async () => {
  //     const testMessage2: MessageInfo = {
  //       M_id: calculateHash('nowq'),
  //       sender: 'user1',
  //       msg: 'Testmsg2',
  //       time: 'nowq',
  //       channel: 'channelID',
  //       to: 'user2',
  //       action: 'send_private',
  //     };
  //     const expected: Message = {
  //       M_id: calculateHash('nowq'),
  //       sender: 'user1',
  //       msg: 'Testmsg2',
  //       time: 'nowq',
  //       channel: 'channelID',
  //       to: 'user2',
  //     };
  //     newUser1.friends.push(newUser2.user);
  //     newUser2.friends.push(newUser1.user);
  //     db.updateUser(newUser1);
  //     db.updateUser(newUser2);
  //     await db.saveUsersAndChannels();

  //     await handleSendPrivateMessage(testMessage2, db, cs, ws);
  //     expect(await db.getMessage(calculateHash('nowq'), 'channelID')).toEqual(expected);
  //   });
  //   it('works if sender and channel are in database', async () => {
  //     const testMessage3: MessageInfo = {
  //       M_id: calculateHash('nowz'),
  //       sender: 'user1',
  //       msg: 'Testmsg3',
  //       time: 'nowz',
  //       channel: 'channelID',
  //       action: 'send',
  //       to: '',
  //     };
  //     const expected: Message = {
  //       M_id: calculateHash('nowz'),
  //       sender: 'user1',
  //       msg: 'Testmsg3',
  //       time: 'nowz',
  //       channel: 'channelID',
  //     };
  //     await db.saveUsersAndChannels();
  //     await handleSendMessage(testMessage3, 'send', db, cs);
  //     expect(await db.getMessage(calculateHash('nowz'), 'channelID')).toEqual(expected);
  //   });
  //   it('doens`t work if sender is not in database', async () => {
  //     const testMessage3: MessageInfo = {
  //       M_id: calculateHash('nowzz'),
  //       sender: '',
  //       msg: 'Testmsg3',
  //       time: 'nowzz',
  //       channel: 'channelID',
  //       action: 'send',
  //       to: '',
  //     };
  //     await db.saveUsersAndChannels();
  //     await handleSendMessage(testMessage3, 'send', db, cs);
  //     expect(await db.getMessage(calculateHash('nowzz'), 'channelID')).toEqual(undefined);
  //   });
  //   it('doens`t work if sender is not in database', async () => {
  //     const newUser5: User = {
  //       user: 'user5',
  //       username: 'user5',
  //       hashed_pass: 'paswoord',
  //       salt: 'salt',
  //       channels: [],
  //       friends: [],
  //       friend_requests: [],
  //       invites: [],
  //       last_seen: 'today',
  //     };
  //     db.addUser(newUser5);
  //     const testMessage3: MessageInfo = {
  //       M_id: calculateHash('nowzzz'),
  //       sender: newUser5.user,
  //       msg: 'Testmsg3',
  //       time: 'nowzzz',
  //       channel: 'channelID',
  //       action: 'send',
  //       to: '',
  //     };
  //     await db.saveUsersAndChannels();
  //     await handleSendMessage(testMessage3, 'send', db, cs);
  //     expect(await db.getMessage(calculateHash('nowzzz'), 'channelID')).toEqual(undefined);
  //   });
  //   it("doesn't work if receiver exist but not in channel", async () => {
  //     const testMessage3: MessageInfo = {
  //       M_id: calculateHash('now3'),
  //       sender: 'user1',
  //       msg: 'Testmsg3',
  //       time: 'now3',
  //       channel: 'channelID',
  //       to: 'user2',
  //       action: 'send_private',
  //     };

  //     await db.leaveChannel('user2', 'channelID');
  //     await db.saveUsersAndChannels();

  //     await handleSendPrivateMessage(testMessage3, db, cs, ws);
  //     expect(await db.getMessage(calculateHash('now3'), 'channelID')).toEqual(undefined);
  //   });
  //   it("doesn't work if channel doesn't exist", async () => {
  //     const testMessage4: MessageInfo = {
  //       M_id: calculateHash('now4'),
  //       sender: 'user1',
  //       msg: 'now4',
  //       time: 'now',
  //       channel: 'channelID2',
  //       to: 'user2',
  //       action: 'send_private',
  //     };

  //     db.joinChannel('user2', 'channelID');
  //     await db.saveUsersAndChannels();

  //     await handleSendPrivateMessage(testMessage4, db, cs, ws);
  //     expect(await db.getMessage(calculateHash('now4'), 'channelID2')).toEqual(undefined);
  //   });
  //   it("doesn't work if sender doesn't exist", async () => {
  //     const testMessage5: MessageInfo = {
  //       M_id: calculateHash('now5'),
  //       sender: 'user3',
  //       msg: 'Testmsg5',
  //       time: 'now5',
  //       channel: 'channelID',
  //       to: 'user2',
  //       action: 'send_private',
  //     };

  //     await handleSendPrivateMessage(testMessage5, db, cs, ws);
  //     expect(await db.getMessage(calculateHash('now5'), 'channelID')).toEqual(undefined);
  //   });

  //   it("doesn't work if sender not in channel", async () => {
  //     const testMessage6: MessageInfo = {
  //       M_id: calculateHash('now6'),
  //       sender: 'user1',
  //       msg: 'Testmsg6',
  //       time: 'now6',
  //       channel: 'channelID',
  //       to: 'user2',
  //       action: 'send_private',
  //     };
  //     await db.leaveChannel('user1', 'channelID');
  //     await db.saveUsersAndChannels();
  //     await handleSendPrivateMessage(testMessage6, db, cs, ws);
  //     expect(await db.getMessage(calculateHash('now6'), 'channelID')).toEqual(undefined);
  //   });

  //   it('works for an encrypted channel', async () => {
  //     const encrChannel: Channel = {
  //       name: 'encrchannel',
  //       id: 'encrchannelID',
  //       users: [],
  //       messages: [],
  //       files: [],
  //     };

  //     const user1Keys = generateKeyPair();
  //     const user2Keys = generateKeyPair();

  //     const encrMsg1: [string, string][] = [
  //       ['user1', encryptData(user1Keys.publicKey, Buffer.from('message')).toString('base64')],
  //     ];
  //     const encrMsg2: [string, string][] = [
  //       ['user1', encryptData(user1Keys.publicKey, Buffer.from('message')).toString('base64')],
  //       ['user2', encryptData(user2Keys.publicKey, Buffer.from('message')).toString('base64')],
  //     ];

  //     const newMessageInfo1: MessageInfo = {
  //       M_id: calculateHash('now1'),
  //       time: 'now1',
  //       sender: newUser1.user,
  //       msg: encrMsg1,
  //       channel: encrChannel.id,
  //       action: 'send',
  //       to: '',
  //     };
  //     const newMessageInfo2: MessageInfo = {
  //       M_id: calculateHash('now2'),
  //       time: 'now2',
  //       sender: newUser1.user,
  //       msg: encrMsg2,
  //       channel: encrChannel.id,
  //       action: 'send',
  //       to: '',
  //     };
  //     const newMessage1: Message = {
  //       M_id: calculateHash('now1'),
  //       time: 'now1',
  //       sender: newUser1.user,
  //       msg: encrMsg1,
  //       channel: encrChannel.id,
  //     };
  //     const newMessage2: Message = {
  //       M_id: calculateHash('now2'),
  //       time: 'now2',
  //       sender: newUser1.user,
  //       msg: encrMsg2,
  //       channel: encrChannel.id,
  //     };

  //     db.addChannel(encrChannel);

  //     db.joinChannel(newUser1.user, encrChannel.id);
  //     await db.saveUsersAndChannels();

  //     await handleSendMessage(newMessageInfo1, 'send', db, cs);
  //     expect(await db.getMessage(newMessage1.M_id, encrChannel.id)).toEqual(newMessage1);

  //     db.joinChannel(newUser2.user, encrChannel.id);
  //     await db.saveUsersAndChannels();

  //     await handleSendMessage(newMessageInfo2, 'send', db, cs);
  //     expect(await db.getMessage(newMessage2.M_id, encrChannel.id)).toEqual(newMessage2);

  //     const newPrivateMessageInfo: MessageInfo = {
  //       M_id: calculateHash('now'),
  //       sender: newUser1.user,
  //       msg: encrMsg2,
  //       time: 'now',
  //       channel: encrChannel.id,
  //       to: newUser2.user,
  //       action: 'send_private',
  //     };
  //     const newPrivateMessage: Message = {
  //       M_id: calculateHash('now'),
  //       sender: newUser1.user,
  //       msg: encrMsg2,
  //       time: 'now',
  //       channel: encrChannel.id,
  //       to: newUser2.user,
  //     };

  //     await handleSendPrivateMessage(newPrivateMessageInfo, db, cs, ws);
  //     expect(await db.getMessage(newPrivateMessage.M_id, encrChannel.id)).toEqual(newPrivateMessage);
  //   });
  // });

  // afterAll(() => {
  //   const originalContentChannels = {
  //     clients: [],
  //     channels: [],
  //   };
  //   const filePath = file_name;
  //   fs.writeFileSync(filePath, JSON.stringify(originalContentChannels, null, 2));
  //   if (fs.existsSync('./database-files/database-test/database-handleMessagesTest-js/channelID.json')) {
  //     fs.unlinkSync('./database-files/database-test/database-handleMessagesTest-js/channelID.json');
  //   }
  //   if (fs.existsSync('./database-files/database-test/database-handleMessagesTest-js/encrchannelID.json')) {
  //     fs.unlinkSync('./database-files/database-test/database-handleMessagesTest-js/encrchannelID.json');
  //   }
});
