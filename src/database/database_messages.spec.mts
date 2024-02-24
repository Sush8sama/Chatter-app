//@author Kobe Raspoet
//@date 19-11-2023

import { expect, describe, it } from 'vitest';
import type { DatabaseMessages, Message } from './interfaces.mjs';
import { Query } from './queries.mjs';
import { writeFileSync, readFileSync } from 'fs';

describe('the database manages the messages', () => {
  let file_name = '';
  if (__filename.endsWith('js')) {
    file_name = './database-files/database-test/database-messages-test-js/testChannel.json';
  } else {
    file_name = './database-files/database-test/database-messages-test-ts/testChannel.json';
  }
  try {
    writeFileSync(file_name, '{"messages": [] }');
  } catch (error) {
    console.log('file does not exist yet');
  }
  const msg: Message = {
    M_id: 'testMessageTs',
    time: '06-11-4023',
    sender: 'testSender',
    msg: 'message',
    channel: 'testChannel',
  };
  if (__filename.endsWith('js')) {
    msg.M_id = 'testMessageJs';
    msg.time = '06-11-3023';
  }
  const msg2 = {
    M_id: msg.M_id + '2',
    time: '06-11-4023',
    sender: 'testSender',
    msg: 'message2',
    channel: 'testChannel',
  };
  const test_id: string = __filename.endsWith('js') ? 'js' : 'ts';
  const db = new Query(
    './database-files/database-test/database-clients-channels-messagesTest.json',
    './database-files/database-test/database-messages-test-' + test_id,
    '',
  );
  db.addChannel({
    name: 'testChannel',
    id: 'testChannel',
    users: [],
    messages: [],
    files: [],
    isEncrypted: false,
  });

  it('addMessage + getRecentMessages: holds an added message in the buffer', () => {
    //adds message
    db.addMessage(msg);
    //in recent messages
    expect(db.getRecentMessages(msg.channel)).toEqual([msg]);
    expect(db.getRecentMessages('nonExistent')).toEqual([]);
  });
  it('storeMessage: stores messages from the buffer except count most recent messages', () => {
    expect(db.storeMessages('nonExistent', 1)).toEqual(false);
    db.addMessage(msg2);
    db.storeMessages(msg.channel, 1);
    expect(db.getRecentMessages(msg.channel)).toEqual([msg2]);
    const file = readFileSync(file_name, 'utf8');
    const database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages).toEqual([msg]);
  });

  it('getMesssage: returns message', () => {
    expect(db.getMessage('nonExistent', msg.channel)).toEqual(undefined);
    expect(db.getMessage(msg.M_id, 'nonExistent')).toEqual(undefined);
    expect(db.getMessage(msg.M_id, msg.channel)).toEqual(msg);
    expect(db.getMessage(msg2.M_id, msg2.channel)).toEqual(msg2);
  });

  it('storeAllMessages: stores all messages from the buffer', () => {
    db.storeAllMessages();
    expect(db.getRecentMessages(msg.channel)).toEqual([]);
    const file = readFileSync(file_name, 'utf8');
    const database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages).toEqual([msg, msg2]);
  });

  it('loadMessagesFrom: returns count messages from database file', () => {
    expect(db.loadMessagesFrom('nonExistent', 1)).toEqual(undefined);
    expect(db.loadMessagesFrom(msg.channel, 3)).toEqual([msg, msg2]);
    expect(db.loadMessagesFrom(msg.channel, 2)).toEqual([msg, msg2]);
    expect(db.loadMessagesFrom(msg.channel, 1)).toEqual([msg2]);
  });

  it('removeMessage: removes message form buffer/file', () => {
    expect(db.removeMessage(msg.M_id, 'nonExistent')).toEqual(false);
    expect(db.removeMessage('nonExistent', msg.channel)).toEqual(false);
    expect(db.removeMessage(msg.M_id, msg.channel)).toEqual(true);
    const file = readFileSync(file_name, 'utf8');
    const database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages).toEqual([msg2]);
    db.removeMessage(msg2.M_id, msg2.channel);
    db.removeChannel('testChannel');
  });
});
