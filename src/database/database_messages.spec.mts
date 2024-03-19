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
  });

  it('addMessage + getRecentMessages: holds an added message in the buffer', async () => {
    //adds message
    await db.addMessage(msg);
    //in recent messages
    expect(await db.getRecentMessages(msg.channel)).toEqual([msg]);
    expect(await db.getRecentMessages('nonExistent')).toEqual([]);
  });
  it('storeMessage: stores messages from the buffer except count most recent messages', async () => {
    console.log('PRINT 0');

    expect(await db.storeMessages('nonExistent', 1)).toEqual(false);
    console.log('PRINT 1');
    await db.addMessage(msg2);
    await db.storeMessages(msg.channel, 1);
    expect(await db.getRecentMessages(msg.channel)).toEqual([msg2]);
    console.log('PRINT 2');
    const file = readFileSync(file_name, 'utf8');
    const database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages).toEqual([msg]);
  });

  it('getMesssage: returns message', async () => {
    expect(await db.getMessage('nonExistent', msg.channel)).toEqual(undefined);
    expect(await db.getMessage(msg.M_id, 'nonExistent')).toEqual(undefined);
    expect(await db.getMessage(msg.M_id, msg.channel)).toEqual(msg);
    expect(await db.getMessage(msg2.M_id, msg2.channel)).toEqual(msg2);
  });

  it('storeAllMessages: stores all messages from the buffer', async () => {
    await db.storeAllMessages();
    expect(await db.getRecentMessages(msg.channel)).toEqual([]);
    const file = readFileSync(file_name, 'utf8');
    const database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages).toEqual([msg, msg2]);
  });

  it('loadMessagesFrom: returns count messages from database file', async () => {
    expect(await db.loadMessagesFrom('nonExistent', 1)).toEqual(undefined);
    expect(await db.loadMessagesFrom(msg.channel, 3)).toEqual([msg, msg2]);
    expect(await db.loadMessagesFrom(msg.channel, 2)).toEqual([msg, msg2]);
    expect(await db.loadMessagesFrom(msg.channel, 1)).toEqual([msg2]);
  });

  it('removeMessage: removes message form buffer/file', async () => {
    expect(await db.removeMessage(msg.M_id, 'nonExistent')).toEqual(false);
    expect(await db.removeMessage('nonExistent', msg.channel)).toEqual(false);
    expect(await db.removeMessage(msg.M_id, msg.channel)).toEqual(true);
    const file = readFileSync(file_name, 'utf8');
    const database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages).toEqual([msg2]);
    await db.removeMessage(msg2.M_id, msg2.channel);
    await db.removeChannel('testChannel');
  });
});
