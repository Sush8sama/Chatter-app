// //@author Hanzhe Wang
// //@date 20-11-2023

import { expect, describe, it } from 'vitest';
import type { Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { messageLookupWithDB, messagelookupBtree, messageLookupWithDBHybrid } from './message-lookup.mjs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';

describe('message lookup', () => {
  const db = new Query(
    './database-files/database-test/message-lookup-test/test1.json',
    './database-files/database-test/message-lookup-test/messages',
    '',
  );

  const msg1: Message = {
    M_id: 'msg1',
    time: '08/08/2024, 02:35',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg2: Message = {
    M_id: 'msg2',
    time: '08/08/2024, 02:59',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg3: Message = {
    M_id: 'msg3',
    time: '08/08/2024, 04:33',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg4: Message = {
    M_id: 'msg4',
    time: '08/08/2024, 05:11',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg5: Message = {
    M_id: 'msg5',
    time: '08/08/2024, 05:46',
    sender: 'Keseki',
    to: 'Ayaya', // private
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg6: Message = {
    M_id: 'msg6',
    time: '08/08/2024, 07:18',
    sender: 'Keseki',
    to: 'Ayaya', // private
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg7: Message = {
    M_id: 'msg7',
    time: '08/08/2024, 09:05',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg8: Message = {
    M_id: 'msg8',
    time: '08/08/2024, 15:55',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg9: Message = {
    M_id: 'msg9',
    time: '08/08/2024, 19:05',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  db.addChannel({
    name: 'testMessageLookup',
    id: 'testMessageLookup',
    users: [],
    messages: [],
    files: [],
  });
  const ws: MockIWebSocket = new MockIWebSocket('https://test');
  // const user1: User = {
  //   user: 'Ayaya',
  //   hashed_pass: '',
  //   channels: [],
  //   friends: [],
  //   friend_requests: [],
  //   invites: [],
  //   last_seen: '',
  // };

  // const user2: User = {
  //   user: 'John',
  //   hashed_pass: '',
  //   channels: [],
  //   friends: [],
  //   friend_requests: [],
  //   invites: [],
  //   last_seen: '',
  // };

  it('Works on a channel without messages', async () => {
    let arrayEmpty = await messageLookupWithDB([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws); // works on a channel without messages.
    expect(arrayEmpty).toEqual([]);

    arrayEmpty = await messageLookupWithDBHybrid([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws); // works on a channel without messages.
    expect(arrayEmpty).toEqual([]);
  });

  it('Works on a chanel with a single message', async () => {
    await db.addMessage(msg1);
    await db.storeAllMessages();

    let arraySingle = await messageLookupWithDB([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    expect(arraySingle).toEqual([msg1]);

    arraySingle = await messageLookupWithDBHybrid([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    expect(arraySingle).toEqual([msg1]);
  });

  it('Works on a channel with two messages', async () => {
    await db.addMessage(msg2);
    await db.storeAllMessages();
    let arrayDouble = await messageLookupWithDB([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    expect(arrayDouble).toEqual([msg2, msg1]);

    arrayDouble = await messageLookupWithDBHybrid([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    expect(arrayDouble).toEqual([msg2, msg1]);
  });

  it('Works on a channel with multiple messages', async () => {
    await db.addMessage(msg3);
    await db.addMessage(msg4);
    await db.addMessage(msg5);
    await db.addMessage(msg6);
    await db.addMessage(msg7);
    await db.addMessage(msg8);
    await db.addMessage(msg9);
    await db.storeAllMessages();

    let array1 = await messageLookupWithDB([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array2 = await messageLookupWithDB([2024, 8, 8, 10, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array3 = await messageLookupWithDB([2024, 8, 8, 0, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array4 = await messageLookupWithDB([2024, 8, 9, 0, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array5 = await messageLookupWithDB([2024, 8, 8, 5, 46, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array6 = await messageLookupWithDB([2024, 8, 8, 5, 11, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array7 = await messageLookupWithDB([2024, 8, 8, 7, 18, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array8 = await messageLookupWithDB([2024, 8, 8, 15, 55, 0], 'testMessageLookup', 'Ayaya', db, ws);
    let array9 = await messageLookupWithDB([2024, 8, 8, 19, 5, 0], 'testMessageLookup', 'Ayaya', db, ws);

    const array10 = await messagelookupBtree([2024, 8, 8, 5, 46, 0], 'testMessageLookup', 'Ayaya', db, ws);
    expect(array10).toEqual([msg5]);

    // Uses Binary Search
    expect(array1).toEqual([msg8, msg6, msg7, msg9]);
    expect(array2).toEqual([msg7, msg5, msg6, msg8, msg9]);
    expect(array3).toEqual([msg1, msg2, msg3]);
    expect(array4).toEqual([msg9, msg7, msg8]);

    // Uses Hashtable
    expect(array5).toEqual([msg5, msg3, msg4, msg6, msg7]);
    expect(array6).toEqual([msg5]);
    expect(array6).toEqual([msg4, msg2, msg3, msg5, msg6]);
    expect(array7).toEqual([msg6, msg4, msg5, msg7, msg8]);
    expect(array8).toEqual([msg8, msg6, msg7, msg9]);
    expect(array9).toEqual([msg9, msg7, msg8]);

    array1 = await messageLookupWithDBHybrid([2024, 8, 8, 15, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array2 = await messageLookupWithDBHybrid([2024, 8, 8, 10, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array3 = await messageLookupWithDBHybrid([2024, 8, 8, 0, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array4 = await messageLookupWithDBHybrid([2024, 8, 9, 0, 0, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array5 = await messageLookupWithDBHybrid([2024, 8, 8, 5, 46, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array6 = await messageLookupWithDBHybrid([2024, 8, 8, 5, 11, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array7 = await messageLookupWithDBHybrid([2024, 8, 8, 7, 18, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array8 = await messageLookupWithDBHybrid([2024, 8, 8, 15, 55, 0], 'testMessageLookup', 'Ayaya', db, ws);
    array9 = await messageLookupWithDBHybrid([2024, 8, 8, 19, 5, 0], 'testMessageLookup', 'Ayaya', db, ws);

    // Uses Binary Search
    expect(array1).toEqual([msg8, msg6, msg7, msg9]);
    expect(array2).toEqual([msg7, msg5, msg6, msg8, msg9]);
    expect(array3).toEqual([msg1, msg2, msg3]);
    expect(array4).toEqual([msg9, msg7, msg8]);

    // Uses Hashtable
    expect(array5).toEqual([msg5, msg3, msg4, msg6, msg7]);
    expect(array6).toEqual([msg4, msg2, msg3, msg5, msg6]);
    expect(array7).toEqual([msg6, msg4, msg5, msg7, msg8]);
    expect(array8).toEqual([msg8, msg6, msg7, msg9]);
    expect(array9).toEqual([msg9, msg7, msg8]);
  });
  it('Works with private messages', async () => {
    let arrayPrivate = await messageLookupWithDB([2024, 8, 8, 10, 0, 0], 'testMessageLookup', 'john', db, ws);
    expect(arrayPrivate).toEqual([msg7, msg3, msg4, msg8, msg9]);

    arrayPrivate = await messageLookupWithDBHybrid([2024, 8, 8, 10, 0, 0], 'testMessageLookup', 'john', db, ws);
    expect(arrayPrivate).toEqual([msg7, msg3, msg4, msg8, msg9]);
    await db.removeMessage(msg1.M_id, 'testMessageLookup');
    await db.removeMessage(msg2.M_id, 'testMessageLookup');
    await db.removeMessage(msg3.M_id, 'testMessageLookup');
    await db.removeMessage(msg4.M_id, 'testMessageLookup');
    await db.removeMessage(msg5.M_id, 'testMessageLookup');
    await db.removeMessage(msg6.M_id, 'testMessageLookup');
    await db.removeMessage(msg7.M_id, 'testMessageLookup');
    await db.removeMessage(msg8.M_id, 'testMessageLookup');
    await db.removeMessage(msg9.M_id, 'testMessageLookup');
    // await db.removeChannel('testMessageLookup'); // so that subsequent tests can be excecuted with the same json files!
  });
});
