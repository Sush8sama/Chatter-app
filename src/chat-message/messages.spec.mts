// @author Joran Dams
// @date 2023-11-20

import { describe, it, expect } from 'vitest';
import { Query } from '../database/queries.mjs';
import { handleMessage } from './messages.mjs';
import type { Channel, User } from '../database/interfaces.mjs';
import { getTime } from '../help-functions/messages/help-functions-messages.mjs';
import { MessageInfo } from '../help-functions/type-parsing/protocol-types.mjs';

const db: Query = new Query(
  './database-files/messages-database-test/database-clients-channels-handleMessageTest.json',
  './database-files/messages-database-test/database-messages-handleMessageTest',
);

describe('handleMessage tests', () => {
  const TestChannelWithUser: Channel = {
    id: 'ChannelWithUser',
    name: 'TestChannelWithUser',
    users: ['testUser'],
    messages: [],
    files: [],
  };
  db.addChannel(TestChannelWithUser);

  // it('works if sender and channel are in database', () => {
  //   const TestChannelWithUser: Channel = {
  //     id: 'ChannelWithUser',
  //     name: 'TestChannelWithUser',
  //     users: ['testUser'],
  //     messages: [],
  //     files: [],
  //   };
  //   const TestSender: User = {
  //     user: 'testUser',
  //     hashed_pass: 'pass',
  //     channels: ['ChannelWithUser'],
  //     last_seen: new Date(Date.now()).toUTCString(),
  //     self_destruct: new Date(Date.now()).toUTCString(),
  //   };
  //   const testMessage3: MessageInfo = {
  //     M_id: 'TestId',
  //     sender: 'TestUser',
  //     msg: 'Testmsg',
  //     time: new Date(Date.now()).toUTCString(),
  //     channel: 'ChannelWithUser',
  //     to: 'Nobody',
  //   };
  //   db.addChannel(TestChannelWithUser);
  //   db.addUser(TestSender);
  //   console.log(db.getChannel('ChannelWithUser'));

  //   handleMessage(testMessage3, db);
  //   expect(db.getMessage('TestId', 'ChannelWithUser')).toEqual(testMessage3);
  // });

  it(" doesn't add anything to database if channel not in database", () => {
    const testMessage1: MessageInfo = {
      M_id: 'TestId',
      sender: 'TestSender',
      msg: 'Testmsg',
      time: 'TestTime',
      to: 'TestTarget',
      channel: 'TestChannel',
    };
    handleMessage(testMessage1, db);
    expect(db.getMessage('TestId', 'TestChannel')).toEqual(undefined);
  });

  it("doesn't add anything to database if sender not in database", () => {
    const TestChannel: Channel = {
      id: 'newChannel',
      name: 'TestChannel',
      users: [],
      messages: [],
      files: [],
    };
    db.addChannel(TestChannel);
    const testMessage2: MessageInfo = {
      M_id: 'TestId',
      sender: 'TestSender',
      msg: 'Testmsg',
      time: 'TestTime',
      to: 'TestTarget',
      channel: 'TestChannel',
    };
    handleMessage(testMessage2, db);
    expect(db.getMessage('TestId', 'TestChannel')).toEqual(undefined);
  });
});
