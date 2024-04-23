import { expect, describe, it } from 'vitest';
import { HashIndexObject, HashIndexObjectMessage } from './index.mjs';
import { readFileSync } from 'fs';
import type { DatabaseClientsChannels, DatabaseMessages, Message } from './interfaces.mjs';

const msg1: Message = {
  M_id: 'testmsg1',
  time: '08/08/2024, 02:35',
  sender: 'Keseki',
  msg: 'HBD',
  channel: 'testHashTable',
};
const msg2: Message = {
  M_id: 'testmsg2',
  time: '08/08/2024, 02:59',
  sender: 'Keseki',
  msg: 'HBD',
  channel: 'testHashTable',
};
const msg3: Message = {
  M_id: 'testmsg3',
  time: '08/08/2024, 04:33',
  sender: 'Keseki',
  msg: 'HBD',
  channel: 'testHashtable',
};

const msg_list = [msg1, msg2, msg3];

describe('Create a correct hashtable for a given database and efficiëntly seach in it', () => {
  const path = './database-files/database-test/database-index-test/database-index-test.json';
  const testDatabase = readFileSync(path, 'utf-8');
  const parsedData = JSON.parse(testDatabase) as DatabaseClientsChannels;

  it('can add values to the hashtable and retrieve the correct value from it', () => {
    const hashtable = new HashIndexObject();
    for (const client of parsedData.clients) {
      hashtable.add(client.user, client);
      expect(hashtable.search(client.user)).toEqual(client);
      hashtable.remove(client.user);
      expect(hashtable.search(client.user)).toEqual(undefined);
    }
    expect(hashtable.length).toEqual(0);
  });

  it('can add values to the hashtable and retrieve the correct value from it (messages) and also save the index of the message from the list', () => {
    const hashtable = new HashIndexObjectMessage();
    let counter = 0;
    for (const msg of msg_list) {
      hashtable.add(msg.M_id, [msg, counter]);
      counter++;
    }

    expect(hashtable.search(msg1.M_id)).toEqual([msg1, 0]);
    expect(hashtable.search(msg2.M_id)).toEqual([msg2, 1]);
    expect(hashtable.search(msg3.M_id)).toEqual([msg3, 2]);
  });
});
