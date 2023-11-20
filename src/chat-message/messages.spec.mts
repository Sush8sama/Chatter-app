// @author Joran Dams
// @date 2023-11-20

import { describe, it, expect } from 'vitest';
import { Query } from '../database/queries.mjs';
import { handleMessage, type MessageInfo } from './messages.mjs';
import type { Channel } from '../database/interfaces.mjs';

const db: Query = new Query(
  './database-files/database-clients-channels-handleMessageTest.json',
  './database-files/database-messages-handleMessageTest',
);

describe('handleMessage tests', () => {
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
      name: 'newChannel',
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
