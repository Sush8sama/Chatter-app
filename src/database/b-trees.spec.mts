// @author Yusuf Taskiran, Abtin Mojarad
// @date 20-03-204-24

import { expect, describe, it } from 'vitest';
import type { Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { BTree } from './b-trees.mjs';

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

  it('inserts messages to the tree', () => {
    const btree = new BTree(3);

    btree.insert(msg1);
    btree.insert(msg2);
    btree.insert(msg3);
    btree.insert(msg4);
    btree.insert(msg5);
    btree.insert(msg6);
    btree.insert(msg7);
    btree.insert(msg8);
    btree.insert(msg9);

    for (const message of btree.root.values) {
      console.log(message);
    }
    for (const children of btree.root.children) {
      console.log(children.values);
    }

    const result = btree.search('08/08/2024, 15:55');
    console.log('RESULT', result);

    //console.log(btree.search(msg1.time, btree.root));
  });
});
