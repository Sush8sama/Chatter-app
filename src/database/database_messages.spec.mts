//@author Kobe Raspoet
//@date 19-11-2023

import { expect, describe, it } from 'vitest';
import type { Message } from './interfaces.mjs';
import { Query } from './queries.mjs';
import { writeFileSync, readFileSync } from 'fs';
import { calculateHash } from './index.mjs';

describe('the database manages the messages', () => {
  const emptyMap = new Map();

  const emptyMapAsArray = Array.from(emptyMap.entries());

  const json = JSON.stringify(emptyMapAsArray);
  let file_name = '';
  if (__filename.endsWith('js')) {
    file_name = './database-files/database-test/database-messages-test-js/testChannel.json';
  } else {
    file_name = './database-files/database-test/database-messages-test-ts/testChannel.json';
  }
  try {
    writeFileSync(file_name, json);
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
    M_id: 'msg2',
    time: '06-11-5023',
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
    expect(await db.storeMessages('nonExistent', 1)).toEqual(false);
    await db.addMessage(msg2);
    await db.storeMessages(msg.channel, 1);
    expect(await db.getRecentMessages(msg.channel)).toEqual([msg2]);
    const file = readFileSync(file_name, 'utf8');
    const parsedData = JSON.parse(file) as Array<[number, Message]>;
    const database = new Map(Object.entries(parsedData));

    expect(Array.from(database.values())).toEqual([msg]);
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
    const parsedData = JSON.parse(file) as Array<[number, Message]>;
    console.log('parsed', parsedData);
    const database = new Map(Object.entries(parsedData));
    expect(Array.from(database.values())).toEqual([msg2, msg]);
  });

  it('loadMessagesFrom: returns messages from database file', async () => {
    const array1 = await db.loadMessagesFrom('nonExistent');
    const array2 = (await db.loadMessagesFrom(msg.channel)) as Map<string, Message>;
    expect(array1?.values()).toEqual(undefined);
    expect(Array.from(array2.values())).toEqual([msg2, msg]);
  });

  it('removeMessage: removes message form buffer/file', async () => {
    
    expect(await db.removeMessage(msg.M_id, 'nonExistent')).toEqual(false);
    
    expect(await db.removeMessage('nonExistent', msg.channel)).toEqual(false);
    
    expect(await db.removeMessage(msg.M_id, msg.channel)).toEqual(true);
    
    const file = readFileSync(file_name, 'utf8');
    console.log('F ', file);
    const parsedData = JSON.parse(file) as Record<number, Message>;
    console.log('P ', parsedData);
    const database = new Map(Object.entries(parsedData));
    console.log('D ', database);
    expect(Array.from(database.values())).toEqual([msg2]);
    await db.removeMessage(msg2.M_id, msg2.channel);
    await db.removeChannel('testChannel');
  });
});
