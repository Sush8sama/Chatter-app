// //@author Hanzhe Wang
// //@date 20-11-2023

import { expect, describe, it } from 'vitest';
import type { Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { messageLookupWithDB } from './message-lookup.mjs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';
import { BTree } from './b-trees.mjs';
import { b } from 'vitest/dist/reporters-5f784f42.js';

describe('message lookup', () => {
  const db = new Query('', './database-files/database-test/database-index-test/database-b-tree-test.json', '');

  const msg1: Message = {
    M_id: 'testmsg1',
    time: '08/08/2024, 02:35',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg2: Message = {
    M_id: 'testmsg2',
    time: '08/08/2024, 02:59',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg3: Message = {
    M_id: 'testmsg3',
    time: '08/08/2024, 04:33',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg4: Message = {
    M_id: 'testmsg4',
    time: '08/08/2024, 05:11',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg5: Message = {
    M_id: 'testmsg5',
    time: '08/08/2024, 05:46',
    sender: 'Keseki',
    to: 'Ayaya', // private
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg6: Message = {
    M_id: 'testmsg6',
    time: '08/08/2024, 07:18',
    sender: 'Keseki',
    to: 'Ayaya', // private
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg7: Message = {
    M_id: 'testmsg7',
    time: '08/08/2024, 09:05',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg8: Message = {
    M_id: 'testmsg8',
    time: '08/08/2024, 15:55',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg9: Message = {
    M_id: 'testmsg9',
    time: '08/08/2024, 19:05',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg_list: Message[] = [];
  msg_list.push(msg1);
  msg_list.push(msg2);
  msg_list.push(msg3);
  msg_list.push(msg4);
  msg_list.push(msg5);
  msg_list.push(msg6);
  msg_list.push(msg7);

  const btree = new BTree();

  it('inserts messages to the tree', () => {
    btree.insert(new Date(msg1.time));
    btree.insert(new Date(msg2.time));
    btree.insert(new Date(msg3.time));
    btree.insert(new Date(msg4.time));
    btree.insert(new Date(msg5.time));
    btree.insert(new Date(msg6.time));
    btree.insert(new Date(msg7.time));

    expect(msg_list[btree.search(new Date(msg1.time))]).toEqual(msg1);
  });
});
